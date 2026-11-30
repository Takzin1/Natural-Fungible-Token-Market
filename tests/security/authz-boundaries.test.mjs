// Authorisation, tenant isolation and internal-signature boundaries, derived from the route table.
// The expectations are computed from ROUTES and the service command roles, not hard-coded per route,
// so a new route is covered automatically.
import test from 'node:test';
import assert from 'node:assert/strict';
import {startApp, fixtures} from '../http-helpers.mjs';
import {ROUTES} from '../../apps/market-api/routes.mjs';
import {USERS} from '../../apps/market-api/sandbox-config.mjs';
import {commandRoles} from '../../packages/market-core/market-service.mjs';
import {hashObject} from '../../packages/shared/canonical.mjs';
import {signEvent, EVENT_SIGNATURE_WINDOW_MS} from '../../packages/risk-engine/risk.mjs';

const DUMMY = {orders: 'ORD-999999', settlements: 'STL-999999', assets: 'AST-999999', alerts: 'ALR-999999', reverifications: 'RVR-999999', orderbook: 'AST-000001', evidence: 'f'.repeat(64)};
const concretePath = path => path.replace(/\/([a-z]+)\/:id/, (_, seg) => '/' + seg + '/' + DUMMY[seg]);
const has = (roles, needed) => !needed || needed.some(r => roles.includes(r));

/** Business state without the audit log (rejections are audited by design; nothing else may change). */
function stateFingerprint(market) {
  const s = market.s, m = map => [...map.entries()];
  return hashObject(JSON.parse(JSON.stringify({balances: m(s.ledger.balances), orders: m(s.orders), assets: m(s.assets), settlements: m(s.settlements), trades: m(s.trades),
    evidence: m(s.evidence), pins: s.pins.size, reverifications: m(s.reverifications), alerts: m(s.alerts), events: m(s.events), sources: m(s.sources), market: s.market, failure: s.failure,
    retirements: m(s.retirements), quotes: m(s.quotes)}, (k, v) => typeof v === 'bigint' ? v.toString() : v)));
}

test('route table: the HTTP role filter never grants more than the service command roles', () => {
  for (const r of ROUTES.filter(x => x.command)) {
    const service = commandRoles(r.command);
    if (r.roles) for (const role of r.roles) assert.ok(service.includes(role), r.method + ' ' + r.path + ' grants ' + role + ' beyond ' + r.command);
    assert.ok(r.auth === 'user' || r.auth === 'internal', r.path + ' mutation must not be public');
  }
  for (const r of ROUTES.filter(x => /\/(admin|internal)\//.test(x.path))) {
    assert.ok(r.auth === 'internal' || (r.roles && r.roles.every(x => ['MARKET_ADMIN', 'RISK_OFFICER'].includes(x))), r.path + ' must not be reachable by traders or sellers');
  }
});

test('every route × every persona (and anonymous): no success without the role, no state change on refusal', async () => {
  const t = await startApp();
  try {
    const tokens = {};
    for (const u of USERS) tokens[u.user_id] = await t.login(u.user_id);
    const callers = [{id: 'anonymous', roles: [], token: null}].concat(USERS.map(u => ({id: u.user_id, roles: u.roles, token: tokens[u.user_id]})));
    let checked = 0;
    for (const r of ROUTES) {
      if (r.path === '/api/v1/session/logout') continue;                         // would end the session used by later checks
      for (const c of callers) {
        const before = stateFingerprint(t.market), path = concretePath(r.path);
        const res = await t.req(r.method, path, r.method === 'POST' ? {} : undefined, {token: c.token});
        const label = c.id + ' ' + r.method + ' ' + path + ' → ' + res.status + ' ' + (res.json && res.json.error ? res.json.error.code : '');
        const allowedByRoute = r.auth === 'public' || (r.auth === 'user' && c.token && has(c.roles, r.roles));
        const allowed = allowedByRoute && (!r.command || r.auth === 'internal' || has(c.roles, commandRoles(r.command)));
        if (r.auth === 'internal') {
          assert.ok(res.status === 401 || res.status === 403, label);
          assert.equal(res.json.error.code, c.token ? 'USER_TOKENS_NOT_ACCEPTED_ON_INTERNAL_API' : 'EVENT_TIMESTAMP_OUTSIDE_WINDOW', label);
        } else if (r.auth === 'user' && !c.token) assert.equal(res.status, 401, label);
        else if (!allowed) assert.equal(res.status, 403, label);
        else assert.ok(res.status !== 401 && res.status !== 403, label);
        if (res.status === 401 || res.status === 403) assert.equal(stateFingerprint(t.market), before, 'refused call changed state: ' + label);
        if (res.status >= 200 && res.status < 300) assert.ok(allowed, 'success without permission: ' + label);
        checked++;
      }
    }
    assert.ok(checked >= ROUTES.length * 5);
    assert.equal(t.market.invariants().ok, true);
  } finally { await t.close(); }
});

test('tenant isolation: other tenants get the same 404 as a missing id, and nothing changes', async () => {
  const t = await startApp();
  try {
    const [food, trade, seller, risk] = await Promise.all(['u-buyer-food', 'u-buyer-trade', 'u-seller-farm', 'u-risk'].map(u => t.login(u)));
    // T-FOOD: a resting bid and a settled trade.
    const bid = (await t.req('POST', '/api/v1/orders', {asset_id: 'AST-000001', side: 'BUY', currency: 'SIM-USDC', price: '10.00', quantity: '2'}, {token: food})).json.result.order;
    const fill = (await t.req('POST', '/api/v1/orders', {asset_id: 'AST-000001', side: 'BUY', currency: 'SIM-USDC', price: '14.20', quantity: '1'}, {token: food})).json.result.trades[0];
    const probes = [
      ['POST', '/api/v1/orders/' + bid.order_id + '/cancel', {}, '/api/v1/orders/ORD-999999/cancel', 'ORDER_NOT_FOUND'],
      ['GET', '/api/v1/settlements/' + fill.settlement_id, undefined, '/api/v1/settlements/STL-999999', 'SETTLEMENT_NOT_FOUND'],
      ['POST', '/api/v1/settlements/simulate', {settlement_id: fill.settlement_id}, null, 'SETTLEMENT_NOT_FOUND']
    ];
    for (const [method, path, body, missingPath, code] of probes) {
      const before = stateFingerprint(t.market);
      const other = await t.req(method, path, body, {token: trade});
      assert.deepEqual([other.status, other.json.error.code], [404, code], 'cross-tenant ' + path);
      if (missingPath) { const missing = await t.req(method, missingPath, body, {token: trade}); assert.deepEqual([missing.status, missing.json.error.code], [other.status, other.json.error.code], 'no existence leak'); }
      assert.equal(stateFingerprint(t.market), before);
    }
    // The owner can act on the same ids.
    assert.equal((await t.req('POST', '/api/v1/orders/' + bid.order_id + '/cancel', {}, {token: food})).status, 200);
    assert.equal((await t.req('GET', '/api/v1/settlements/' + fill.settlement_id, undefined, {token: food})).status, 200);
    // Portfolio, wallet and order book show only the caller's own records.
    const otherPortfolio = (await t.req('GET', '/api/v1/portfolio', undefined, {token: trade})).json;
    assert.ok(!JSON.stringify(otherPortfolio).includes(bid.order_id) && !JSON.stringify(otherPortfolio).includes(fill.trade_id));
    const book = (await t.req('GET', '/api/v1/market/orderbook/AST-000001?currency=SIM-USDC', undefined, {token: trade})).json;
    assert.ok([...book.bids, ...book.asks].every(row => row.own === false && row.order_id === null));
    // A second seller tenant (service level: the sandbox has one seller persona) cannot touch T-FARM's asset.
    const otherSeller = {user_id: 'u-test-seller-2', tenant_id: 'T-TRADE', roles: ['TRADER', 'SELLER']};
    assert.throws(() => t.market.execute(otherSeller, {type: 'RECONFIRM_RIGHTS', payload: {asset_id: 'AST-000001'}, idempotency_key: 'idor-reconfirm-0001'}), {code: 'ASSET_NOT_FOUND'});
    // Evidence a seller imported but has not listed stays private to that seller (staff can review it).
    const unlisted = fixtures.bundle.packages[5].envelope.package_hash;
    assert.equal((await t.req('POST', '/api/v1/evidence/import', {bundle_package_hash: unlisted}, {token: seller})).status, 200);
    assert.equal((await t.req('GET', '/api/v1/evidence/' + unlisted, undefined, {token: trade})).status, 404);
    assert.ok(!(await t.req('GET', '/api/v1/evidence', undefined, {token: trade})).json.evidence.some(e => e.package_hash === unlisted));
    assert.equal((await t.req('GET', '/api/v1/evidence/' + unlisted, undefined, {token: seller})).status, 200);
    assert.equal((await t.req('GET', '/api/v1/evidence/' + unlisted, undefined, {token: risk})).status, 200);
    const listed = fixtures.bundle.packages[0].envelope.package_hash;   // behind AST-000001, already referenced publicly
    assert.equal((await t.req('GET', '/api/v1/evidence/' + listed, undefined, {token: trade})).status, 200);
    assert.equal(t.market.invariants().ok, true);
  } finally { await t.close(); }
});

test('internal signature: exact time-window edges, strict header parsing, key and body binding, sequence replay', async () => {
  const clock = {now: Date.parse('2026-11-30T03:00:00Z')};
  const t = await startApp({clock: () => clock.now});
  try {
    let n = 0;
    const evt = (over = {}) => Object.assign({event_id: 'edge-' + (++n), source: 'naft-core:edge-test', sequence: n, type: 'OWNERSHIP_VERIFICATION_EXPIRED', reason: 'boundary test', subject: {asset_ids: ['AST-000004']}}, over);
    const post = (body, headers) => t.req('POST', '/api/v1/internal/impact-events', body, {headers, key: null});
    const sig = (body, ts, secret = t.secret) => ({'x-nftm-timestamp': String(ts), 'x-nftm-signature': signEvent(secret, ts, body)});
    const code = r => r.json.error ? r.json.error.code : 'OK';
    // Window edges: |now - ts| <= 5 min is accepted, one millisecond more is refused.
    const W = EVENT_SIGNATURE_WINDOW_MS;
    for (const [delta, expected] of [[-W - 1, 'EVENT_TIMESTAMP_OUTSIDE_WINDOW'], [W + 1, 'EVENT_TIMESTAMP_OUTSIDE_WINDOW']]) {
      const b = evt({sequence: 1, event_id: 'edge-out-' + delta}); assert.equal(code(await post(b, sig(b, clock.now + delta))), expected, 'delta ' + delta);
    }
    const before = stateFingerprint(t.market);
    // Header parsing: only a plain decimal integer is a timestamp.
    const b0 = evt({sequence: 1});
    for (const bad of [clock.now + 'abc', // (leading spaces are header whitespace that HTTP itself strips, so they are not listed)
      clock.now + '.0', '1e12', '-' + clock.now, '0x' + clock.now.toString(16), '']) {
      assert.equal(code(await post(b0, {'x-nftm-timestamp': bad, 'x-nftm-signature': signEvent(t.secret, clock.now, b0)})), 'EVENT_TIMESTAMP_OUTSIDE_WINDOW', JSON.stringify(bad));
    }
    // Signature binding: other key, other body, other timestamp, upper-case or truncated hex.
    const good = sig(b0, clock.now);
    assert.equal(code(await post(b0, sig(b0, clock.now, 'x'.repeat(64)))), 'EVENT_SIGNATURE_INVALID');
    assert.equal(code(await post(Object.assign({}, b0, {subject: {asset_ids: ['AST-000001']}}), good)), 'EVENT_SIGNATURE_INVALID');
    assert.equal(code(await post(b0, {'x-nftm-timestamp': String(clock.now + 1), 'x-nftm-signature': good['x-nftm-signature']})), 'EVENT_SIGNATURE_INVALID');
    assert.equal(code(await post(b0, {'x-nftm-timestamp': good['x-nftm-timestamp'], 'x-nftm-signature': good['x-nftm-signature'].toUpperCase()})), 'EVENT_SIGNATURE_INVALID');
    assert.equal(code(await post(b0, {'x-nftm-timestamp': good['x-nftm-timestamp'], 'x-nftm-signature': good['x-nftm-signature'].slice(0, 63)})), 'EVENT_SIGNATURE_INVALID');
    assert.equal(stateFingerprint(t.market), before, 'refused internal calls change nothing');
    // Accepted exactly at both window edges.
    assert.equal(code(await post(b0, sig(b0, clock.now - W))), 'OK');
    const b1 = evt({sequence: 2});
    assert.equal(code(await post(b1, sig(b1, clock.now + W))), 'OK');
    assert.equal(t.market.s.assets.get('AST-000004').market_status, 'SUSPENDED');
    const requests = t.market.s.reverifications.size;
    // A new event id reusing a processed sequence number is a replay: refused, no new suspension work.
    const replay = evt({sequence: 2, event_id: 'edge-replayed-seq', subject: {asset_ids: ['AST-000001']}});
    assert.equal(code(await post(replay, sig(replay, clock.now))), 'EVENT_SEQUENCE_CONFLICT');
    assert.equal(t.market.s.assets.get('AST-000001').market_status, 'LISTABLE');
    assert.equal(t.market.s.reverifications.size, requests);
    assert.equal(t.market.invariants().ok, true);
  } finally { await t.close(); }
});

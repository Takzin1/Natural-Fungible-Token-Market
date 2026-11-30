/**
 * HTTP route table. The same table drives request handling and the generated OpenAPI
 * document, so documented and implemented routes cannot drift apart.
 *
 * auth: 'public'   — anonymised market data, no token
 *       'user'     — Bearer session token; `roles` restricts further
 *       'internal' — HMAC-signed service-to-service call from loopback only; never a user token
 * Mutations (`command`) additionally require an Idempotency-Key header and are executed
 * through MarketService.execute (role check, validation, transaction, audit, journal).
 */
import {commandSchema} from '../../packages/market-core/market-service.mjs';
import {S} from '../../packages/shared/schema.mjs';

const R = (method, path, spec) => Object.assign({method, path}, spec);
export const ROUTES = Object.freeze([
  // Session (sandbox personas only)
  R('GET', '/api/v1/sandbox/personas', {auth: 'public', summary: 'Sandbox personas available for demo login', tag: 'Session'}),
  R('POST', '/api/v1/session/demo-login', {auth: 'public', summary: 'Start a sandbox session for one persona (no passwords; research sandbox only)', tag: 'Session',
    body: {type: 'object', required: ['user_id'], properties: {user_id: {type: 'string', maxLength: 40}}}}),
  R('POST', '/api/v1/session/logout', {auth: 'user', summary: 'End the current session', tag: 'Session'}),
  R('GET', '/api/v1/session/me', {auth: 'user', summary: 'Current persona, tenant and roles', tag: 'Session'}),
  // Market data
  R('GET', '/api/v1/market/status', {auth: 'public', summary: 'Halt state, settlement mode, pricing health, feeds and event sources', tag: 'Market'}),
  R('GET', '/api/v1/market/assets', {auth: 'public', summary: 'Synthetic assets with tradability, best bid/ask and last sandbox trade', tag: 'Market', query: ['category', 'status', 'q']}),
  R('GET', '/api/v1/market/assets/:id', {auth: 'public', summary: 'One asset with every independent state axis', tag: 'Market'}),
  R('GET', '/api/v1/market/orderbook/:id', {auth: 'public', summary: 'Order book of one asset in one settlement currency', tag: 'Market', query: ['currency']}),
  R('GET', '/api/v1/market/trades', {auth: 'public', summary: 'Anonymised sandbox trade history', tag: 'Market', query: ['asset_id', 'limit']}),
  // Trading
  R('POST', '/api/v1/quotes', {auth: 'user', command: 'REQUEST_QUOTE', summary: 'Expiring settlement estimate (not an offer)', tag: 'Trading'}),
  R('POST', '/api/v1/orders', {auth: 'user', command: 'PLACE_ORDER', summary: 'Place a limit order (SELL creates a listing)', tag: 'Trading'}),
  R('POST', '/api/v1/orders/:id/cancel', {auth: 'user', command: 'CANCEL_ORDER', param: 'order_id', summary: 'Cancel an own open order', tag: 'Trading'}),
  R('GET', '/api/v1/portfolio', {auth: 'user', summary: 'Holdings, orders, trades, settlements and retirements of the caller’s tenant', tag: 'Trading'}),
  R('GET', '/api/v1/wallet/balance', {auth: 'user', summary: 'Simulated SIM-USDC / SIM-JPYC balances (not real stablecoins)', tag: 'Trading'}),
  R('POST', '/api/v1/retirements/simulate', {auth: 'user', command: 'RETIRE', summary: 'Simulated retirement (not a registry retirement)', tag: 'Trading'}),
  // Settlement
  R('POST', '/api/v1/settlements/simulate', {auth: 'user', command: 'RETRY_SETTLEMENT', summary: 'Run a simulated settlement attempt for a retryable settlement', tag: 'Settlement'}),
  R('GET', '/api/v1/settlements/:id', {auth: 'user', summary: 'One settlement (participants and staff only)', tag: 'Settlement'}),
  R('POST', '/api/v1/settlements/:id/resolve', {auth: 'user', roles: ['RISK_OFFICER'], command: 'RESOLVE_HELD_SETTLEMENT', param: 'settlement_id', summary: 'Release or unwind a held settlement', tag: 'Settlement'}),
  // Registry and evidence
  R('POST', '/api/v1/assets', {auth: 'user', roles: ['SELLER'], command: 'REGISTER_ASSET', summary: 'Register an independent synthetic asset backed by imported evidence', tag: 'Registry'}),
  R('POST', '/api/v1/assets/:id/reconfirm-rights', {auth: 'user', roles: ['SELLER'], command: 'RECONFIRM_RIGHTS', param: 'asset_id', summary: 'Mock rights reconfirmation by the synthetic registry adapter', tag: 'Registry'}),
  R('GET', '/api/v1/evidence', {auth: 'user', summary: 'Imported evidence packages', tag: 'Evidence'}),
  R('GET', '/api/v1/evidence/catalog', {auth: 'user', roles: ['SELLER', 'MARKET_ADMIN', 'RISK_OFFICER'], summary: 'Packages available in the loaded NaFT evidence bundle', tag: 'Evidence'}),
  R('POST', '/api/v1/evidence/import', {auth: 'user', roles: ['SELLER'], command: 'IMPORT_EVIDENCE', summary: 'Import and verify a NaFT Compiler Package Envelope or BlueCarbon receipt', tag: 'Evidence',
    body: {type: 'object', properties: {bundle_package_hash: S.hex64, kind: {type: 'string', enum: ['NAFT_COMPILER_PACKAGE', 'NAFT_BLUECARBON_RECEIPT']}, envelope: {type: 'object', additionalProperties: true}, receipt: {type: 'object', additionalProperties: true},
      source_repository: {type: 'string', maxLength: 120}, source_commit: {type: 'string', maxLength: 40}}}}),
  R('GET', '/api/v1/evidence/:id', {auth: 'user', summary: 'Redacted evidence package view with provenance graph and lineage', tag: 'Evidence'}),
  // Risk and audit
  R('GET', '/api/v1/risk/alerts', {auth: 'user', roles: ['RISK_OFFICER', 'MARKET_ADMIN'], summary: 'Risk alerts and settled-trade risk notices', tag: 'Risk'}),
  R('POST', '/api/v1/risk/alerts/:id/ack', {auth: 'user', roles: ['RISK_OFFICER', 'MARKET_ADMIN'], command: 'ACK_ALERT', param: 'alert_id', summary: 'Acknowledge an alert', tag: 'Risk'}),
  R('GET', '/api/v1/risk/reverifications', {auth: 'user', roles: ['RISK_OFFICER', 'MARKET_ADMIN'], summary: 'Re-verification requests with unmet preconditions', tag: 'Risk'}),
  R('GET', '/api/v1/risk/held-settlements', {auth: 'user', roles: ['RISK_OFFICER', 'MARKET_ADMIN'], summary: 'Settlements on hold waiting for a release or unwind decision', tag: 'Risk'}),
  R('POST', '/api/v1/risk/reverifications/:id/decision', {auth: 'user', roles: ['RISK_OFFICER'], command: 'DECIDE_REVERIFICATION', param: 'request_id', summary: 'Human decision: RESUME, REQUEST_MORE_EVIDENCE or DELIST', tag: 'Risk'}),
  R('GET', '/api/v1/audit/events', {auth: 'user', roles: ['RISK_OFFICER', 'MARKET_ADMIN'], summary: 'Hash-chained audit log (latest first) with chain verification', tag: 'Audit', query: ['subject', 'action', 'limit']}),
  R('POST', '/api/v1/internal/impact-events', {auth: 'internal', command: 'INGEST_IMPACT_EVENT', summary: 'dMRV change event (HMAC-signed, loopback only, not for users)', tag: 'Internal', internal: true}),
  // Administration
  R('POST', '/api/v1/admin/feeds/fx', {auth: 'user', roles: ['MARKET_ADMIN'], command: 'SET_FX', summary: 'Set the USD/JPY assumption feed', tag: 'Admin'}),
  R('POST', '/api/v1/admin/feeds/peg', {auth: 'user', roles: ['MARKET_ADMIN'], command: 'SET_PEG', summary: 'Set a simulated peg assumption', tag: 'Admin'}),
  R('POST', '/api/v1/admin/feeds/fx/confirm-anomaly', {auth: 'user', roles: ['MARKET_ADMIN'], command: 'CONFIRM_FX_ANOMALY', summary: 'Confirm an FX jump after review', tag: 'Admin'}),
  R('POST', '/api/v1/admin/funds/mint', {auth: 'user', roles: ['MARKET_ADMIN'], command: 'MINT_SIM_FUNDS', summary: 'Credit simulated sandbox funds (never real stablecoins)', tag: 'Admin'}),
  R('POST', '/api/v1/admin/market/halt', {auth: 'user', roles: ['MARKET_ADMIN'], command: 'HALT_MARKET', summary: 'Emergency market halt', tag: 'Admin'}),
  R('POST', '/api/v1/admin/market/resume', {auth: 'user', roles: ['MARKET_ADMIN'], command: 'RESUME_MARKET', summary: 'Resume after a halt', tag: 'Admin'}),
  R('POST', '/api/v1/admin/settlement/failure-injection', {auth: 'user', roles: ['MARKET_ADMIN'], command: 'SET_SETTLEMENT_FAILURE', summary: 'Inject simulated settlement failures (testing)', tag: 'Admin'}),
  R('POST', '/api/v1/admin/naft/relay-event', {auth: 'user', roles: ['MARKET_ADMIN'], summary: 'Relay one impact event from the loaded NaFT bundle through the signed internal path', tag: 'Admin',
    body: {type: 'object', required: ['bundle_event_id'], properties: {bundle_event_id: {type: 'string', maxLength: 60}}}}),
  R('GET', '/api/v1/admin/invariants', {auth: 'user', roles: ['MARKET_ADMIN', 'RISK_OFFICER'], summary: 'Ledger conservation, supply and audit chain check', tag: 'Admin'}),
  R('GET', '/api/v1/openapi.json', {auth: 'public', summary: 'This API description', tag: 'Meta'}),
  R('GET', '/api/v1/health', {auth: 'public', summary: 'Liveness', tag: 'Meta'})
]);

function toJsonSchema(s) {
  if (!s) return {type: 'object'};
  const out = {};
  for (const [k, v] of Object.entries(s)) {
    if (k === 'properties') out.properties = Object.fromEntries(Object.entries(v).map(([p, ps]) => [p, toJsonSchema(ps)]));
    else if (k === 'items') out.items = toJsonSchema(v);
    else out[k] = v;
  }
  if (out.type === 'object' && out.additionalProperties === undefined) out.additionalProperties = false;
  return out;
}
export function buildOpenApi() {
  const paths = {};
  for (const r of ROUTES) {
    const p = r.path.replace(/:([a-z_]+)/g, '{$1}'), op = {summary: r.summary, tags: [r.tag], operationId: r.method.toLowerCase() + r.path.replace(/[^A-Za-z0-9]+/g, '_')};
    const params = [...r.path.matchAll(/:([a-z_]+)/g)].map(m => ({name: m[1], in: 'path', required: true, schema: {type: 'string'}}));
    for (const q of r.query || []) params.push({name: q, in: 'query', required: false, schema: {type: 'string'}});
    if (r.command) params.push({name: 'Idempotency-Key', in: 'header', required: true, schema: {type: 'string', pattern: '^[A-Za-z0-9][A-Za-z0-9._:-]{7,127}$'}});
    if (r.auth === 'internal') params.push({name: 'X-NFTM-Timestamp', in: 'header', required: true, schema: {type: 'string'}}, {name: 'X-NFTM-Signature', in: 'header', required: true, schema: {type: 'string'}});
    if (params.length) op.parameters = params;
    let body = r.body || (r.command ? commandSchema(r.command) : null);
    if (body && r.param && body.properties) body = Object.assign({}, body, {required: (body.required || []).filter(x => x !== r.param), properties: Object.fromEntries(Object.entries(body.properties).filter(([k]) => k !== r.param))});
    if (body) op.requestBody = {required: true, content: {'application/json': {schema: toJsonSchema(body)}}};
    op.security = r.auth === 'user' ? [{sandboxSession: []}] : r.auth === 'internal' ? [{internalHmac: []}] : [];
    if (r.roles) op['x-roles'] = r.roles;
    if (r.internal) op['x-internal'] = true;
    op.responses = {200: {description: 'OK'}, 400: {description: 'Invalid input'}, 401: {description: 'Unauthenticated'}, 403: {description: 'Role or tenant blocked'}, 404: {description: 'Not found'},
      409: {description: 'Conflict (state, idempotency or fail-closed rule)'}, 422: {description: 'Verification failed'}, 429: {description: 'Rate limited'}};
    (paths[p] = paths[p] || {})[r.method.toLowerCase()] = op;
  }
  return {openapi: '3.1.0', info: {title: 'NaFT Market API (research sandbox)', version: '0.81.0',
    description: 'Evidence-backed environmental asset market sandbox with simulated stablecoin settlement. Synthetic assets and SIM-USDC / SIM-JPYC only; no real value, no certified credits, no chain transactions.'},
    servers: [{url: 'http://127.0.0.1:8790'}], paths,
    components: {securitySchemes: {sandboxSession: {type: 'http', scheme: 'bearer', description: 'Token from POST /api/v1/session/demo-login (sandbox personas only)'},
      internalHmac: {type: 'apiKey', in: 'header', name: 'X-NFTM-Signature', description: 'hex HMAC-SHA256(secret, timestamp + "." + canonical JSON body); loopback only'}}}};
}

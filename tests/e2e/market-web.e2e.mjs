#!/usr/bin/env node
/**
 * Browser E2E of the Definition-of-Done flow through the real web UI and HTTP API.
 * Requires a Playwright installation with Chromium (not a repository dependency):
 *   node tests/e2e/market-web.e2e.mjs [--screenshots docs/screenshots]
 * Exits 0 on success, 1 on failure, 2 when Playwright/Chromium is unavailable (reported as SKIPPED).
 */
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
import {MarketService} from '../../packages/market-core/market-service.mjs';
import {MemoryJournal} from '../../packages/market-core/journal.mjs';
import {createMarketApp} from '../../apps/market-api/server.mjs';
import {TENANTS, seedSandbox, loadNaftFixtures} from '../../apps/market-api/sandbox-config.mjs';

const require = createRequire(import.meta.url);
let chromium;
try { ({chromium} = require('playwright')); } catch { console.log('E2E SKIPPED: playwright is not installed'); process.exit(2); }
const shotsDir = process.argv.includes('--screenshots') ? process.argv[process.argv.indexOf('--screenshots') + 1] : null;
if (shotsDir) mkdirSync(shotsDir, {recursive: true});

const fixtures = loadNaftFixtures();
const market = new MarketService({tenants: TENANTS, journal: new MemoryJournal()});
seedSandbox(market, {level: 'demo', fixtures});
const app = createMarketApp({market, bundle: fixtures.bundle, internalSecret: randomBytes(32).toString('hex'), rateLimit: {capacity: 1000, refill_per_sec: 1000}});
await new Promise(r => app.server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + app.server.address().port + '/';
let browser, passed = 0;
const step = label => { passed++; console.log('  ok', passed, label); };
try {
  try { browser = await chromium.launch(); }
  catch (error) { console.log('E2E SKIPPED: Chromium could not start (' + String(error.message).split('\n')[0] + ')'); process.exit(2); }
  const page = await browser.newPage({viewport: {width: 1366, height: 900}, deviceScaleFactor: shotsDir ? 2 : 1});
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const shot = async name => { if (shotsDir) await page.screenshot({path: shotsDir + '/' + name + '.png', fullPage: false}); };
  const toast = async re => {
    try { await page.waitForFunction(r => new RegExp(r).test(document.getElementById('toast').textContent) && document.getElementById('toast').classList.contains('show'), re.source, {timeout: 8000}); }
    catch (error) { throw new Error('expected toast ' + re + ' but saw: ' + (await page.textContent('#toast'))); }
    return page.textContent('#toast');
  };
  const as = async userId => { await page.selectOption('#persona', userId); await toast(/サンドボックスに入りました/); };
  const go = async hash => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(250); await page.waitForLoadState('networkidle'); };

  await page.goto(base + '#/market');
  await page.waitForSelector('[data-testid=asset-table] tbody tr');
  assert.match(await page.textContent('.sandbox-banner'), /研究用サンドボックス/);
  assert.equal(await page.locator('[data-testid=asset-table] tbody tr').count(), 5);
  assert.equal(await page.textContent('[data-testid=kpi-suspended]'), '0');
  await shot('01-market-overview');
  step('market overview lists 5 synthetic assets with the sandbox notice');

  // Seller: import (verify) evidence, register an independent synthetic asset, list it.
  await as('u-seller-farm');
  await go('#/seller');
  const claim5 = fixtures.bundle.packages[4].envelope.package_hash;
  await page.click(`[data-import="${claim5}"]`);
  assert.match(await toast(/検証して取り込みました/), /項目合格/);
  step('1-2. NaFT package imported through the gateway (integrity, pins, lineage checked)');
  await page.selectOption('#reg-package', claim5);
  await page.fill('#reg-title', '合成 バイオ炭ロット F（E2E）');
  await page.selectOption('#reg-category', 'BIOCHAR');
  await page.fill('#reg-quantity', '30');
  await page.fill('#reg-serial', 'SYN-BIO-E2E-0006');
  await page.click('#btn-register');
  assert.match(await toast(/を登録しました/), /AST-000006/);
  await shot('02-seller-dashboard');
  step('3. independent synthetic asset registered (quantity declared, not derived from research estimates)');
  await go('#/trade/AST-000006');
  await page.click('text=売り（出品）');
  await page.fill('#order-price', '19.50');
  await page.fill('#order-qty', '30');
  await page.click('#btn-order');
  assert.match(await toast(/注文を受け付けました/), /未約定/);
  step('4. asset listed with a SIM-USDC sell order');

  // Buyer: quote, buy, match, simulated settlement.
  await as('u-buyer-food');
  await go('#/trade/AST-000001');
  await page.fill('#order-price', '14.20');
  await page.fill('#order-qty', '5');
  await page.click('#btn-quote');
  await page.waitForSelector('[data-testid=quote-total]');
  assert.match(await page.textContent('[data-testid=quote-total]'), /71\.213 SIM-USDC/);
  await shot('03-trading-quote');
  step('5. SIM-USDC settlement quote with fee, final estimate, expiry and confidence');
  await page.click('#btn-order');
  assert.match(await toast(/件約定しました/), /決済済み（模擬）/);
  step('6-7. buy order matched at price-time priority');
  await go('#/portfolio');
  await page.waitForSelector('[data-testid=holdings] tbody tr');
  assert.match(await page.textContent('[data-testid=holdings]'), /AST-000001/);
  assert.match(await page.textContent('[data-testid=settlements]'), /決済済み（模擬）/);
  assert.match(await page.textContent('[data-testid=wallet-SIM-USDC]'), /19928\.787/);
  await shot('04-portfolio');
  step('8. simulated settlement and internal ledger reflected in wallet and holdings');

  // Admin relays NaFT's evidence revocation; only the dependent asset stops.
  await as('u-admin');
  await go('#/risk');
  await page.click('[data-relay="naft-export-0002"]');
  assert.match(await toast(/影響を受けた資産 1件を停止/), /AST-000001/);
  step('9. NaFT EVIDENCE_REVOKED event relayed through the signed internal path');
  await go('#/market');
  assert.equal(await page.textContent('[data-testid=kpi-suspended]'), '1');
  const suspendedRows = await page.locator('[data-testid=asset-table] tbody tr', {hasText: '取引停止中'}).count();
  assert.equal(suspendedRows, 1);
  assert.match(await page.textContent('[data-asset=AST-000001]'), /EVIDENCE_REVOKED/);
  await shot('05-market-after-revocation');
  step('10. only the affected asset is suspended, with the re-verification reason');
  await go('#/trade/AST-000001');
  await page.waitForSelector('[data-testid=trade-suspended]');
  assert.match(await page.textContent('[data-testid=trade-history]'), /決済済み（模擬）/);
  step('11. settled trade history retained after suspension');

  // Re-verification: seller imports NaFT's replacement successor; risk officer resumes.
  await as('u-seller-farm');
  await go('#/seller');
  const successor = fixtures.bundle.successors.find(s => s.supersedes === fixtures.bundle.packages[0].envelope.package_hash && s.methodology_key === 'NAFT-SYNTHETIC@1');
  await page.click(`[data-import="${successor.envelope.package_hash}"]`);
  await toast(/検証して取り込みました/);
  await as('u-risk');
  await go('#/risk');
  const rv = page.locator('[data-testid=reverifications] tr', {hasText: 'AST-000001'}).first();
  assert.match(await rv.textContent(), /前提条件はすべて充足/);
  await shot('06-risk-console');
  await rv.locator('input[data-reason]').fill('NaFT の後継パッケージを独立ピンで検証済み。合成サンドボックスでの再開判断。');
  await rv.locator('button[data-resume]').click();
  assert.match(await toast(/再開/), /RVR-/);
  await go('#/market');
  assert.equal(await page.textContent('[data-testid=kpi-suspended]'), '0');
  await go('#/asset/AST-000001');
  assert.match(await page.textContent('main'), /HUMAN_DECISION:RVR-/);
  await shot('07-asset-detail-resumed');
  step('12. re-verified with the successor package and returned to the market');

  await go('#/evidence/' + successor.envelope.package_hash);
  await page.waitForSelector('[data-testid=evidence-detail]');
  const detail = await page.textContent('[data-testid=evidence-detail]');
  assert.ok(!/FARMER-DEMO|FIELD-NFTM/.test(detail), 'no farmer or raw field identifiers in the explorer');
  step('evidence explorer shows lineage without farmer or raw field identifiers');

  // Mobile layout: no horizontal page scroll on the overview.
  await page.setViewportSize({width: 375, height: 812});
  await go('#/market');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(overflow <= 1, 'horizontal overflow ' + overflow + 'px');
  await shot('08-mobile-market');
  step('375px viewport: no horizontal page overflow (tables scroll inside their container)');

  assert.deepEqual(errors, [], 'browser console/page errors');
  const inv = market.invariants();
  assert.equal(inv.ok, true);
  step('no browser errors; ledger conservation and audit chain intact');
  console.log('E2E RESULT: ' + passed + ' passed, 0 failed');
} catch (error) {
  console.error('E2E FAILED after ' + passed + ' steps:', error && error.message);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  app.server.close();
}

#!/usr/bin/env node
/**
 * Start the NaFT Market sandbox: node apps/market-api/main.mjs [--port 8790] [--data-dir .nftm-data] [--seed demo|base|none] [--memory]
 *
 * Binds to 127.0.0.1 only. State is the append-only journal in --data-dir (replayed on
 * start); --memory keeps everything in memory. The internal-event HMAC secret is generated
 * on first start and stored in the data directory with mode 0600; it is never committed.
 */
import {existsSync, readFileSync, mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {MarketService} from '../../packages/market-core/market-service.mjs';
import {FileJournal, MemoryJournal, writeSecretFile} from '../../packages/market-core/journal.mjs';
import {createMarketApp} from './server.mjs';
import {TENANTS, seedSandbox, loadNaftFixtures} from './sandbox-config.mjs';

const args = process.argv.slice(2), opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
const port = Number(opt('--port', '8790')), seed = opt('--seed', 'demo'), memory = args.includes('--memory'), dataDir = opt('--data-dir', '.nftm-data');
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('INVALID_PORT');
if (!['demo', 'base', 'none'].includes(seed)) throw new Error('INVALID_SEED_LEVEL');

let secret;
if (memory) secret = randomBytes(32).toString('hex');
else {
  mkdirSync(dataDir, {recursive: true});
  const secretPath = join(dataDir, 'internal-event-secret');
  if (!existsSync(secretPath)) writeSecretFile(secretPath, randomBytes(32).toString('hex'));
  secret = readFileSync(secretPath, 'utf8').trim();
}
const journal = memory ? new MemoryJournal() : new FileJournal(dataDir);
const fixtures = loadNaftFixtures();
const market = new MarketService({tenants: TENANTS, journal});
if (journal.count === 0 && seed !== 'none') seedSandbox(market, {level: seed, fixtures});
const app = createMarketApp({market, bundle: fixtures.bundle, internalSecret: secret});
app.server.listen(port, '127.0.0.1', () => {
  console.log(`NaFT Market research sandbox: http://127.0.0.1:${app.server.address().port}/  (journal: ${memory ? 'memory' : join(dataDir, 'journal.jsonl')}, ${journal.count} commands)`);
  console.log('Synthetic assets and simulated SIM-USDC / SIM-JPYC only. No real value, no certified credits, no chain transactions.');
});
const stop = () => { app.server.close(); journal.close(); process.exit(0); };
process.on('SIGINT', stop); process.on('SIGTERM', stop);

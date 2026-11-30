/**
 * Append-only command journal with a single-writer lock.
 *
 * Each committed command is written as one JSON line linked by SHA-256 to the previous
 * line and fsync'ed before the caller is answered (write-ahead). On start the market
 * replays the journal deterministically and compares every recorded result hash.
 *
 * Concurrency model: one writer process per data directory, enforced by an exclusive
 * lock file. Multi-process writers and distributed transactions are NOT supported.
 */
import {openSync, writeSync, fsyncSync, closeSync, readFileSync, existsSync, mkdirSync, unlinkSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {hashObject} from '../shared/canonical.mjs';
import {fail} from '../shared/errors.mjs';

export const JOURNAL_GENESIS = hashObject({schema: 'nftm-command-journal/1', genesis: true});

export class FileJournal {
  constructor(directory) {
    mkdirSync(directory, {recursive: true});
    this.path = join(directory, 'journal.jsonl');
    this.lockPath = join(directory, 'journal.lock');
    try { this.lockFd = openSync(this.lockPath, 'wx'); }
    catch (error) { if (error.code === 'EEXIST') fail('JOURNAL_LOCKED_BY_ANOTHER_PROCESS', 503); throw error; }
    writeSync(this.lockFd, String(process.pid));
    this.head = JOURNAL_GENESIS;
    this.count = 0;
  }
  read() {
    if (!existsSync(this.path)) return [];
    const lines = readFileSync(this.path, 'utf8').split('\n').filter(Boolean);
    let head = JOURNAL_GENESIS;
    const records = lines.map((line, i) => {
      let r;
      try { r = JSON.parse(line); } catch { fail('JOURNAL_CORRUPT_LINE:' + (i + 1), 500); }
      const {line_hash, ...body} = r;
      if (r.seq !== i + 1 || r.previous_hash !== head || hashObject(body) !== line_hash) fail('JOURNAL_CHAIN_BROKEN:' + (i + 1), 500);
      head = line_hash;
      return r;
    });
    this.head = head; this.count = records.length;
    return records;
  }
  append(record) {
    const body = Object.assign({seq: this.count + 1, previous_hash: this.head}, record);
    body.line_hash = hashObject(body);
    const fd = openSync(this.path, 'a');
    try { writeSync(fd, JSON.stringify(body) + '\n'); fsyncSync(fd); } finally { closeSync(fd); }
    this.head = body.line_hash; this.count = body.seq;
    return body;
  }
  close() {
    if (this.lockFd === undefined) return;
    closeSync(this.lockFd); this.lockFd = undefined;
    try { unlinkSync(this.lockPath); } catch { /* already removed */ }
  }
}
/** In-memory journal with the same chain format, for tests and benchmarks. */
export class MemoryJournal {
  constructor() { this.records = []; this.head = JOURNAL_GENESIS; this.count = 0; }
  read() { return this.records.slice(); }
  append(record) {
    const body = Object.assign({seq: this.count + 1, previous_hash: this.head}, record);
    body.line_hash = hashObject(body);
    this.records.push(body); this.head = body.line_hash; this.count = body.seq;
    return body;
  }
  close() {}
}
export function writeSecretFile(path, value) { writeFileSync(path, value, {mode: 0o600}); }

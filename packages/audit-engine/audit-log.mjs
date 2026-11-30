/**
 * Append-only, SHA-256 hash-chained audit log. Entries are never edited or removed by any
 * supported operation. The chain detects partial modification; it is not a signature and
 * not an independent witness (whoever controls every copy can rebuild it).
 */
import {hashObject, assertJsonSafe} from '../shared/canonical.mjs';

export const AUDIT_GENESIS = hashObject({schema: 'nftm-audit-log/1', genesis: true});

export class AuditLog {
  constructor() { this.entries = []; this.head = AUDIT_GENESIS; }
  append(tx, {at, actor, action, subject, payload}) {
    assertJsonSafe(payload);
    const entry = {seq: this.entries.length + 1, at, actor: actor || 'system', action, subject: subject || null, payload, previous_hash: this.head};
    entry.entry_hash = hashObject(entry);
    tx.push(this.entries, entry);
    tx.setVar(this, 'head', entry.entry_hash);
    return entry;
  }
  verify() {
    let head = AUDIT_GENESIS;
    for (let i = 0; i < this.entries.length; i++) {
      const e = this.entries[i], {entry_hash, ...body} = e;
      if (e.seq !== i + 1 || e.previous_hash !== head || hashObject(body) !== entry_hash) return {status: 'BROKEN', at_seq: i + 1};
      head = entry_hash;
    }
    return {status: head === this.head ? 'VALID' : 'BROKEN', entries: this.entries.length, head};
  }
  query({subject, action, since_seq = 0, limit = 200} = {}) {
    const out = [];
    for (let i = this.entries.length - 1; i >= 0 && out.length < limit; i--) {
      const e = this.entries[i];
      if (e.seq <= since_seq) break;
      if ((!subject || e.subject === subject) && (!action || e.action === action)) out.push(e);
    }
    return out;
  }
}

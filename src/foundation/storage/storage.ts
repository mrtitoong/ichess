// The store over a StorageBackend (ADR-0005 §1, §7; local-storage Core Rules
// 1-3). `data` is wrapped in the envelope and never inspected.
import { NAMESPACES } from './constants';
import type { Namespace, PutResult, Storage, StorageDeps, StoredEnvelope } from './types';

/** Version written to a namespace that declared no schema. */
const UNDECLARED_VERSION = 1;

/**
 * The stored text of a record. Throws a `TypeError` when `data` has no JSON form
 * (`undefined`, a function, a symbol, a BigInt, a cycle): that is a bug in the
 * caller, and writing it would replace a good record with a corrupt one.
 */
function serialize(v: number, writtenAt: number, data: unknown): string {
  if (JSON.stringify(data) === undefined) throw new TypeError('storage: data has no JSON form');
  const envelope: StoredEnvelope = { v, writtenAt, data };
  return JSON.stringify(envelope);
}

/**
 * Creates the store. Does no I/O at construction.
 *
 * @example
 * // src/app/main.ts
 * const storage = createStorage({ backend, now: () => Date.now(), log: (msg, err) => console.error(msg, err) });
 */
export function createStorage(deps: StorageDeps): Storage {
  const versions = new Map<Namespace, number>();

  /** Logs and reports whether `ns` is outside the fixed list. */
  function isUnknown(ns: Namespace, operation: string): boolean {
    if (NAMESPACES.includes(ns)) return false;
    deps.log(`storage: ${operation} refused, unknown namespace "${ns}"`, undefined);
    return true;
  }

  const unknownNamespace = (): PutResult => ({ ok: false, reason: 'unknown-namespace' });

  return {
    async loadAll(ns) {
      if (isUnknown(ns, 'loadAll')) throw new Error('unknown-namespace');
      const records = new Map<string, StoredEnvelope>();
      for (const record of await deps.backend.getAllByNs(ns)) {
        records.set(record.id.slice(ns.length + 1), JSON.parse(record.json) as StoredEnvelope);
      }
      return { records, corruptKeys: [], state: 'ok' };
    },

    async put(ns, key, data) {
      if (isUnknown(ns, 'put')) return unknownNamespace();
      const json = serialize(versions.get(ns) ?? UNDECLARED_VERSION, deps.now(), data);
      await deps.backend.put({ id: `${ns}/${key}`, ns, json });
      return { ok: true };
    },

    async remove(ns, key) {
      if (isUnknown(ns, 'remove')) return unknownNamespace();
      await deps.backend.delete(`${ns}/${key}`);
      return { ok: true };
    },

    registerSchema(ns, version) {
      versions.set(ns, version);
    },
  };
}

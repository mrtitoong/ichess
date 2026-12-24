// The store over a StorageBackend (ADR-0005 §1, §7; local-storage Core Rules
// 1-4). `data` is wrapped in the envelope and never inspected.
import { NAMESPACES } from './constants';
import type { LoadResult, Namespace, PutResult, Storage, StorageDeps, StorageStatus, StoredEnvelope } from './types';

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

/** Logs and reports whether `ns` is outside the fixed list. */
function isUnknown(deps: StorageDeps, ns: Namespace, operation: string): boolean {
  if (NAMESPACES.includes(ns)) return false;
  deps.log(`storage: ${operation} refused, unknown namespace "${ns}"`, undefined);
  return true;
}

/** Why a write must not reach the backend, or `undefined` when it may. */
function refusal(deps: StorageDeps, opened: boolean, ns: Namespace, operation: string): PutResult | undefined {
  if (isUnknown(deps, ns, operation)) return { ok: false, reason: 'unknown-namespace' };
  if (opened) return undefined;
  deps.log(`storage: ${operation} refused, the store is not open yet`, undefined);
  return { ok: false, reason: 'not-ready' };
}

/**
 * Makes the one backend call of a write, without retrying, and keeps
 * `failedIds` equal to the records whose last write failed. That relies on the
 * backend settling writes in call order (see `StorageBackend`).
 */
async function write(
  deps: StorageDeps,
  failedIds: Set<string>,
  id: string,
  send: () => Promise<void>,
): Promise<PutResult> {
  try {
    await send();
  } catch (err) {
    failedIds.add(id);
    deps.log(`storage: write of "${id}" failed`, err);
    const quota = (err as { name?: unknown } | null)?.name === 'QuotaExceededError';
    return { ok: false, reason: quota ? 'quota' : 'io' };
  }
  failedIds.delete(id);
  return { ok: true };
}

/** `Storage.loadAll`: every record of `ns`, by key. */
async function loadRecords(deps: StorageDeps, ns: Namespace): Promise<LoadResult> {
  if (isUnknown(deps, ns, 'loadAll')) throw new Error('unknown-namespace');
  const records = new Map<string, StoredEnvelope>();
  for (const record of await deps.backend.getAllByNs(ns)) {
    records.set(record.id.slice(ns.length + 1), JSON.parse(record.json) as StoredEnvelope);
  }
  return { records, corruptKeys: [], state: 'ok' };
}

/**
 * Creates the store. Does no I/O at construction.
 *
 * @example
 * // src/app/main.ts
 * const storage = createStorage({ backend, now: () => Date.now(), log: (msg, err) => console.error(msg, err) });
 * await storage.open();
 */
export function createStorage(deps: StorageDeps): Storage {
  const versions = new Map<Namespace, number>();
  const failedIds = new Set<string>();
  let opened = false;

  const status = (): StorageStatus => (!opened ? 'opening' : failedIds.size > 0 ? 'degraded' : 'ready');

  return {
    async open() {
      opened = true;
      return status();
    },

    status,

    loadAll: (ns) => loadRecords(deps, ns),

    async put(ns, key, data) {
      const refused = refusal(deps, opened, ns, 'put');
      if (refused) return refused;
      const json = serialize(versions.get(ns) ?? UNDECLARED_VERSION, deps.now(), data);
      const id = `${ns}/${key}`;
      return write(deps, failedIds, id, () => deps.backend.put({ id, ns, json }));
    },

    async remove(ns, key) {
      const refused = refusal(deps, opened, ns, 'remove');
      if (refused) return refused;
      const id = `${ns}/${key}`;
      return write(deps, failedIds, id, () => deps.backend.delete(id));
    },

    registerSchema(ns, version) {
      versions.set(ns, version);
    },
  };
}

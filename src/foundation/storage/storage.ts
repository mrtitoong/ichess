// The store over a StorageBackend (ADR-0005 §1, §7; local-storage Core Rules
// 1-4). `data` is wrapped in the envelope and never inspected.
import { NAMESPACES, PERSISTENCE_KEY } from './constants';
import { askPersistence, openBackend } from './open';
import { createStatusTracker } from './status';
import type { StatusTracker } from './status';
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
function refusal(deps: StorageDeps, status: StorageStatus, ns: Namespace, operation: string): PutResult | undefined {
  if (isUnknown(deps, ns, operation)) return { ok: false, reason: 'unknown-namespace' };
  if (status !== 'opening' && status !== 'unavailable') return undefined;
  deps.log(`storage: ${operation} refused, the store is ${status}`, undefined);
  return { ok: false, reason: status === 'opening' ? 'not-ready' : 'io' };
}

/**
 * Makes the one backend call of a write, without retrying, and tells `tracker`
 * how it ended. The status is right only if the backend settles writes in call
 * order (see `StorageBackend`).
 */
async function write(
  deps: StorageDeps,
  tracker: StatusTracker,
  id: string,
  send: () => Promise<void>,
): Promise<PutResult> {
  try {
    await send();
  } catch (err) {
    deps.log(`storage: write of "${id}" failed`, err);
    tracker.writeEnded(id, false);
    const quota = (err as { name?: unknown } | null)?.name === 'QuotaExceededError';
    return { ok: false, reason: quota ? 'quota' : 'io' };
  }
  tracker.writeEnded(id, true);
  return { ok: true };
}

/** `Storage.loadAll`: every record of `ns`, by key; none while `unavailable`. */
async function loadRecords(deps: StorageDeps, status: StorageStatus, ns: Namespace): Promise<LoadResult> {
  if (isUnknown(deps, ns, 'loadAll')) throw new Error('unknown-namespace');
  const records = new Map<string, StoredEnvelope>();
  if (status === 'unavailable') return { records, corruptKeys: [], state: 'ok' };
  for (const record of await deps.backend.getAllByNs(ns)) {
    records.set(record.id.slice(ns.length + 1), JSON.parse(record.json) as StoredEnvelope);
  }
  return { records, corruptKeys: [], state: 'ok' };
}

/** The one opening of `store`: settles its status, then asks for persistence. */
async function start(deps: StorageDeps, tracker: StatusTracker, store: Storage): Promise<void> {
  const opened = await openBackend(deps);
  tracker.openEnded(opened);
  if (!opened) return;
  const id = `meta/${PERSISTENCE_KEY}`;
  const save = async (data: unknown): Promise<void> => {
    const json = serialize(UNDECLARED_VERSION, deps.now(), data);
    await deps.backend.put({ id, ns: 'meta', json }); // past `tracker`: not the learner's progress
  };
  void askPersistence(deps, { loadAll: store.loadAll, save }); // not awaited: a prompt may stay unanswered
}

/**
 * Creates the store. Does no I/O at construction.
 *
 * @example
 * // src/app/main.ts
 * const storage = createStorage({
 *   backend,
 *   bus,
 *   tuning: tuning.storage,
 *   now: () => Date.now(),
 *   startTimer: (fn, ms) => {
 *     const timer = setTimeout(fn, ms);
 *     return () => clearTimeout(timer);
 *   },
 *   log: (msg, err) => console.error(msg, err),
 * });
 * await storage.open();
 */
export function createStorage(deps: StorageDeps): Storage {
  const versions = new Map<Namespace, number>();
  const tracker = createStatusTracker(deps.bus);
  let opening: Promise<void> | undefined;

  const storage: Storage = {
    async open() {
      await (opening ??= start(deps, tracker, storage));
      return tracker.current();
    },

    status: tracker.current,

    loadAll: (ns) => loadRecords(deps, tracker.current(), ns),

    async put(ns, key, data) {
      const refused = refusal(deps, tracker.current(), ns, 'put');
      if (refused) return refused;
      const json = serialize(versions.get(ns) ?? UNDECLARED_VERSION, deps.now(), data);
      const id = `${ns}/${key}`;
      return write(deps, tracker, id, () => deps.backend.put({ id, ns, json }));
    },

    async remove(ns, key) {
      const refused = refusal(deps, tracker.current(), ns, 'remove');
      if (refused) return refused;
      const id = `${ns}/${key}`;
      return write(deps, tracker, id, () => deps.backend.delete(id));
    },

    registerSchema(ns, version) {
      versions.set(ns, version);
    },
  };
  return storage;
}

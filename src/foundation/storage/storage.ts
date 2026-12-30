// The store over a StorageBackend (ADR-0005 §1, §7; local-storage Core Rules
// 1-6). `data` is wrapped in the envelope and never inspected.
import { NAMESPACES, PERSISTENCE_KEY } from './constants';
import { askPersistence, openBackend } from './open';
import { UNDECLARED_SCHEMA, isVersion, readEnvelope, serialize, upgradeData } from './schema';
import type { Schema } from './schema';
import { createStatusTracker } from './status';
import type { StatusTracker } from './status';
import type { LoadResult, Namespace, PutResult, Storage, StorageDeps, StoredEnvelope } from './types';

/** What one store keeps between calls. */
interface StoreState {
  readonly deps: StorageDeps;
  readonly tracker: StatusTracker;
  readonly schemas: Map<Namespace, Schema>;
  /** Namespaces found to hold a newer version; they stay so until reload. */
  readonly readOnly: Set<Namespace>;
  /** For each id `put` or `remove` has sent, the number of its last such write. */
  readonly lastWrite: Map<string, number>;
  /** How many writes `put` and `remove` have sent. */
  writes: number;
}

/** Logs and reports whether `ns` is outside the fixed list. */
function isUnknown(deps: StorageDeps, ns: Namespace, operation: string): boolean {
  if (NAMESPACES.includes(ns)) return false;
  deps.log(`storage: ${operation} refused, unknown namespace "${ns}"`, undefined);
  return true;
}

/** Why a write must not reach the backend, or `undefined` when it may. */
function refusal({ deps, tracker, readOnly }: StoreState, ns: Namespace, operation: string): PutResult | undefined {
  if (isUnknown(deps, ns, operation)) return { ok: false, reason: 'unknown-namespace' };
  const status = tracker.current();
  if (status === 'opening' || status === 'unavailable') {
    deps.log(`storage: ${operation} refused, the store is ${status}`, undefined);
    return { ok: false, reason: status === 'opening' ? 'not-ready' : 'io' };
  }
  if (!readOnly.has(ns)) return undefined;
  deps.log(`storage: ${operation} refused, namespace "${ns}" is read-only`, undefined);
  return { ok: false, reason: 'read-only' };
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

/** The schema of `ns`, declared or not. */
function schemaOf({ schemas }: StoreState, ns: Namespace): Schema {
  return schemas.get(ns) ?? UNDECLARED_SCHEMA;
}

/** A record that could be read, before any upgrade. */
interface ReadableRecord {
  readonly id: string;
  readonly key: string;
  readonly envelope: StoredEnvelope;
}

/** Every record of `ns`, sorted into readable ones and the keys of corrupt ones. */
async function readRecords(
  deps: StorageDeps,
  ns: Namespace,
): Promise<{ readable: ReadableRecord[]; corruptKeys: string[] }> {
  const readable: ReadableRecord[] = [];
  const corruptKeys: string[] = [];
  for (const { id, json } of await deps.backend.getAllByNs(ns)) {
    const key = id.slice(ns.length + 1);
    const envelope = readEnvelope(json);
    if (envelope) readable.push({ id, key, envelope });
    else corruptKeys.push(key);
  }
  return { readable, corruptKeys };
}

/** The text of a record brought to `schema`, or `undefined` (logged) when a step fails. */
function upgradeRecord(deps: StorageDeps, schema: Schema, { id, envelope }: ReadableRecord): string | undefined {
  try {
    return serialize(schema.version, deps.now(), upgradeData(schema, envelope.v, envelope.data));
  } catch (err) {
    deps.log(`storage: upgrade of "${id}" failed`, err);
    return undefined;
  }
}

/**
 * `Storage.loadAll`: the readable records of `ns` by key, upgraded to its
 * schema version and written back; none while `unavailable` or when any record
 * is newer than the schema.
 */
async function loadRecords(state: StoreState, ns: Namespace): Promise<LoadResult> {
  const { deps, tracker } = state;
  if (isUnknown(deps, ns, 'loadAll')) throw new Error('unknown-namespace');
  const records = new Map<string, StoredEnvelope>();
  if (tracker.current() === 'unavailable') return { records, corruptKeys: [], state: 'ok' };

  const schema = schemaOf(state, ns);
  const writesBeforeRead = state.writes;
  const { readable, corruptKeys } = await readRecords(deps, ns);

  // Before any upgrade: one newer record means nothing in `ns` may be written.
  if (readable.some(({ envelope }) => envelope.v > schema.version)) {
    state.readOnly.add(ns);
    return { records, corruptKeys, state: 'newer-version' };
  }

  const writeBacks: Promise<PutResult>[] = [];
  for (const record of readable) {
    const { id, key, envelope } = record;
    if (envelope.v === schema.version) {
      records.set(key, envelope);
      continue;
    }
    const json = upgradeRecord(deps, schema, record);
    if (json === undefined) {
      corruptKeys.push(key);
      continue;
    }
    records.set(key, JSON.parse(json) as StoredEnvelope);
    // A `put` or `remove` sent since the read is newer than what was read.
    if ((state.lastWrite.get(id) ?? 0) > writesBeforeRead) continue;
    writeBacks.push(write(deps, tracker, id, () => deps.backend.put({ id, ns, json })));
  }
  await Promise.all(writeBacks);
  return { records, corruptKeys, state: 'ok' };
}

/** The one opening of `store`: settles its status, then asks for persistence. */
async function start(state: StoreState, store: Storage): Promise<void> {
  const { deps, tracker } = state;
  const opened = await openBackend(deps);
  tracker.openEnded(opened);
  if (!opened) return;
  const id = `meta/${PERSISTENCE_KEY}`;
  const save = async (data: unknown): Promise<void> => {
    const json = serialize(schemaOf(state, 'meta').version, deps.now(), data);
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
  const tracker = createStatusTracker(deps.bus);
  const state: StoreState = {
    deps,
    tracker,
    schemas: new Map(),
    readOnly: new Set(),
    lastWrite: new Map(),
    writes: 0,
  };
  let opening: Promise<void> | undefined;

  const storage: Storage = {
    async open() {
      await (opening ??= start(state, storage));
      return tracker.current();
    },

    status: tracker.current,

    loadAll: (ns) => loadRecords(state, ns),

    async put(ns, key, data) {
      const refused = refusal(state, ns, 'put');
      if (refused) return refused;
      const json = serialize(schemaOf(state, ns).version, deps.now(), data);
      const id = `${ns}/${key}`;
      state.lastWrite.set(id, ++state.writes);
      return write(deps, tracker, id, () => deps.backend.put({ id, ns, json }));
    },

    async remove(ns, key) {
      const refused = refusal(state, ns, 'remove');
      if (refused) return refused;
      const id = `${ns}/${key}`;
      state.lastWrite.set(id, ++state.writes);
      return write(deps, tracker, id, () => deps.backend.delete(id));
    },

    registerSchema(ns, version, upgrade) {
      if (!isVersion(version)) throw new TypeError(`storage: ${version} is not a schema version`);
      state.schemas.set(ns, { version, upgrade });
    },
  };
  return storage;
}

// Types of the local store (ADR-0005 Key Interfaces; TR-local-storage-001).
import type { EventBus } from '../events';
import type { StorageStatus, StorageTuning } from '../shared-types';

export type { StorageStatus };

/** A fixed store namespace. A new one is registered in its system's GDD first. */
export type Namespace = 'mastery' | 'mistakelog' | 'meta' | 'settings';

/** Why a `put` or `remove` was refused or failed. */
export type PutFailure = 'not-ready' | 'other-tab' | 'read-only' | 'unknown-namespace' | 'quota' | 'io';

/** Outcome of `put` and `remove`. */
export type PutResult = { ok: true } | { ok: false; reason: PutFailure };

/**
 * What the store keeps around the caller's data. It is the value of each entry
 * in `LoadResult.records`.
 *
 * @example
 * const record = (await storage.loadAll('mastery')).records.get('L1');
 * record?.data; // what was passed to put; the caller owns its shape
 */
export interface StoredEnvelope {
  /** Schema version of the namespace when the record was written. */
  readonly v: number;
  /** Device clock at the write, as returned by the injected `now`. Used by no logic. */
  readonly writtenAt: number;
  /** The caller's value. The store never looks inside it. */
  readonly data: unknown;
}

/**
 * Result of `loadAll`.
 *
 * @example
 * const { records, corruptKeys, state } = await storage.loadAll('mistakelog');
 */
export interface LoadResult {
  /** Readable records by key, at the current schema version. Empty when `newer-version`. */
  records: Map<string, StoredEnvelope>;
  /** Keys of records that could not be read or upgraded. They stay in the store. */
  corruptKeys: string[];
  /** `newer-version` when the namespace was written by a later build. */
  state: 'ok' | 'newer-version';
}

/**
 * The local store used by the game systems. Records are written whole, one per
 * (namespace, key). Main thread only; not thread-safe.
 *
 * @example
 * storage.registerSchema('mastery', 1, (_from, data) => data);
 * await storage.open();
 * const saved = await storage.put('mastery', 'L1', { passed: true });
 * if (!saved.ok) keepInMemory(saved.reason);
 */
export interface Storage {
  /**
   * Opens the store and resolves with its status. Await it before calling
   * anything else but `registerSchema`. Never rejects: a store that cannot be
   * opened, or not within `open_timeout_ms`, is `unavailable` until the page
   * reloads.
   * Calling it again opens nothing and resolves with the status then.
   *
   * After the first successful open on a device it also asks the browser, in
   * the background, to keep the data, and records the answer in `meta`. If
   * that record cannot be written the status does not change.
   *
   * @example
   * const status = await storage.open();
   */
  open(): Promise<StorageStatus>;
  /**
   * The state of the store now. `degraded` while the last write of any
   * (namespace, key) failed, `ready` again once each of them has been written
   * successfully. Every change is announced as `storage-status` on the bus.
   *
   * @example
   * if (storage.status() === 'degraded') showNotSavedNotice();
   */
  status(): StorageStatus;
  /**
   * Returns every readable record of `ns`, none while `unavailable`. Rejects with
   * `Error('unknown-namespace')` for a namespace outside the fixed list.
   *
   * A record that is not an envelope (see `corruptKeys`) is never deleted here.
   * An older record is upgraded, returned and written back before this
   * resolves; no write-back is made for a key that `put` or `remove` was called
   * on after this call, and the result may still hold that key's earlier value. If any record is newer than the declared version,
   * `state` is `newer-version`, no record is returned or written, and `ns` is
   * read-only until the page reloads. Only this call finds that out, so call it
   * and await it before the first `put` or `remove` to `ns`.
   *
   * @example
   * const { records, state } = await storage.loadAll('mastery');
   * if (state === 'newer-version') showNotSavedNotice();
   */
  loadAll(ns: Namespace): Promise<LoadResult>;
  /**
   * Replaces the whole record at (`ns`, `key`). `data` must be plain JSON data:
   * `JSON.stringify` silently changes most other values (a Map becomes `{}`, a
   * Date a string) and the store does not check for that. Rejects with a
   * `TypeError`, writing nothing, when `data` has no JSON form at all
   * (`undefined`, a function, a symbol, a BigInt, a cycle).
   * Writes reach the backend in call order, so the last call wins.
   *
   * A write that does not happen resolves `{ ok: false, reason }`: `read-only`
   * when `loadAll` found `ns` newer than this build (the status does not
   * change), `not-ready` until `open()` has resolved (the backend is not called,
   * the status does not change), `io` while `unavailable` (likewise), `quota`
   * when storage is full, `io` for any other backend error. The last two keep
   * the old record and make the store `degraded`. The store never retries; keep
   * the data and write it again later.
   *
   * @example
   * await storage.put('settings', 'audio', { muted: true });
   */
  put(ns: Namespace, key: string, data: unknown): Promise<PutResult>;
  /**
   * Deletes the record at (`ns`, `key`). A key with no record is `ok`. Fails
   * the same way as `put`, and a successful `remove` counts as a successful
   * write of the key.
   *
   * @example
   * await storage.remove('mistakelog', oldestGameId);
   */
  remove(ns: Namespace, key: string): Promise<PutResult>;
  /**
   * Declares the current schema version of `ns` and its upgrade step. Call it
   * before the first `loadAll` or `put` of `ns`; an undeclared namespace has
   * version 1. Throws a `TypeError` for a version that is not a whole number
   * from 1.
   * `upgrade(from, data)` does one step, version `from` to `from + 1`, and is
   * called once per step. It must be synchronous and idempotent and must throw for a `from` it
   * has no step for, so the record counts as corrupt instead of passing through
   * unchanged. `loadAll` runs it.
   *
   * @example
   * storage.registerSchema('mastery', 2, (from, data) => {
   *   if (from !== 1) throw new Error(`no step from ${from}`);
   *   return { ...(data as Mastery), b: 0 };
   * });
   */
  registerSchema(ns: Namespace, version: number, upgrade: (from: number, data: unknown) => unknown): void;
}

/** One record as the backend holds it. */
export interface StoredRecord {
  /** Primary key, `${ns}/${key}`. */
  readonly id: string;
  readonly ns: Namespace;
  /** `JSON.stringify` of a `StoredEnvelope`. */
  readonly json: string;
}

/**
 * The browser side of the store: IndexedDB in production, an in-memory fake in
 * unit tests. Each write is one record, stored whole or not at all. Writes
 * settle in the order they were called, as IndexedDB transactions on one object
 * store do; a full store rejects with an error named `QuotaExceededError`.
 *
 * @example
 * await backend.put({ id: 'mastery/L1', ns: 'mastery', json });
 */
export interface StorageBackend {
  /**
   * Waits up to `waitMs` to make this the primary tab, for the life of the page.
   * How it reports that another tab is primary is added by story 006.
   */
  acquirePrimaryLock(waitMs: number): Promise<void>;
  /** Opens the database. Called once, before any read or write. */
  open(): Promise<void>;
  /** Asks the browser to keep the data; `false` when refused or not supported. */
  requestPersist(): Promise<boolean>;
  /** Every record whose `ns` field is `ns`. */
  getAllByNs(ns: Namespace): Promise<StoredRecord[]>;
  /** Inserts or replaces the record with this `id`. */
  put(record: StoredRecord): Promise<void>;
  /** Deletes the record with this `id`, if there is one. */
  delete(id: string): Promise<void>;
}

/** What `createStorage` needs from the app. */
export interface StorageDeps {
  readonly backend: StorageBackend;
  /** The clock behind `writtenAt`, in milliseconds since the Unix epoch. */
  readonly now: () => number;
  /** Where `storage-status` is announced. */
  readonly bus: Pick<EventBus, 'emit'>;
  /** Section `storage` of the tuning file. */
  readonly tuning: StorageTuning;
  /** Calls `fn` once after `ms` milliseconds; the returned function cancels it. */
  readonly startTimer: (fn: () => void, ms: number) => () => void;
  /** Receives refused operations, failed writes and a failed open. */
  readonly log: (msg: string, err: unknown) => void;
}

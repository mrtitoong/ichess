// In-memory StorageBackend for unit tests (ADR-0005 §7).
import type { StorageBackend, StoredRecord } from '../../../src/foundation/storage';

/** The fake, with its records open to assertions. */
export interface FakeBackend extends StorageBackend {
  /** What is "on disk", by record id. */
  readonly records: Map<string, StoredRecord>;
  /** The id of every `put` and `delete` call, failed ones included. */
  readonly writes: string[];
  /**
   * Scripts the next writes, one entry per call: an error makes that write fail
   * leaving `records` as they were, `null` lets it through.
   */
  script(...outcomes: (Error | null)[]): void;
  /** Answers `acquirePrimaryLock`. Default: granted at once. */
  onLock: () => Promise<void>;
  /** Answers `open`. Default: opens at once. */
  onOpen: () => Promise<void>;
  /** Answers `requestPersist`. Default: never, so `meta` stays out of other tests. */
  onPersist: () => Promise<boolean>;
  /** The `waitMs` of every `acquirePrimaryLock` call. */
  readonly lockWaits: number[];
  /** How many times persistent storage was asked for. */
  persistAsks: number;
}

/** Creates an empty fake; each test makes its own. */
export function createFakeBackend(): FakeBackend {
  const records = new Map<string, StoredRecord>();
  const writes: string[] = [];
  const scripted: (Error | null)[] = [];

  /** Records the call and throws if this write is scripted to fail. */
  function attempt(id: string): void {
    writes.push(id);
    const failure = scripted.shift();
    if (failure) throw failure;
  }

  const fake: FakeBackend = {
    records,
    writes,
    script(...outcomes) {
      scripted.push(...outcomes);
    },
    onLock: async () => {},
    onOpen: async () => {},
    onPersist: () => new Promise(() => {}),
    lockWaits: [],
    persistAsks: 0,
    acquirePrimaryLock(waitMs) {
      fake.lockWaits.push(waitMs);
      return fake.onLock();
    },
    open: () => fake.onOpen(),
    requestPersist() {
      fake.persistAsks++;
      return fake.onPersist();
    },
    async getAllByNs(ns) {
      return [...records.values()].filter((record) => record.ns === ns);
    },
    async put(record) {
      attempt(record.id);
      records.set(record.id, record);
    },
    async delete(id) {
      attempt(id);
      records.delete(id);
    },
  };
  return fake;
}

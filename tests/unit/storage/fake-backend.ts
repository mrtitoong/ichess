// In-memory StorageBackend for unit tests (ADR-0005 §7).
import type { StorageBackend, StoredRecord } from '../../../src/foundation/storage';

/** The fake, with its records open to assertions. */
export interface FakeBackend extends StorageBackend {
  /** What is "on disk", by record id. */
  readonly records: Map<string, StoredRecord>;
}

/** Creates an empty fake; each test makes its own. */
export function createFakeBackend(): FakeBackend {
  const records = new Map<string, StoredRecord>();
  return {
    records,
    async getAllByNs(ns) {
      return [...records.values()].filter((record) => record.ns === ns);
    },
    async put(record) {
      records.set(record.id, record);
    },
    async delete(id) {
      records.delete(id);
    },
  };
}

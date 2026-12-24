// Public API of the storage module (foundation layer; ADR-0005). The only
// module that may touch indexedDB, navigator.locks or navigator.storage.
export { createStorage } from './storage';
export type {
  LoadResult,
  Namespace,
  PutFailure,
  PutResult,
  Storage,
  StorageBackend,
  StorageDeps,
  StorageStatus,
  StoredEnvelope,
  StoredRecord,
} from './types';

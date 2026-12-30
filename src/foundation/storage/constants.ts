// Identity constants of the local store (ADR-0005 §1-3). Not tuning values:
// changing one orphans the data or the lock of an already shipped build.
import type { Namespace } from './types';

/** The fixed namespaces (local-storage Core Rule 1). None contains `/`. */
export const NAMESPACES: readonly Namespace[] = ['mastery', 'mistakelog', 'meta', 'settings'];

/** IndexedDB database name (origin-scoped). */
export const DATABASE_NAME = 'ichess';

/** IndexedDB database version; never raised in the MVP (schemas evolve through the envelope `v`). */
export const DATABASE_VERSION = 1;

/** The one object store, key path `id`. */
export const STORE_NAME = 'records';

/** Index of the object store on field `ns`. */
export const NAMESPACE_INDEX_NAME = 'by-ns';

/** Web Locks name that marks the primary tab. */
export const PRIMARY_LOCK_NAME = 'ichess-primary-tab';

/** Key in `meta` of the answer to the persistent-storage request. */
export const PERSISTENCE_KEY = 'persistence';

/** Durability hint of every write transaction. */
export const WRITE_DURABILITY = 'strict';

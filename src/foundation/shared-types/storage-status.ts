// Shared because it is the payload of the `storage-status` event (ADR-0001 §4);
// the storage module owns its meaning and re-exports it.

/** State of the store in this tab (local-storage States and Transitions). */
export type StorageStatus = 'opening' | 'ready' | 'degraded' | 'unavailable' | 'other-tab';

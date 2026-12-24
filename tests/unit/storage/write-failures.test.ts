// LS-002 Write failures and degraded status
// (local-storage AC 5, 6, 7, 9; TR-local-storage-001).
import { describe, expect, it, vi } from 'vitest';
import { createStorage } from '../../../src/foundation/storage';
import { createFakeBackend } from './fake-backend';

const WRITTEN_AT = 1_000;

const quotaError = () => new DOMException('full', 'QuotaExceededError');
const ioError = () => new Error('disk');

/** A store that has not been opened, on an empty fake backend. */
function makeOpeningStore() {
  const backend = createFakeBackend();
  const log = vi.fn();
  const storage = createStorage({ backend, log, now: () => WRITTEN_AT });
  return { storage, backend, log };
}

/** The same, opened. */
async function makeReadyStore() {
  const store = makeOpeningStore();
  await store.storage.open();
  return store;
}

describe('storage: a failed write', () => {
  it('a write that fails midway returns failed and keeps the old record', async () => {
    // Arrange
    const { storage, backend } = await makeReadyStore();
    await storage.put('mastery', 'L1', { a: 1 });
    backend.script(ioError());
    // Act
    const result = await storage.put('mastery', 'L1', { a: 2 });
    const { records } = await storage.loadAll('mastery');
    // Assert
    expect(result).toEqual({ ok: false, reason: 'io' });
    expect(records.get('L1')?.data).toEqual({ a: 1 });
  });

  it('a full store returns quota, becomes degraded and is written to exactly once', async () => {
    // Arrange
    const { storage, backend, log } = await makeReadyStore();
    const failure = quotaError();
    backend.script(failure);
    // Act
    const result = await storage.put('mastery', 'L1', { a: 1 });
    // Assert
    expect(result).toEqual({ ok: false, reason: 'quota' });
    expect(storage.status()).toBe('degraded');
    expect(backend.writes).toEqual(['mastery/L1']);
    expect(log).toHaveBeenCalledExactlyOnceWith('storage: write of "mastery/L1" failed', failure);
  });

  it('a failed remove returns the reason, keeps the record and becomes degraded', async () => {
    // Arrange
    const { storage, backend } = await makeReadyStore();
    await storage.put('mastery', 'L1', { a: 1 });
    backend.script(ioError());
    // Act
    const result = await storage.remove('mastery', 'L1');
    // Assert
    expect(result).toEqual({ ok: false, reason: 'io' });
    expect(storage.status()).toBe('degraded');
    expect([...backend.records.keys()]).toEqual(['mastery/L1']);
  });

  it('data with no JSON form is rejected without making the store degraded', async () => {
    // Arrange
    const { storage, backend } = await makeReadyStore();
    // Act
    const saving = storage.put('mastery', 'L1', undefined);
    // Assert
    await expect(saving).rejects.toThrow(TypeError);
    expect(storage.status()).toBe('ready');
    expect(backend.writes).toEqual([]);
  });
});

describe('storage: recovering from degraded', () => {
  it('writing the failed key successfully returns to ready', async () => {
    // Arrange
    const { storage, backend } = await makeReadyStore();
    backend.script(quotaError());
    await storage.put('mastery', 'K1', 1);
    // Act
    const result = await storage.put('mastery', 'K1', 1);
    // Assert
    expect(result).toEqual({ ok: true });
    expect(storage.status()).toBe('ready');
  });

  it('stays degraded while one of two failed keys is not written again', async () => {
    // Arrange
    const { storage, backend } = await makeReadyStore();
    backend.script(quotaError(), quotaError());
    await storage.put('mastery', 'K1', 1);
    await storage.put('mastery', 'K2', 2);
    // Act
    await storage.put('mastery', 'K2', 2);
    // Assert
    expect(storage.status()).toBe('degraded');
  });

  it('the same key name in another namespace does not clear the failed key', async () => {
    // Arrange
    const { storage, backend } = await makeReadyStore();
    backend.script(ioError());
    await storage.put('mastery', 'K1', 1);
    // Act
    await storage.put('mistakelog', 'K1', 1);
    // Assert
    expect(storage.status()).toBe('degraded');
  });

  it('removing the failed key successfully returns to ready', async () => {
    // Arrange
    const { storage, backend } = await makeReadyStore();
    backend.script(ioError());
    await storage.put('mastery', 'K1', 1);
    // Act
    await storage.remove('mastery', 'K1');
    // Assert
    expect(storage.status()).toBe('ready');
  });

  it.each([
    ['fails then succeeds', [ioError(), null], 'ready'],
    ['succeeds then fails', [null, ioError()], 'degraded'],
  ])('of two un-awaited puts to one key that %s, the last call decides', async (_name, outcomes, expected) => {
    // Arrange
    const { storage, backend } = await makeReadyStore();
    backend.script(...outcomes);
    // Act
    await Promise.all([storage.put('mastery', 'K1', 1), storage.put('mastery', 'K1', 2)]);
    // Assert
    expect(storage.status()).toBe(expected);
  });
});

describe('storage: before open', () => {
  it('put while opening returns not-ready, logs, skips the backend and does not degrade', async () => {
    // Arrange
    const { storage, backend, log } = makeOpeningStore();
    // Act
    const result = await storage.put('mastery', 'L1', { a: 1 });
    // Assert
    expect(result).toEqual({ ok: false, reason: 'not-ready' });
    expect(storage.status()).toBe('opening');
    expect(backend.writes).toEqual([]);
    expect(log).toHaveBeenCalledTimes(1);
  });

  it('remove while opening returns not-ready and skips the backend', async () => {
    // Arrange
    const { storage, backend } = makeOpeningStore();
    // Act
    const result = await storage.remove('mastery', 'L1');
    // Assert
    expect(result).toEqual({ ok: false, reason: 'not-ready' });
    expect(storage.status()).toBe('opening');
    expect(backend.writes).toEqual([]);
  });

  it('open moves a new store from opening to ready and resolves that status', async () => {
    // Arrange
    const { storage } = makeOpeningStore();
    expect(storage.status()).toBe('opening');
    // Act
    const status = await storage.open();
    // Assert
    expect(status).toBe('ready');
    expect(storage.status()).toBe('ready');
  });
});

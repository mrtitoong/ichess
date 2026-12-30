// LS-003 open(), timeout, persistence request and status event
// (local-storage AC 8, 19, 28; TR-local-storage-001).
import { describe, expect, it } from 'vitest';
import { createStorage } from '../../../src/foundation/storage';
import type { Namespace } from '../../../src/foundation/storage';
import { makeTuning } from '../../fixtures/tuning';
import { createFakeBackend } from './fake-backend';
import type { FakeBackend } from './fake-backend';
import { makeDeps } from './make-deps';

const { open_timeout_ms: OPEN_TIMEOUT_MS, lock_wait_ms: LOCK_WAIT_MS } = makeTuning().storage;
const PERSISTENCE_ID = 'meta/persistence';
const EMPTY = { records: new Map(), corruptKeys: [], state: 'ok' };

const never = () => new Promise<never>(() => {});

/** Lets every already-settled promise chain finish. */
const settle = () => new Promise<void>((resolve) => setImmediate(resolve));

/** A new store on `backend`, as after a page load. */
function makeStore(backend: FakeBackend = createFakeBackend()) {
  const made = makeDeps(backend);
  return { ...made, backend, storage: createStorage(made.deps) };
}

/** The data of the stored persistence record. */
function persistenceOnDisk(backend: FakeBackend): unknown {
  const record = backend.records.get(PERSISTENCE_ID);
  return record && JSON.parse(record.json).data;
}

describe('storage: a store that cannot be opened', () => {
  it.each([
    ['the database fails to open', (b: FakeBackend) => (b.onOpen = async () => { throw new Error('blocked'); })],
    ['the backend throws synchronously', (b: FakeBackend) => (b.onOpen = () => { throw new Error('blocked'); })],
    ['the lock request fails', (b: FakeBackend) => (b.onLock = async () => { throw new Error('lock'); })],
  ])('when %s, open resolves unavailable and announces it once', async (_name, breakIt) => {
    // Arrange
    const { storage, backend, announced, log, timers } = makeStore();
    breakIt(backend);
    // Act
    const status = await storage.open();
    // Assert
    expect(status).toBe('unavailable');
    expect(storage.status()).toBe('unavailable');
    expect(announced).toEqual(['unavailable']);
    expect(log).toHaveBeenCalledTimes(1);
    expect(timers.size).toBe(0);
  });

  it('while unavailable, loadAll is empty and put and remove fail without a backend write', async () => {
    // Arrange
    const { storage, backend } = makeStore();
    backend.records.set('mastery/L1', { id: 'mastery/L1', ns: 'mastery', json: '{"v":1,"writtenAt":1,"data":1}' });
    backend.onOpen = async () => { throw new Error('blocked'); };
    await storage.open();
    // Act
    const loaded = await storage.loadAll('mastery');
    const saved = [await storage.put('mastery', 'L1', 1), await storage.put('settings', 'audio', 1)];
    const removed = await storage.remove('mastery', 'L1');
    // Assert
    expect(loaded).toEqual(EMPTY);
    expect(saved).toEqual([{ ok: false, reason: 'io' }, { ok: false, reason: 'io' }]);
    expect(removed).toEqual({ ok: false, reason: 'io' });
    expect(backend.writes).toEqual([]);
    expect(storage.status()).toBe('unavailable');
  });

  it('while unavailable, an unknown namespace is still refused as one', async () => {
    // Arrange
    const { storage, backend } = makeStore();
    backend.onOpen = async () => { throw new Error('blocked'); };
    await storage.open();
    // Act
    const loading = storage.loadAll('foo' as Namespace);
    // Assert
    await expect(loading).rejects.toThrow('unknown-namespace');
  });

  it('persistence is not asked for', async () => {
    // Arrange
    const { storage, backend } = makeStore();
    backend.onOpen = async () => { throw new Error('blocked'); };
    // Act
    await storage.open();
    await settle();
    // Assert
    expect(backend.persistAsks).toBe(0);
  });
});

describe('storage: open timeout', () => {
  it.each([
    ['database', (b: FakeBackend) => (b.onOpen = never)],
    ['lock', (b: FakeBackend) => (b.onLock = never)],
  ])('a %s that never answers gives unavailable after open_timeout_ms', async (_name, hang) => {
    // Arrange
    const { storage, backend, announced, timers } = makeStore();
    hang(backend);
    const opening = storage.open();
    await settle();
    const [timer] = timers;
    expect(timer?.ms).toBe(OPEN_TIMEOUT_MS);
    expect(storage.status()).toBe('opening');
    // Act
    timer?.fn();
    const status = await opening;
    // Assert
    expect(status).toBe('unavailable');
    expect(announced).toEqual(['unavailable']);
    expect(await storage.loadAll('mastery')).toEqual(EMPTY);
  });

  it('an open that succeeds after the timeout changes nothing', async () => {
    // Arrange
    const { storage, backend, announced, timers } = makeStore();
    let answer = () => {};
    backend.onOpen = () => new Promise<void>((resolve) => (answer = resolve));
    const opening = storage.open();
    await settle();
    [...timers][0]?.fn();
    await opening;
    // Act
    answer();
    await settle();
    // Assert
    expect(storage.status()).toBe('unavailable');
    expect(announced).toEqual(['unavailable']);
    expect(backend.persistAsks).toBe(0);
  });
});

describe('storage: a successful open', () => {
  it('the database is not opened before the lock is granted', async () => {
    // Arrange
    const { storage, backend } = makeStore();
    const order: string[] = [];
    let grant = () => {};
    backend.onLock = () => new Promise<void>((resolve) => (grant = resolve));
    backend.onOpen = async () => void order.push('open');
    const opening = storage.open();
    await settle();
    // Act
    order.push('grant');
    grant();
    await opening;
    // Assert
    expect(order).toEqual(['grant', 'open']);
  });

  it('waits lock_wait_ms for the lock, cancels the timer and announces ready once', async () => {
    // Arrange
    const { storage, backend, announced, timers } = makeStore();
    // Act
    const statuses = await Promise.all([storage.open(), storage.open()]);
    // Assert
    expect(statuses).toEqual(['ready', 'ready']);
    expect(backend.lockWaits).toEqual([LOCK_WAIT_MS]);
    expect(timers.size).toBe(0);
    expect(announced).toEqual(['ready']);
  });

  it('degraded and ready are each announced once per change', async () => {
    // Arrange
    const { storage, backend, announced } = makeStore();
    await storage.open();
    backend.script(new Error('disk'), new Error('disk'));
    // Act
    await storage.put('mastery', 'K1', 1);
    await storage.put('mastery', 'K2', 1);
    await storage.put('mastery', 'K1', 1);
    await storage.put('mastery', 'K2', 1);
    await storage.put('mastery', 'K2', 2);
    // Assert
    expect(announced).toEqual(['ready', 'degraded', 'ready']);
  });
});

describe('storage: asking for persistent storage', () => {
  it.each([[false], [true]])('the first open asks once, records %s in meta and stays ready', async (answer) => {
    // Arrange
    const { storage, backend } = makeStore();
    backend.onPersist = async () => answer;
    // Act
    await storage.open();
    await settle();
    // Assert
    expect(backend.persistAsks).toBe(1);
    expect(persistenceOnDisk(backend)).toEqual({ persistAsked: true, persisted: answer });
    expect(storage.status()).toBe('ready');
  });

  it('a second launch does not ask again, unless meta is gone', async () => {
    // Arrange
    const backend = createFakeBackend();
    backend.onPersist = async () => false;
    await makeStore(backend).storage.open();
    await settle();
    // Act
    await makeStore(backend).storage.open();
    await settle();
    const asksWithMeta = backend.persistAsks;
    backend.records.delete(PERSISTENCE_ID);
    await makeStore(backend).storage.open();
    await settle();
    // Assert
    expect(asksWithMeta).toBe(1);
    expect(backend.persistAsks).toBe(2);
  });

  it('an unanswered permission prompt does not hold open', async () => {
    // Arrange
    const { storage, backend } = makeStore();
    backend.onPersist = never;
    // Act
    const status = await storage.open();
    await settle();
    // Assert
    expect(status).toBe('ready');
    expect(backend.persistAsks).toBe(1);
  });

  it('a record that cannot be written leaves the store ready and is asked again next launch', async () => {
    // Arrange
    const first = makeStore();
    first.backend.onPersist = async () => true;
    first.backend.script(new Error('disk'));
    // Act
    await first.storage.open();
    await settle();
    const status = first.storage.status();
    await makeStore(first.backend).storage.open();
    await settle();
    // Assert
    expect(status).toBe('ready');
    expect(first.announced).toEqual(['ready']);
    expect(first.log).toHaveBeenCalledTimes(1);
    expect(first.backend.persistAsks).toBe(2);
    expect(persistenceOnDisk(first.backend)).toEqual({ persistAsked: true, persisted: true });
  });

  it('a request that fails is logged, records nothing and leaves the store ready', async () => {
    // Arrange
    const { storage, backend, log } = makeStore();
    backend.onPersist = async () => { throw new Error('no'); };
    // Act
    await storage.open();
    await settle();
    // Assert
    expect(log).toHaveBeenCalledTimes(1);
    expect(backend.records.size).toBe(0);
    expect(storage.status()).toBe('ready');
  });
});

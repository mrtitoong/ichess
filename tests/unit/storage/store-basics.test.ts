// LS-001 Backend interface, namespaces and basic operations
// (local-storage AC 1-4; TR-local-storage-001).
import { describe, expect, it } from 'vitest';
import { createStorage } from '../../../src/foundation/storage';
import type { Namespace } from '../../../src/foundation/storage';
import { createFakeBackend } from './fake-backend';
import { makeDeps } from './make-deps';

const WRITTEN_AT = 1_000;
const MASTERY_VERSION = 3;
/** A namespace outside the fixed list; the cast gets it past the compiler. */
const UNKNOWN = 'foo' as Namespace;
const REFUSED = { ok: false, reason: 'unknown-namespace' };

/** A ready store on an empty fake backend, with a controllable clock. */
async function makeReadyStore() {
  const backend = createFakeBackend();
  const clock = { time: WRITTEN_AT };
  const { deps, log } = makeDeps(backend, () => clock.time);
  const storage = createStorage(deps);
  storage.registerSchema('mastery', MASTERY_VERSION, (_from, data) => data);
  await storage.open();
  return { storage, backend, log, clock };
}

describe('storage: put and loadAll', () => {
  it('a put record is loaded back under its key with data, declared version and writtenAt', async () => {
    // Arrange
    const { storage } = await makeReadyStore();
    // Act
    const saved = await storage.put('mastery', 'L1', { a: 1 });
    const loaded = await storage.loadAll('mastery');
    // Assert
    expect(saved).toEqual({ ok: true });
    expect([...loaded.records]).toEqual([['L1', { v: MASTERY_VERSION, writtenAt: WRITTEN_AT, data: { a: 1 } }]]);
    expect(loaded.corruptKeys).toEqual([]);
    expect(loaded.state).toBe('ok');
  });

  it('a put stores one record with a ns/key id and a JSON string envelope', async () => {
    // Arrange
    const { storage, backend } = await makeReadyStore();
    // Act
    await storage.put('mastery', 'L1', { a: 1 });
    // Assert
    expect([...backend.records.values()]).toEqual([
      { id: 'mastery/L1', ns: 'mastery', json: '{"v":3,"writtenAt":1000,"data":{"a":1}}' },
    ]);
  });

  it('loadAll returns only the records of the asked namespace', async () => {
    // Arrange
    const { storage } = await makeReadyStore();
    await storage.put('mastery', 'L1', { a: 1 });
    await storage.put('settings', 'audio', { muted: true });
    // Act
    const loaded = await storage.loadAll('mastery');
    // Assert
    expect([...loaded.records.keys()]).toEqual(['L1']);
  });

  it('writtenAt is the injected clock at the time of each put', async () => {
    // Arrange
    const { storage, clock } = await makeReadyStore();
    await storage.put('mastery', 'L1', {});
    clock.time = 2_000;
    // Act
    await storage.put('mastery', 'L2', {});
    const { records } = await storage.loadAll('mastery');
    // Assert
    expect(records.get('L1')?.writtenAt).toBe(WRITTEN_AT);
    expect(records.get('L2')?.writtenAt).toBe(2_000);
  });
});

describe('storage: data with no JSON form', () => {
  it.each([
    ['undefined', undefined],
    ['a function', () => 1],
    ['a symbol', Symbol('x')],
  ])('put of %s is rejected and keeps the old record', async (_name, data) => {
    // Arrange
    const { storage, backend } = await makeReadyStore();
    await storage.put('mastery', 'L1', { a: 1 });
    const before = [...backend.records];
    // Act
    const saving = storage.put('mastery', 'L1', data);
    // Assert
    await expect(saving).rejects.toThrow(TypeError);
    expect([...backend.records]).toEqual(before);
  });

  it('put of null is stored, since null is JSON', async () => {
    // Arrange
    const { storage } = await makeReadyStore();
    // Act
    const saved = await storage.put('mastery', 'L1', null);
    const { records } = await storage.loadAll('mastery');
    // Assert
    expect(saved).toEqual({ ok: true });
    expect(records.get('L1')?.data).toBeNull();
  });
});

describe('storage: unknown namespace', () => {
  it('put is refused with unknown-namespace, logs one line and writes nothing', async () => {
    // Arrange
    const { storage, backend, log } = await makeReadyStore();
    await storage.put('mastery', 'L1', { a: 1 });
    const before = [...backend.records];
    // Act
    const result = await storage.put(UNKNOWN, 'k', {});
    // Assert
    expect(result).toEqual(REFUSED);
    expect(log).toHaveBeenCalledTimes(1);
    expect([...backend.records]).toEqual(before);
  });

  it('loadAll is rejected with unknown-namespace and logs one line', async () => {
    // Arrange
    const { storage, log } = await makeReadyStore();
    // Act
    const loading = storage.loadAll(UNKNOWN);
    // Assert
    await expect(loading).rejects.toThrow('unknown-namespace');
    expect(log).toHaveBeenCalledTimes(1);
  });

  it('remove is refused with unknown-namespace and logs one line', async () => {
    // Arrange
    const { storage, log } = await makeReadyStore();
    // Act
    const result = await storage.remove(UNKNOWN, 'k');
    // Assert
    expect(result).toEqual(REFUSED);
    expect(log).toHaveBeenCalledTimes(1);
  });
});

describe('storage: overwrite and remove', () => {
  it('the last of two puts to one key wins', async () => {
    // Arrange
    const { storage } = await makeReadyStore();
    await storage.put('mastery', 'L1', { a: 1 });
    // Act (not awaited in between: call order decides)
    await Promise.all([storage.put('mastery', 'L1', { a: 2 }), storage.put('mastery', 'L1', { a: 3 })]);
    const { records } = await storage.loadAll('mastery');
    // Assert
    expect(records.size).toBe(1);
    expect(records.get('L1')?.data).toEqual({ a: 3 });
  });

  it('remove returns ok and leaves the other record', async () => {
    // Arrange
    const { storage } = await makeReadyStore();
    await storage.put('mastery', 'L1', { a: 1 });
    await storage.put('mastery', 'L2', { a: 2 });
    // Act
    const result = await storage.remove('mastery', 'L1');
    const { records } = await storage.loadAll('mastery');
    // Assert
    expect(result).toEqual({ ok: true });
    expect([...records.keys()]).toEqual(['L2']);
  });
});

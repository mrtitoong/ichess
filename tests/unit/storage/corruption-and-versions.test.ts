// LS-004 Corrupt records and schema versions
// (local-storage AC 10-13; TR-local-storage-001).
import { describe, expect, it, vi } from 'vitest';
import { createStorage } from '../../../src/foundation/storage';
import type { Namespace } from '../../../src/foundation/storage';
import { createFakeBackend } from './fake-backend';
import type { FakeBackend } from './fake-backend';
import { makeDeps } from './make-deps';

const APP_VERSION = 2;
const OLD_VERSION = 1;
const NEWER_VERSION = 3;
const SEEDED_AT = 500;
const NOW = 1_000;
const READ_ONLY = { ok: false, reason: 'read-only' };

/** Puts `json` on disk as is, past the store. */
function seedRaw(backend: FakeBackend, key: string, json: string, ns: Namespace = 'mastery'): void {
  const id = `${ns}/${key}`;
  backend.records.set(id, { id, ns, json });
}

/** Puts an envelope of version `v` on disk. */
function seed(backend: FakeBackend, key: string, v: number, ns: Namespace = 'mastery'): void {
  seedRaw(backend, key, JSON.stringify({ v, writtenAt: SEEDED_AT, data: { a: 1 } }), ns);
}

/** The 1 to 2 step of the tests: adds `b: 0`, and has no other step. */
function addB(from: number, data: unknown): unknown {
  if (from !== OLD_VERSION) throw new Error(`no step from ${from}`);
  return { ...(data as object), b: 0 };
}

/** A ready store with `mastery` declared at `version`, over `backend`. */
async function openStore(backend: FakeBackend, version = APP_VERSION, upgrade = addB) {
  const { deps, log, announced } = makeDeps(backend, () => NOW);
  const storage = createStorage(deps);
  storage.registerSchema('mastery', version, upgrade);
  await storage.open();
  return { storage, log, announced };
}

describe('storage: corrupt records', () => {
  it('AC 10: unparsable and v-less records are reported and left in the store', async () => {
    // Arrange
    const backend = createFakeBackend();
    seed(backend, 'L1', APP_VERSION);
    seedRaw(backend, 'L2', '{not json');
    seedRaw(backend, 'L3', '{"writtenAt":500,"data":{}}');
    const before = [...backend.records];
    const { storage } = await openStore(backend);
    // Act
    const loaded = await storage.loadAll('mastery');
    // Assert
    expect([...loaded.records.keys()]).toEqual(['L1']);
    expect(loaded.corruptKeys).toEqual(['L2', 'L3']);
    expect(loaded.state).toBe('ok');
    expect([...backend.records]).toEqual(before);
    expect(backend.writes).toEqual([]);
  });

  it.each([
    ['null', 'null'],
    ['a number', '7'],
    ['a string', '"text"'],
    ['an array', '[1,2]'],
    ['an object without data', '{"v":2,"writtenAt":500}'],
    ['a text v', '{"v":"2","writtenAt":500,"data":{}}'],
    ['a fractional v', '{"v":1.5,"writtenAt":500,"data":{}}'],
    ['a v below 1', '{"v":0,"writtenAt":500,"data":{}}'],
  ])('valid JSON that is %s is reported as corrupt and kept', async (_name, json) => {
    // Arrange
    const backend = createFakeBackend();
    seedRaw(backend, 'L1', json);
    const { storage } = await openStore(backend);
    // Act
    const loaded = await storage.loadAll('mastery');
    // Assert
    expect(loaded.records.size).toBe(0);
    expect(loaded.corruptKeys).toEqual(['L1']);
    expect(backend.records.get('mastery/L1')?.json).toBe(json);
    expect(backend.writes).toEqual([]);
  });

  it('a record whose upgrade step throws is reported as corrupt and kept', async () => {
    // Arrange
    const backend = createFakeBackend();
    seed(backend, 'L1', OLD_VERSION);
    const before = [...backend.records];
    const { storage, log } = await openStore(backend, APP_VERSION, () => {
      throw new Error('bad step');
    });
    // Act
    const loaded = await storage.loadAll('mastery');
    // Assert
    expect(loaded.records.size).toBe(0);
    expect(loaded.corruptKeys).toEqual(['L1']);
    expect([...backend.records]).toEqual(before);
    expect(log).toHaveBeenCalledTimes(1);
  });

  it('a record whose upgrade step returns nothing is reported as corrupt and kept', async () => {
    // Arrange
    const backend = createFakeBackend();
    seed(backend, 'L1', OLD_VERSION);
    const before = [...backend.records];
    const { storage } = await openStore(backend, APP_VERSION, () => undefined);
    // Act
    const loaded = await storage.loadAll('mastery');
    // Assert
    expect(loaded.corruptKeys).toEqual(['L1']);
    expect([...backend.records]).toEqual(before);
  });
});

describe('storage: caller mistakes that would destroy records', () => {
  it('an async upgrade step makes the record corrupt and leaves it as it was', async () => {
    // Arrange
    const backend = createFakeBackend();
    seed(backend, 'L1', OLD_VERSION);
    const before = [...backend.records];
    const { storage } = await openStore(backend, APP_VERSION, async (from, data) => addB(from, data));
    // Act
    const loaded = await storage.loadAll('mastery');
    // Assert
    expect(loaded.corruptKeys).toEqual(['L1']);
    expect([...backend.records]).toEqual(before);
  });

  it.each([Number.NaN, 1.5, 0])('registerSchema refuses version %s', (version) => {
    // Arrange
    const storage = createStorage(makeDeps(createFakeBackend(), () => NOW).deps);
    // Act, Assert
    expect(() => storage.registerSchema('mastery', version, addB)).toThrow(TypeError);
  });

  it('the persistence record is saved at the declared version of meta', async () => {
    // Arrange
    const backend = createFakeBackend();
    backend.onPersist = async () => true;
    const storage = createStorage(makeDeps(backend, () => NOW).deps);
    storage.registerSchema('meta', APP_VERSION, addB);
    // Act
    await storage.open();
    await vi.waitFor(() => expect(backend.records.has('meta/persistence')).toBe(true));
    // Assert
    expect(JSON.parse(backend.records.get('meta/persistence')?.json ?? '')).toMatchObject({ v: APP_VERSION });
  });
});

describe('storage: upgrade on read', () => {
  it('AC 11: a v1 record is returned upgraded and written back once at v2', async () => {
    // Arrange
    const backend = createFakeBackend();
    seed(backend, 'L1', OLD_VERSION);
    const { storage } = await openStore(backend);
    // Act
    const loaded = await storage.loadAll('mastery');
    // Assert
    expect(loaded.records.get('L1')).toEqual({ v: APP_VERSION, writtenAt: NOW, data: { a: 1, b: 0 } });
    expect(backend.writes).toEqual(['mastery/L1']);
    expect(backend.records.get('mastery/L1')?.json).toBe('{"v":2,"writtenAt":1000,"data":{"a":1,"b":0}}');
  });

  it('an upgraded record is not upgraded or written again on the next load', async () => {
    // Arrange
    const backend = createFakeBackend();
    seed(backend, 'L1', OLD_VERSION);
    const upgrade = vi.fn(addB);
    const { storage } = await openStore(backend, APP_VERSION, upgrade);
    await storage.loadAll('mastery');
    // Act
    await storage.loadAll('mastery');
    // Assert
    expect(upgrade).toHaveBeenCalledTimes(1);
    expect(backend.writes).toEqual(['mastery/L1']);
  });

  it('a record two versions behind gets each step in order', async () => {
    // Arrange
    const backend = createFakeBackend();
    seed(backend, 'L1', OLD_VERSION);
    const upgrade = vi.fn((from: number, data: unknown): unknown => ({ ...(data as object), [`from${from}`]: true }));
    const { storage } = await openStore(backend, NEWER_VERSION, upgrade);
    // Act
    const { records } = await storage.loadAll('mastery');
    // Assert
    expect(upgrade.mock.calls.map(([from]) => from)).toEqual([1, 2]);
    expect(records.get('L1')?.data).toEqual({ a: 1, from1: true, from2: true });
  });

  it('a put made while loadAll is reading is not overwritten by the write-back', async () => {
    // Arrange
    const backend = createFakeBackend();
    seed(backend, 'L1', OLD_VERSION);
    const { storage } = await openStore(backend);
    // Act (not awaited in between)
    const loading = storage.loadAll('mastery');
    const saving = storage.put('mastery', 'L1', { a: 9 });
    await Promise.all([loading, saving]);
    // Assert
    expect(backend.records.get('mastery/L1')?.json).toBe('{"v":2,"writtenAt":1000,"data":{"a":9}}');
    expect(backend.writes).toEqual(['mastery/L1']);
  });

  it('a remove made while loadAll is reading is not undone by the write-back', async () => {
    // Arrange
    const backend = createFakeBackend();
    seed(backend, 'L1', OLD_VERSION);
    const { storage } = await openStore(backend);
    // Act (not awaited in between)
    const loading = storage.loadAll('mastery');
    const removing = storage.remove('mastery', 'L1');
    await Promise.all([loading, removing]);
    // Assert
    expect(backend.records.has('mastery/L1')).toBe(false);
  });

  it('a put made before loadAll does not stop a later write-back of the key', async () => {
    // Arrange
    const backend = createFakeBackend();
    const { storage } = await openStore(backend);
    await storage.put('mastery', 'L1', {});
    seed(backend, 'L1', OLD_VERSION); // as if the old record were still there
    // Act
    await storage.loadAll('mastery');
    // Assert
    expect(backend.writes).toEqual(['mastery/L1', 'mastery/L1']);
  });
});

describe('storage: newer version', () => {
  it('AC 12: a newer record gives newer-version, refuses writes and leaves other namespaces writable', async () => {
    // Arrange
    const backend = createFakeBackend();
    seed(backend, 'L1', NEWER_VERSION);
    const before = backend.records.get('mastery/L1');
    const { storage, announced } = await openStore(backend);
    // Act
    const loaded = await storage.loadAll('mastery');
    const put = await storage.put('mastery', 'L1', { a: 2 });
    const putNewKey = await storage.put('mastery', 'L2', { a: 2 });
    const removed = await storage.remove('mastery', 'L1');
    const elsewhere = await storage.put('mistakelog', 'G1', {});
    // Assert
    expect(loaded.state).toBe('newer-version');
    expect(loaded.records.size).toBe(0);
    expect([put, putNewKey, removed]).toEqual([READ_ONLY, READ_ONLY, READ_ONLY]);
    expect(backend.records.get('mastery/L1')).toEqual(before);
    expect(elsewhere).toEqual({ ok: true });
    expect(backend.writes).toEqual(['mistakelog/G1']);
    expect(storage.status()).toBe('ready');
    expect(announced).toEqual(['ready']);
  });

  it('AC 13: mixed v1 and v3 records make the whole namespace read-only with no records', async () => {
    // Arrange
    const backend = createFakeBackend();
    seed(backend, 'L1', OLD_VERSION);
    seed(backend, 'L2', NEWER_VERSION);
    const before = [...backend.records];
    const upgrade = vi.fn(addB);
    const { storage } = await openStore(backend, APP_VERSION, upgrade);
    // Act
    const loaded = await storage.loadAll('mastery');
    const put = await storage.put('mastery', 'L1', {});
    // Assert
    expect(loaded.state).toBe('newer-version');
    expect(loaded.records.size).toBe(0);
    expect(put).toEqual(READ_ONLY);
    expect(upgrade).not.toHaveBeenCalled();
    expect(backend.writes).toEqual([]);
    expect([...backend.records]).toEqual(before);
  });

  it('corrupt keys are still reported for a newer namespace', async () => {
    // Arrange
    const backend = createFakeBackend();
    seed(backend, 'L1', NEWER_VERSION);
    seedRaw(backend, 'L2', '{not json');
    const { storage } = await openStore(backend);
    // Act
    const loaded = await storage.loadAll('mastery');
    // Assert
    expect(loaded.corruptKeys).toEqual(['L2']);
  });

  it('an undeclared namespace is at version 1, so a v2 record makes it read-only', async () => {
    // Arrange
    const backend = createFakeBackend();
    seed(backend, 'audio', APP_VERSION, 'settings');
    const { storage } = await openStore(backend);
    // Act
    const loaded = await storage.loadAll('settings');
    // Assert
    expect(loaded.state).toBe('newer-version');
  });

  it('a newer meta record is not written over by the persistence request', async () => {
    // Arrange
    const backend = createFakeBackend();
    seed(backend, 'persistence', APP_VERSION, 'meta');
    backend.onPersist = async () => true;
    const before = backend.records.get('meta/persistence');
    // Act
    const { storage } = await openStore(backend);
    await storage.loadAll('meta');
    // Assert
    expect(backend.persistAsks).toBe(0);
    expect(backend.records.get('meta/persistence')).toEqual(before);
  });
});

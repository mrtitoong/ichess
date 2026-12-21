// LS-008 IdSource (story-008, ADR-0005 §6). Checks both paths of
// createIdSource (randomUUID present / getRandomValues fallback), a fixed byte
// sequence giving an exact id, uniqueness over 10 000 calls with real crypto,
// and that the production instance is built only in src/app/main.ts.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createIdSource } from '../../../src/app/id-source';

const PROJECT_ROOT = join(import.meta.dirname, '..', '..', '..');
const V4_SHAPE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const UNIQUENESS_RUN = 10_000;

/** A getRandomValues stand-in that fills with a fixed byte sequence. */
function fixedBytes(sequence: readonly number[]): (a: Uint8Array<ArrayBuffer>) => Uint8Array<ArrayBuffer> {
  return (a) => {
    a.set(sequence.slice(0, a.length));
    return a;
  };
}

/** Node's global crypto, bound the way main.ts binds the browser's. */
const realCrypto = globalThis.crypto;
const realRandomUUID = (): string => realCrypto.randomUUID();
const realGetRandomValues = (a: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer> => realCrypto.getRandomValues(a);

describe('createIdSource', () => {
  it('randomUUID present returns its value', () => {
    // Arrange
    const ids = createIdSource({
      randomUUID: () => 'fixed-uuid-from-platform',
      getRandomValues: () => {
        throw new Error('fallback must not run when randomUUID exists');
      },
    });
    // Act
    const id = ids.newId();
    // Assert
    expect(id).toBe('fixed-uuid-from-platform');
  });

  it('randomUUID absent returns a v4-shaped id from getRandomValues', () => {
    // Arrange: all-ones bytes, so version and variant must be forced in.
    const ids = createIdSource({ getRandomValues: fixedBytes(new Array(16).fill(0xff)) });
    // Act
    const id = ids.newId();
    // Assert
    expect(id).toMatch(V4_SHAPE);
    expect(id).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff');
  });

  it('fixed byte sequence 0x00..0x0f gives the exact deterministic id', () => {
    // Arrange: bytes 0..15 (boundary case: the exact value is the point).
    const ids = createIdSource({ getRandomValues: fixedBytes([...Array(16).keys()]) });
    // Act
    const id = ids.newId();
    // Assert: byte 6 0x06 -> 0x46 (version), byte 8 0x08 -> 0x88 (variant).
    expect(id).toBe('00010203-0405-4607-8809-0a0b0c0d0e0f');
  });

  it('all-zero bytes still get version 4 and variant 8', () => {
    // Arrange
    const ids = createIdSource({ getRandomValues: fixedBytes(new Array(16).fill(0)) });
    // Act
    const id = ids.newId();
    // Assert
    expect(id).toBe('00000000-0000-4000-8000-000000000000');
  });

  it('10 000 calls with real crypto randomUUID return no duplicates', () => {
    // Arrange
    const ids = createIdSource({ randomUUID: realRandomUUID, getRandomValues: realGetRandomValues });
    // Act
    const seen = new Set<string>();
    for (let i = 0; i < UNIQUENESS_RUN; i++) seen.add(ids.newId());
    // Assert
    expect(seen.size).toBe(UNIQUENESS_RUN);
  });

  it('10 000 calls with real crypto getRandomValues fallback return no duplicates, all v4-shaped', () => {
    // Arrange
    const ids = createIdSource({ getRandomValues: realGetRandomValues });
    // Act
    const seen = new Set<string>();
    for (let i = 0; i < UNIQUENESS_RUN; i++) seen.add(ids.newId());
    // Assert
    expect(seen.size).toBe(UNIQUENESS_RUN);
    expect([...seen].every((id) => V4_SHAPE.test(id))).toBe(true);
  });
});

describe('IdSource composition', () => {
  /** Files under src/ that call createIdSource( outside comments and its own definition. */
  function filesCallingCreateIdSource(): string[] {
    const srcRoot = join(PROJECT_ROOT, 'src');
    return readdirSync(srcRoot, { recursive: true, encoding: 'utf8' })
      .filter((rel) => /\.(ts|js)$/.test(rel))
      .filter((rel) => {
        const code = readFileSync(join(srcRoot, rel), 'utf8')
          .split('\n')
          .filter((line) => !/^\s*(\/\/|\/?\*)/.test(line))
          .join('\n');
        return /(?<!function\s+)createIdSource\(/.test(code);
      })
      .map((rel) => rel.replaceAll('\\', '/'));
  }

  it('createIdSource is called in src/app/main.ts and in no other src file', () => {
    // Arrange / Act
    const callers = filesCallingCreateIdSource();
    // Assert
    expect(callers).toEqual(['app/main.ts']);
  });
});

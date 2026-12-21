// IdSource factory (ADR-0005 §6, story LS-008). Lives in src/app/ so no layer
// module gains a dependency; the production instance is built only in
// src/app/main.ts and injected into modules by later stories.
//
// Ids carry no meaning or personal data and are not security tokens.

/** Makes unique ids (gameId, deviceId). One instance per app, built by `app`. */
export interface IdSource {
  /**
   * Returns a new id in UUID v4 form: 36 lowercase characters,
   * `xxxxxxxx-xxxx-4xxx-[89ab]xxx-xxxxxxxxxxxx`.
   */
  newId(): string;
}

/** The randomness an {@link IdSource} draws from; injected so tests can fix it. */
export interface IdSourceDeps {
  /**
   * `crypto.randomUUID`, bound. Pass it only when it exists: it is
   * secure-context only, so it is absent over plain `http://`.
   */
  readonly randomUUID?: () => string;
  /**
   * `crypto.getRandomValues`, bound. Fills the array in place and returns it.
   * Used only when `randomUUID` is absent.
   */
  readonly getRandomValues: (array: Uint8Array<ArrayBuffer>) => Uint8Array<ArrayBuffer>;
}

/**
 * Builds an IdSource. Uses `deps.randomUUID` when given; otherwise builds a
 * v4-shaped id from 16 bytes of `deps.getRandomValues` (version nibble 4,
 * variant bits 10).
 *
 * @example
 * // In src/app/main.ts only:
 * const idSource = createIdSource({
 *   randomUUID: typeof crypto.randomUUID === 'function' ? crypto.randomUUID.bind(crypto) : undefined,
 *   getRandomValues: crypto.getRandomValues.bind(crypto),
 * });
 * idSource.newId(); // e.g. '3b241101-e2bb-4255-8caf-4136c566a962'
 */
export function createIdSource(deps: IdSourceDeps): IdSource {
  const { randomUUID, getRandomValues } = deps;
  if (randomUUID !== undefined) {
    return { newId: () => randomUUID() };
  }
  return { newId: () => uuidV4FromBytes(getRandomValues(new Uint8Array(16))) };
}

/** Formats 16 random bytes as a UUID v4 string, setting version and variant bits. */
function uuidV4FromBytes(bytes: Uint8Array<ArrayBuffer>): string {
  bytes[6] = (bytes[6]! & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8]! & 0x3f) | 0x80; // variant 10xx
  let hex = '';
  for (const b of bytes) hex += b.toString(16).padStart(2, '0');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

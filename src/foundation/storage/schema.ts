// The envelope around each record and its schema version (local-storage Core
// Rules 2, 5 and 6; ADR-0005 §1). Nothing here looks inside `data`.
import type { StoredEnvelope } from './types';

/** The schema a namespace declared through `registerSchema`. */
export interface Schema {
  /** The version the app reads and writes. */
  readonly version: number;
  /** One upgrade step, version `from` to `from + 1`. */
  readonly upgrade: (from: number, data: unknown) => unknown;
}

/**
 * The schema of a namespace that declared none. Version 1 is the lowest a
 * readable record can have, so `upgrade` is never called.
 */
export const UNDECLARED_SCHEMA: Schema = { version: 1, upgrade: (_from, data) => data };

/** Whether `v` can be a schema version: a whole number of at least 1. */
export function isVersion(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 1;
}

/**
 * The stored text of a record. Throws a `TypeError` when `data` has no JSON form
 * (`undefined`, a function, a symbol, a BigInt, a cycle): that is a bug in the
 * caller, and writing it would replace a good record with a corrupt one.
 *
 * @example
 * const json = serialize(2, deps.now(), { b: 0 });
 */
export function serialize(v: number, writtenAt: number, data: unknown): string {
  if (JSON.stringify(data) === undefined) throw new TypeError('storage: data has no JSON form');
  const envelope: StoredEnvelope = { v, writtenAt, data };
  return JSON.stringify(envelope);
}

/**
 * The envelope in `json`, or `undefined` when the record is corrupt: not JSON,
 * not an object, without `data`, or with a `v` that is not a whole number of at
 * least 1.
 *
 * @example
 * const envelope = readEnvelope(record.json);
 * if (!envelope) corruptKeys.push(key);
 */
export function readEnvelope(json: string): StoredEnvelope | undefined {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return undefined;
  }
  if (typeof value !== 'object' || value === null || !('v' in value) || !('data' in value)) return undefined;
  return isVersion(value.v) ? (value as StoredEnvelope) : undefined;
}

/**
 * `data` of version `from` brought to `schema.version`, one `upgrade` call per
 * step. Throws what a step throws, and a `TypeError` when a step is async: its
 * promise would be stored as `{}` over the good record.
 *
 * @example
 * const data = upgradeData(schema, envelope.v, envelope.data);
 */
export function upgradeData(schema: Schema, from: number, data: unknown): unknown {
  let result = data;
  for (let v = from; v < schema.version; v++) {
    result = schema.upgrade(v, result);
    if (result instanceof Promise) throw new TypeError('storage: an upgrade step must not be async');
  }
  return result;
}

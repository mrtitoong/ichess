// PROTOTYPE - NOT FOR PRODUCTION. Tiny validateTuning: two ranges and the lock-lt-open constraint.
export type Finding = { section: string; key: string; check: string; message: string };
export function validateTuning(c: any): { errors: Finding[] } {
  const errors: Finding[] = [];
  if (!Number.isInteger(c?.engine?.analysis_depth) || c.engine.analysis_depth < 1) errors.push({ section: 'engine', key: 'analysis_depth', check: 'range', message: 'int >= 1' });
  if (!(c?.storage?.lock_wait_ms < c?.storage?.open_timeout_ms)) errors.push({ section: 'storage', key: 'lock_wait_ms', check: 'lock-lt-open', message: 'lock_wait_ms must be < open_timeout_ms' });
  return { errors };
}

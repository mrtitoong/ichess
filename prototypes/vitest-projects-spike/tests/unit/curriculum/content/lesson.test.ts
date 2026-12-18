// PROTOTYPE - NOT FOR PRODUCTION. Reports what root settings the project sees; fails when SPIKE_FAIL is set.
import { test, expect } from 'vitest';
declare const __ROOT_MARK__: string;
test('content check', ({ task }) => {
  const mark = typeof __ROOT_MARK__ === 'undefined' ? '(define not inherited)' : __ROOT_MARK__;
  console.log(`[${task.file.projectName}] BASE_URL=${import.meta.env.BASE_URL} MODE=${import.meta.env.MODE} define=${mark}`);
  expect(process.env.SPIKE_FAIL).toBeUndefined();
});

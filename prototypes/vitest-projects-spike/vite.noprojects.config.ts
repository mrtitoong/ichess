// PROTOTYPE - NOT FOR PRODUCTION. Control: same root settings, no projects.
import { defineConfig } from 'vitest/config';
export default defineConfig(({ mode }) => ({ base: './', define: { __ROOT_MARK__: JSON.stringify('root-define:' + mode) }, test: { include: ['tests/unit/curriculum/content/**/*.test.ts'] } }));

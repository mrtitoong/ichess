// FI-002 Layer import guard (story-002, ADR-0001 §2, §3). Scans every
// src/**/*.{ts,js} file's import specifiers and fails on any import that
// breaks the layer rules or the data-file rule.
//
// The scan is regex-based, not an AST: TypeScript 7 ships no JavaScript
// compiler API. The checker is a pure function over { path, source } records,
// so the real tree (read from disk) and the planted cases (in memory, never
// written under src/ or tests/) go through the same code.
import { readdirSync, readFileSync } from 'node:fs';
import { join, posix, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

// ---------------------------------------------------------------------------
// Rule constants. Keep identical to ADR-0001 §2 (control manifest: Foundation
// Layer Rules). Adding an edge means amending ADR-0001 first.
// ---------------------------------------------------------------------------

/** Modules per layer, lowest layer first. The key order is the layer order. */
const LAYER_MODULES = {
  foundation: ['rules', 'engine', 'storage', 'i18n', 'events', 'shared-types'],
  core: ['board', 'curriculum'],
  feature: [
    'mistake-detection',
    'consequence-replay',
    'lesson-runner',
    'mastery',
    'ai-opponent',
    'post-game',
    'mistake-log',
  ],
  presentation: ['home', 'audio'],
} as const satisfies Record<string, readonly string[]>;

const LAYER_ORDER: readonly string[] = Object.keys(LAYER_MODULES);

/** The only same-layer imports allowed, as `from -> to` module ids. */
const ALLOWED_EDGES: readonly string[] = [
  'foundation/engine -> foundation/rules',
  'foundation/storage -> foundation/i18n',
  'feature/ai-opponent -> feature/mistake-detection',
  'feature/ai-opponent -> feature/consequence-replay',
  'feature/lesson-runner -> feature/consequence-replay',
  'feature/post-game -> feature/consequence-replay',
  'feature/post-game -> feature/mastery',
  'feature/mistake-log -> feature/mastery',
];

/** Modules every layer may import (their index.ts only). */
const IMPORTABLE_FROM_ANY_LAYER: readonly string[] = ['foundation/events', 'foundation/shared-types'];

/** Third-party packages that exactly one module may import. */
const PACKAGE_OWNERS: Readonly<Record<string, string>> = {
  'chess.js': 'foundation/rules',
  stockfish: 'foundation/engine',
};

/** The composition root folder under src/, exempt from the layer rules. */
const APP_FOLDER = 'app';

/** Folder directly under a module whose files may import data/ JSON. */
const GENERATED_FOLDER = 'generated';

/** Every specifier resolving outside src/ must resolve under this folder. */
const DATA_FOLDER = 'data/';
const DATA_EXTENSION = '.json';

/** Narrow path 1: importable only from a generated/ folder, never from app. */
const LESSONS_DATA_FOLDER = 'data/curriculum/lessons/';

/** Narrow path 2: imported by nothing under src/. */
const TOPICS_DATA_FILE = 'data/mistake-detection/topics.json';

/** Last path segments that name a module's public API file. */
const INDEX_NAMES: readonly string[] = ['index', 'index.ts', 'index.js'];

const SOURCE_FILE = /\.(ts|js)$/;
const PROJECT_ROOT = join(import.meta.dirname, '..', '..', '..');

// ---------------------------------------------------------------------------
// Checker
// ---------------------------------------------------------------------------

/** A source file to check: path relative to the project root, `/`-separated. */
interface SourceFile {
  readonly path: string;
  readonly source: string;
}

type Rule =
  | 'upward-import'
  | 'unlisted-same-layer'
  | 'deep-import'
  | 'non-literal-specifier'
  | 'forbidden-package'
  | 'unknown-location'
  | 'outside-src-not-data-json'
  | 'data-import-outside-app-or-generated'
  | 'lessons-outside-generated'
  | 'topics-imported';

/** One broken rule: which file, which specifier (as written), which rule. */
interface Violation {
  readonly file: string;
  readonly specifier: string;
  readonly rule: Rule;
}

type Location =
  | { readonly kind: 'app' }
  | { readonly kind: 'module'; readonly layer: string; readonly id: string; readonly rest: readonly string[] }
  | { readonly kind: 'unknown' }
  | { readonly kind: 'outside-src' };

/** A specifier found in a file; `value` is null when it is not a literal. */
interface FoundSpecifier {
  readonly value: string | null;
  readonly text: string;
}

// Strings are kept (they hold the specifiers); comments are blanked to spaces,
// newlines kept. Strings come first in the alternation so `'//'` stays a string.
const STRING_OR_COMMENT = /'(?:\\.|[^\\'\n])*'|"(?:\\.|[^\\"\n])*"|`(?:\\.|[^\\`])*`|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;

// import x from / import type { A } from / import * as n from / import x, { a } from
// export { a } from / export type { A } from / export * from / export * as n from
const STATIC_FROM =
  /(?<![\w$.])(?:import|export)\s+(?:type\s+)?(?:[\w$]+\s*,\s*)?(?:\*\s*(?:as\s+[\w$]+\s*)?|\{[^}]*\}\s*|[\w$]+\s+)from\s*(['"])([^'"\n]*)\1/g;
const SIDE_EFFECT_IMPORT = /(?<![\w$.])import\s*(['"])([^'"\n]*)\1/g;
const DYNAMIC_IMPORT = /(?<![\w$.])import\s*\(/g;
const GLOB_CALL = /(?<![\w$])import\.meta\.glob\s*(?:<[^>]*>)?\s*\(/g;
const URL_CALL = /(?<![\w$.])new\s+URL\s*\(\s*([^,()]*?)\s*,\s*import\.meta\.url\s*\)/g;
const LEADING_LITERAL = /^\s*(?:'([^'\n]*)'|"([^"\n]*)"|`([^`$]*)`)/;
const LEADING_ARRAY = /^\s*\[([^\]]*)\]/;
const ANY_LITERAL = /'([^'\n]*)'|"([^"\n]*)"|`([^`$]*)`/g;

/** Blanks every comment, keeping strings, line breaks and character offsets. */
function stripComments(source: string): string {
  return source.replace(STRING_OR_COMMENT, token => (token.startsWith('/') ? token.replace(/[^\n]/g, ' ') : token));
}

/** The literal a text starts with (a `${}`-free template counts), or null. */
function leadingLiteral(text: string): string | null {
  const match = LEADING_LITERAL.exec(text);
  return match ? (match[1] ?? match[2] ?? match[3]) : null;
}

/** The call text from `start` to its first `)`, for a readable violation. */
function callText(code: string, start: number): string {
  const close = code.indexOf(')', start);
  return code.slice(start, close === -1 ? undefined : close + 1).replace(/\s+/g, ' ');
}

/**
 * Extracts every import specifier from a file's code, comments removed:
 * static `import`/`import type`/`export … from`/`export * from`, side-effect
 * imports, dynamic `import(…)`, `import.meta.glob(…)` patterns and
 * `new URL('…', import.meta.url)`.
 *
 * @example
 * extractSpecifiers("import { a } from './a'; // import b from './b'")
 * // -> [{ value: './a', text: './a' }]
 */
function extractSpecifiers(source: string): FoundSpecifier[] {
  const code = stripComments(source);
  const found: FoundSpecifier[] = [];

  for (const pattern of [STATIC_FROM, SIDE_EFFECT_IMPORT]) {
    for (const match of code.matchAll(pattern)) found.push({ value: match[2], text: match[2] });
  }
  for (const match of code.matchAll(DYNAMIC_IMPORT)) {
    const value = leadingLiteral(code.slice(match.index + match[0].length));
    found.push({ value, text: value ?? callText(code, match.index) });
  }
  for (const match of code.matchAll(GLOB_CALL)) {
    const args = code.slice(match.index + match[0].length);
    const single = leadingLiteral(args);
    const list = LEADING_ARRAY.exec(args);
    if (single !== null) {
      found.push({ value: single.replace(/^!/, ''), text: single });
    } else if (list) {
      for (const item of list[1].matchAll(ANY_LITERAL)) {
        const pattern = item[1] ?? item[2] ?? item[3];
        found.push({ value: pattern.replace(/^!/, ''), text: pattern });
      }
    } else {
      found.push({ value: null, text: callText(code, match.index) });
    }
  }
  for (const match of code.matchAll(URL_CALL)) {
    const value = leadingLiteral(match[1]);
    found.push({ value, text: value ?? match[0].replace(/\s+/g, ' ') });
  }
  return found;
}

/** Where a project-relative path sits: app, a known module, or neither. */
function locate(path: string): Location {
  const segments = path.split('/').filter(segment => segment !== '');
  if (segments[0] !== 'src') return { kind: 'outside-src' };
  if (segments[1] === APP_FOLDER) return { kind: 'app' };
  const layer = segments[1];
  const modules: readonly string[] | undefined = LAYER_MODULES[layer as keyof typeof LAYER_MODULES];
  if (modules === undefined || !modules.includes(segments[2])) return { kind: 'unknown' };
  return { kind: 'module', layer, id: `${layer}/${segments[2]}`, rest: segments.slice(3) };
}

/** A package name from a bare specifier: `a/b` -> `a`, `@s/a/b` -> `@s/a`. */
function packageName(specifier: string): string {
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

/** A specifier as a project-relative path, or null for a bare package. */
function resolveSpecifier(importer: string, specifier: string): string | null {
  if (specifier.startsWith('.')) return posix.normalize(posix.join(posix.dirname(importer), specifier));
  if (specifier.startsWith('/')) return posix.normalize(specifier.slice(1));
  return null;
}

/** The rule a data-file import breaks, or null when it is allowed. */
function checkDataImport(from: Location, target: string): Rule | null {
  if (!target.startsWith(DATA_FOLDER) || !target.endsWith(DATA_EXTENSION)) return 'outside-src-not-data-json';
  if (target === TOPICS_DATA_FILE) return 'topics-imported';
  const inGenerated = from.kind === 'module' && from.rest[0] === GENERATED_FOLDER && from.rest.length > 1;
  if (target.startsWith(LESSONS_DATA_FOLDER)) return inGenerated ? null : 'lessons-outside-generated';
  return inGenerated || from.kind === 'app' ? null : 'data-import-outside-app-or-generated';
}

/** The rule an import inside src/ breaks, or null when it is allowed. */
function checkSourceImport(from: Location, to: Location): Rule | null {
  if (to.kind === 'unknown' || to.kind === 'outside-src') return 'unknown-location';
  if (from.kind !== 'module') {
    // The composition root: may import its own files and any module's index.ts.
    return to.kind === 'module' && !isIndex(to.rest) ? 'deep-import' : null;
  }
  if (to.kind === 'app') return 'upward-import';
  if (to.id === from.id) return null;
  if (!IMPORTABLE_FROM_ANY_LAYER.includes(to.id)) {
    const fromRank = LAYER_ORDER.indexOf(from.layer);
    const toRank = LAYER_ORDER.indexOf(to.layer);
    if (toRank > fromRank) return 'upward-import';
    if (toRank === fromRank && !ALLOWED_EDGES.includes(`${from.id} -> ${to.id}`)) return 'unlisted-same-layer';
  }
  return isIndex(to.rest) ? null : 'deep-import';
}

/** True when the path past `<layer>/<module>` names the module's index.ts. */
function isIndex(rest: readonly string[]): boolean {
  return rest.length === 0 || (rest.length === 1 && INDEX_NAMES.includes(rest[0]));
}

/**
 * Checks files against the ADR-0001 layer and data-file rules. Pure: reads
 * nothing from disk. Returns one violation per offending specifier, in file
 * and extraction order; an empty array means every import is allowed.
 *
 * @example
 * checkImports([{ path: 'src/core/board/index.ts', source: "import '../../feature/mastery';" }])
 * // -> [{ file: 'src/core/board/index.ts', specifier: '../../feature/mastery', rule: 'upward-import' }]
 */
function checkImports(files: readonly SourceFile[]): Violation[] {
  const violations: Violation[] = [];
  for (const file of files) {
    const from = locate(file.path);
    if (from.kind === 'unknown' || from.kind === 'outside-src') {
      violations.push({ file: file.path, specifier: '', rule: 'unknown-location' });
      continue;
    }
    for (const found of extractSpecifiers(file.source)) {
      const rule = checkSpecifier(file.path, from, found);
      if (rule !== null) violations.push({ file: file.path, specifier: found.text, rule });
    }
  }
  return violations;
}

/** The rule one specifier breaks, or null when it is allowed. */
function checkSpecifier(importer: string, from: Location, found: FoundSpecifier): Rule | null {
  if (found.value === null) return 'non-literal-specifier';
  const specifier = found.value.split('?')[0];
  const target = resolveSpecifier(importer, specifier);
  if (target === null) {
    const owner = PACKAGE_OWNERS[packageName(specifier)];
    const fromId = from.kind === 'module' ? from.id : APP_FOLDER;
    return owner === undefined || owner === fromId ? null : 'forbidden-package';
  }
  const to = locate(target);
  return to.kind === 'outside-src' ? checkDataImport(from, target) : checkSourceImport(from, to);
}

/** Reads every src/**\/*.{ts,js} file under a root, sorted by path. */
function readSourceTree(root: string): SourceFile[] {
  return readdirSync(join(root, 'src'), { recursive: true, encoding: 'utf8' })
    .filter(name => SOURCE_FILE.test(name))
    .map(name => `src/${name.split(sep).join('/')}`)
    .sort()
    .map(path => ({ path, source: readFileSync(join(root, path), 'utf8') }));
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

/** One in-memory file, checked alone. */
function checkOne(path: string, source: string): Violation[] {
  return checkImports([{ path, source }]);
}

describe('layer import guard on the real source tree', () => {
  it('the skeleton in src/ passes with no violations', () => {
    // Arrange
    const files = readSourceTree(PROJECT_ROOT);

    // Act
    const violations = checkImports(files);

    // Assert
    expect(files.map(file => file.path)).toContain('src/app/main.ts');
    for (const [layer, modules] of Object.entries(LAYER_MODULES)) {
      for (const module of modules) expect(files.map(file => file.path)).toContain(`src/${layer}/${module}/index.ts`);
    }
    expect(violations).toEqual([]);
  });
});

describe('planted cases that must fail', () => {
  it('a core module importing a feature module fails as an upward import', () => {
    const file = 'src/core/board/index.ts';
    expect(checkOne(file, "import { score } from '../../feature/mastery';")).toEqual([
      { file, specifier: '../../feature/mastery', rule: 'upward-import' },
    ]);
  });

  it('a same-layer import not on the edge list fails', () => {
    // mastery -> post-game is the reverse of an allowed edge.
    const file = 'src/feature/mastery/index.ts';
    expect(checkOne(file, "import { review } from '../post-game/index.ts';")).toEqual([
      { file, specifier: '../post-game/index.ts', rule: 'unlisted-same-layer' },
    ]);
  });

  it('an import past another module index fails as a deep import', () => {
    // post-game -> mastery is an allowed edge; only the path is wrong.
    const file = 'src/feature/post-game/index.ts';
    expect(checkOne(file, "import { score } from '../mastery/score.ts';")).toEqual([
      { file, specifier: '../mastery/score.ts', rule: 'deep-import' },
    ]);
  });

  it('an upward import type fails like a value import', () => {
    const file = 'src/foundation/rules/index.ts';
    expect(checkOne(file, "import type { Board } from '../../core/board';")).toEqual([
      { file, specifier: '../../core/board', rule: 'upward-import' },
    ]);
  });

  it('a dynamic import of a non-literal specifier fails', () => {
    const file = 'src/feature/lesson-runner/index.ts';
    const source = 'export async function load(lessonPath: string) {\n  return import(lessonPath);\n}';
    expect(checkOne(file, source)).toEqual([{ file, specifier: 'import(lessonPath)', rule: 'non-literal-specifier' }]);
  });

  it('a feature module importing data/tuning/tuning.json fails', () => {
    const file = 'src/feature/ai-opponent/index.ts';
    expect(checkOne(file, "import tuning from '../../../data/tuning/tuning.json';")).toEqual([
      { file, specifier: '../../../data/tuning/tuning.json', rule: 'data-import-outside-app-or-generated' },
    ]);
  });

  it('app importing a data/curriculum/lessons file fails', () => {
    const file = 'src/app/main.ts';
    expect(checkOne(file, "import lesson from '../../data/curriculum/lessons/x.json';")).toEqual([
      { file, specifier: '../../data/curriculum/lessons/x.json', rule: 'lessons-outside-generated' },
    ]);
  });

  it.each([
    ['src/app/main.ts', '../../data/mistake-detection/topics.json'],
    ['src/feature/mistake-detection/generated/topics.ts', '../../../../data/mistake-detection/topics.json'],
  ])('%s importing data/mistake-detection/topics.json fails', (file, specifier) => {
    expect(checkOne(file, `import topics from '${specifier}';`)).toEqual([
      { file, specifier, rule: 'topics-imported' },
    ]);
  });

  it('an import of ../../package.json fails as outside src/ but not data JSON', () => {
    const file = 'src/app/main.ts';
    expect(checkOne(file, "import pkg from '../../package.json';")).toEqual([
      { file, specifier: '../../package.json', rule: 'outside-src-not-data-json' },
    ]);
  });

  it('app importing past a module index fails as a deep import', () => {
    const file = 'src/app/main.ts';
    expect(checkOne(file, "import { parse } from '../foundation/rules/fen.ts';")).toEqual([
      { file, specifier: '../foundation/rules/fen.ts', rule: 'deep-import' },
    ]);
  });

  it('chess.js imported outside foundation/rules fails, inside it passes', () => {
    // Arrange
    const outside = 'src/core/board/index.ts';
    const source = "import { Chess } from 'chess.js';";

    // Act / Assert
    expect(checkOne(outside, source)).toEqual([{ file: outside, specifier: 'chess.js', rule: 'forbidden-package' }]);
    expect(checkOne('src/foundation/rules/index.ts', source)).toEqual([]);
  });

  it('stockfish loaded outside foundation/engine fails, inside it passes', () => {
    const outside = 'src/app/main.ts';
    const source = "const engine = await import('stockfish/bin/x.js');";
    expect(checkOne(outside, source)).toEqual([
      { file: outside, specifier: 'stockfish/bin/x.js', rule: 'forbidden-package' },
    ]);
    expect(checkOne('src/foundation/engine/index.ts', source)).toEqual([]);
  });

  it('export * from an upper layer fails', () => {
    const file = 'src/core/curriculum/index.ts';
    expect(checkOne(file, "export * from '../../feature/mastery';")).toEqual([
      { file, specifier: '../../feature/mastery', rule: 'upward-import' },
    ]);
  });

  it('an import.meta.glob pattern into an upper layer fails', () => {
    const file = 'src/feature/mastery/index.ts';
    expect(checkOne(file, "const pages = import.meta.glob('../../presentation/home/*.ts');")).toEqual([
      { file, specifier: '../../presentation/home/*.ts', rule: 'upward-import' },
    ]);
  });

  it('a new URL to data/ from a feature module fails', () => {
    const file = 'src/feature/mastery/index.ts';
    expect(checkOne(file, "const url = new URL('../../../data/tuning/tuning.json', import.meta.url);")).toEqual([
      { file, specifier: '../../../data/tuning/tuning.json', rule: 'data-import-outside-app-or-generated' },
    ]);
  });

  it('a source file outside app/ and every known module fails', () => {
    expect(checkOne('src/feature/unknown/index.ts', 'export {};')).toEqual([
      { file: 'src/feature/unknown/index.ts', specifier: '', rule: 'unknown-location' },
    ]);
  });
});

describe('planted cases that must pass', () => {
  it('a generated/ file importing a data/curriculum/lessons file passes', () => {
    const file = 'src/core/curriculum/generated/lessons.ts';
    expect(checkOne(file, "import lesson from '../../../../data/curriculum/lessons/x.json';")).toEqual([]);
  });

  it('imports written inside comments are ignored', () => {
    // Arrange
    const source = [
      "// import { score } from '../../feature/mastery';",
      "/* import type { Home } from '../../presentation/home';",
      "   const m = await import(somePath); */",
      "const url = '//not-a-comment'; // export * from '../../feature/post-game';",
      'export {};',
    ].join('\n');

    // Act
    const violations = checkOne('src/core/board/index.ts', source);

    // Assert
    expect(violations).toEqual([]);
  });

  it.each(ALLOWED_EDGES)('the allowed edge %s passes', edge => {
    const [from, to] = edge.split(' -> ');
    const toModule = to.split('/')[1];
    expect(checkOne(`src/${from}/index.ts`, `import { x } from '../${toModule}';`)).toEqual([]);
  });

  it('events and shared-types are importable from the same layer and from above', () => {
    const source = "import type { EventMap } from '../events';\nimport { ID } from '../shared-types/index.ts';";
    const fromAbove = "import { bus } from '../../foundation/events';\nimport type { T } from '../../foundation/shared-types';";
    expect(checkOne('src/foundation/rules/index.ts', source)).toEqual([]);
    expect(checkOne('src/presentation/home/index.ts', fromAbove)).toEqual([]);
  });

  it('a query suffix is removed before the import is resolved', () => {
    expect(checkOne('src/app/main.ts', "import text from '../core/board/index.ts?raw';")).toEqual([]);
  });
});

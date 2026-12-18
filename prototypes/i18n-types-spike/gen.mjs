// PROTOTYPE - NOT FOR PRODUCTION. Writes src/keys.generated.ts the way ADR-0007 §4 describes, with N keys.
import { writeFileSync } from 'node:fs';
const N = Number(process.argv[2] ?? 500);
const reasons = ['checkmate','resign','timeout','stalemate','insufficient-material','threefold','fifty-move','fivefold','seventy-five-move','agreement','timeout-vs-insufficient'];
const lines = ["// PROTOTYPE - NOT FOR PRODUCTION. Generated.", 'export interface I18nParams {'];
for (let i = 0; i < N; i++) {
  const p = ['home','runner','replay','game','analysis','mistakelog','storage','audio'][i % 8];
  lines.push(i % 5 === 0 ? `  '${p}.k${i}': { k: string | number; n: string | number };` : `  '${p}.k${i}': never;`);
}
lines.push(`  'replay.progress': { k: string | number; n: string | number };`, `  'game.start': never;`);
for (const r of reasons) lines.push(`  'result.reason.${r}': never;`);
lines.push('}', 'export type I18nKey = keyof I18nParams;');
writeFileSync(new URL('./src/keys.generated.ts', import.meta.url), lines.join('\n') + '\n');
console.log('keys', N + 2 + reasons.length);

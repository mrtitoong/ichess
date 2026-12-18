// PROTOTYPE - NOT FOR PRODUCTION. The t() signature from ADR-0007 Key Interfaces.
import type { I18nKey, I18nParams } from './keys.generated';
export interface I18n { t<K extends I18nKey>(key: K, ...params: I18nParams[K] extends never ? [] : [I18nParams[K]]): string; }
export type ResultReason = 'checkmate' | 'resign' | 'timeout' | 'stalemate' | 'insufficient-material'
  | 'threefold' | 'fifty-move' | 'fivefold' | 'seventy-five-move' | 'agreement' | 'timeout-vs-insufficient';
export declare const i18n: I18n;

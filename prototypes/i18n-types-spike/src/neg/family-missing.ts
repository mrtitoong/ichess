// PROTOTYPE - NOT FOR PRODUCTION. Negative control: AC 14 family member without a key
import { i18n, type ResultReason } from '../i18n';
type R2 = ResultReason | 'flag-fall'; export const x = (r: R2) => i18n.t(`result.reason.${r}`);

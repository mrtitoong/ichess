// PROTOTYPE - NOT FOR PRODUCTION. Negative control: family built from an unconstrained string
import { i18n, type ResultReason } from '../i18n';
export const x = (r: string) => i18n.t(`result.reason.${r}`);

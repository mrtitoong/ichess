// PROTOTYPE - NOT FOR PRODUCTION. Valid calls: must type-check.
import { i18n, type ResultReason } from './i18n';
export const a = i18n.t('game.start');
export const b = i18n.t('replay.progress', { k: 2, n: 10 });
export const c = (r: ResultReason) => i18n.t(`result.reason.${r}`);
export const d = i18n.t('home.k8') + i18n.t('home.k0', { k: 1, n: 'x' });

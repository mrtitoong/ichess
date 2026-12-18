// PROTOTYPE - NOT FOR PRODUCTION. ADR-0007: onMissing gets the dev marker only under import.meta.env.DEV.
const onMissing = import.meta.env.DEV ? (key) => '\u27e6' + key + '\u27e7' : () => '';
document.body.textContent = 'missing=[' + onMissing('game.stat') + '] plural=' + new Intl.PluralRules('vi').select(1) + ',' + new Intl.PluralRules('vi').select(5);

import { getLanguage } from '../../src/i18n';

/** The interface language as a locale, for numbers and dates. */
export const locale = () => (getLanguage() === 'pt' ? 'pt-BR' : 'en');

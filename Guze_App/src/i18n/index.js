import { I18n } from 'i18n-js';
import translations from './translations';

const i18n = new I18n(translations);
i18n.enableFallback = true;
i18n.defaultLocale = 'en';

// App UI is English-first (language picker removed). Keep EN unless explicitly set.
i18n.locale = 'en';

export function setLocale(locale) {
  i18n.locale = locale;
}

export function t(key, options) {
  return i18n.t(key, options);
}

export function getLocale() {
  return i18n.locale;
}

export default i18n;

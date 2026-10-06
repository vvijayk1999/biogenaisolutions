/**
 * The site's languages. English is the source; every other language is
 * translated from it automatically (scripts/translate).
 *
 * `prefix` is the URL folder: English lives at /, Spanish at /es/, …
 * `short` is the code shown on the language button, `name` what the menu
 * lists, and `english` what the translator is told to translate into.
 */
export const LANGUAGES = [
  { code: 'en', short: 'EN', name: 'English', english: 'English', dir: 'ltr', prefix: '' },
  { code: 'es', short: 'ES', name: 'Español', english: 'Spanish', dir: 'ltr', prefix: '/es' },
  { code: 'fr', short: 'FR', name: 'Français', english: 'French', dir: 'ltr', prefix: '/fr' },
  { code: 'de', short: 'DE', name: 'Deutsch', english: 'German', dir: 'ltr', prefix: '/de' },
  { code: 'ar', short: 'AR', name: 'العربية', english: 'Arabic', dir: 'rtl', prefix: '/ar' },
  { code: 'pt', short: 'PT', name: 'Português', english: 'Portuguese', dir: 'ltr', prefix: '/pt' },
  { code: 'ru', short: 'RU', name: 'Русский', english: 'Russian', dir: 'ltr', prefix: '/ru' },
  { code: 'uk', short: 'UK', name: 'Українська', english: 'Ukrainian', dir: 'ltr', prefix: '/uk' },
  { code: 'ko', short: 'KO', name: '한국어', english: 'Korean', dir: 'ltr', prefix: '/ko' },
  { code: 'zh-CN', short: 'ZH', name: '中文 (简体)', english: 'Simplified Chinese', dir: 'ltr', prefix: '/zh-CN' },
  { code: 'yue', short: 'YUE', name: '粵語', english: 'Cantonese (Traditional Chinese characters, Hong Kong usage)', dir: 'ltr', prefix: '/yue' },
];

export const SOURCE_LANGUAGE = 'en';
export const TARGET_LANGUAGES = LANGUAGES.filter((l) => l.code !== SOURCE_LANGUAGE).map((l) => l.code);

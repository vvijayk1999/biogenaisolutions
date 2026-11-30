import { LANGUAGES } from '../../lib/languages.js';
import { loadHome, loadNews, loadNewsTranslations, loadPages } from '../../lib/content.js';

// How many of the newest articles the News menu lists.
const NEWS_MENU_SIZE = 4;

export default function () {
  const home = loadHome();
  const news = loadNews();
  const newsI18n = loadNewsTranslations();

  // One entry per language; src/index.njk renders a home page for each.
  const homePages = LANGUAGES.map((lang) => {
    // Article card text in this language, falling back to English until the
    // translation workflow has filled it in.
    const cards = news.map((a) => ({
      ...a,
      ...(lang.code === 'en' ? {} : pick(newsI18n[lang.code]?.[a.slug])),
    }));
    const featured = cards.find((a) => a.featured) || cards[0];
    return {
      lang,
      c: home[lang.code],
      news: {
        featured,
        others: cards.filter((a) => a !== featured),
        menu: cards.slice(0, NEWS_MENU_SIZE),
      },
    };
  });

  return {
    languages: LANGUAGES,
    homePages,
    // English chrome (nav, footer) for the article and legal pages.
    english: homePages[0],
    news,
    pages: loadPages(),
    // Google reCAPTCHA v2 site key (public). Set SITE_RECAPTCHA_KEY and
    // SITE_RECAPTCHA_SECRET in Netlify's environment variables; Netlify then
    // rejects contact form submissions without a valid reCAPTCHA response.
    // Left unset (for example locally), the form works without reCAPTCHA.
    recaptchaKey: process.env.SITE_RECAPTCHA_KEY || '',
  };
}

/** Only the translatable fields, and only the ones that are filled in. */
function pick(t) {
  const out = {};
  for (const k of ['title', 'summary', 'category']) if (t?.[k]) out[k] = t[k];
  return out;
}

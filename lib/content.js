import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { LANGUAGES } from './languages.js';

export const CONTENT_DIR = path.resolve(import.meta.dirname, '..', 'content');

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const exists = (file) => fs.existsSync(file);

/** Front matter dates arrive as Date objects; keep them as YYYY-MM-DD. */
const isoDate = (value) => (value instanceof Date ? value.toISOString().slice(0, 10) : String(value));

/** English news articles, newest first. Drafts are left out. */
export function loadNews() {
  const dir = path.join(CONTENT_DIR, 'news');
  return fs.readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const { data, content } = matter(fs.readFileSync(path.join(dir, f), 'utf8'));
      return { ...data, date: isoDate(data.date), slug: f.replace(/\.md$/, ''), body: content };
    })
    .filter((a) => !a.draft)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.slug.localeCompare(b.slug)));
}

/** Translated card text for every article: { es: { <slug>: {title, summary, category} } }. */
export function loadNewsTranslations() {
  const out = {};
  for (const { code } of LANGUAGES) {
    const file = path.join(CONTENT_DIR, 'news-i18n', `${code}.json`);
    out[code] = exists(file) ? readJson(file) : {};
  }
  return out;
}

/** Home page copy, one object per language. Missing languages fall back to English. */
export function loadHome() {
  const en = readJson(path.join(CONTENT_DIR, 'home', 'en.json'));
  const out = {};
  for (const { code } of LANGUAGES) {
    const file = path.join(CONTENT_DIR, 'home', `${code}.json`);
    out[code] = exists(file) ? readJson(file) : en;
  }
  return out;
}

/** The standalone pages (legal, privacy, terms). */
export function loadPages() {
  const dir = path.join(CONTENT_DIR, 'pages');
  return fs.readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const { data, content } = matter(fs.readFileSync(path.join(dir, f), 'utf8'));
      return { ...data, slug: f.replace(/\.md$/, ''), body: content };
    });
}

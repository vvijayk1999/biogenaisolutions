/**
 * Translate the English content into every other site language.
 *
 *   npm run translate              translate what changed in English
 *   npm run translate -- --dry-run list what would be translated, change nothing
 *   npm run translate -- --all     retranslate everything (costs more)
 *   npm run translate -- --lang=de only this language
 *   npm run translate -- --seed    record the current translations as up to
 *                                  date without translating anything
 *
 * Sources (English):  content/home/en.json, content/news/*.md
 * Results:            content/home/<lang>.json, content/news-i18n/<lang>.json
 *
 * content/translation-state.json remembers, per language, which English text
 * each translated string was made from. A string is retranslated only when
 * its English text changes, so a hand correction to a translation is kept
 * until the English it came from is edited.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import matter from 'gray-matter';
import { LANGUAGES, SOURCE_LANGUAGE } from '../../lib/languages.js';
import { CONTENT_DIR } from '../../lib/content.js';
import { isProtected, getPath, reshape } from './fields.js';
import { translateStrings } from './openai.js';

const STATE_FILE = path.join(CONTENT_DIR, 'translation-state.json');
const NEWS_FIELDS = ['title', 'summary', 'category'];

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const onlyLang = args.find((a) => a.startsWith('--lang='))?.slice(7);
const DRY_RUN = flag('dry-run');
const SEED = flag('seed');
const ALL = flag('all');

const hash = (text) => crypto.createHash('sha256').update(text).digest('hex').slice(0, 16);
const readJson = (file, fallback) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback);
const sortKeys = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));

function writeJson(file, data) {
  const text = JSON.stringify(data, null, 2) + '\n';
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text) return false;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  return true;
}

function englishNews() {
  const dir = path.join(CONTENT_DIR, 'news');
  const out = {};
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort()) {
    const { data } = matter(fs.readFileSync(path.join(dir, f), 'utf8'));
    out[f.replace(/\.md$/, '')] = Object.fromEntries(NEWS_FIELDS.map((k) => [k, data[k] ?? '']));
  }
  return out;
}

async function main() {
  const englishHome = readJson(path.join(CONTENT_DIR, 'home', `${SOURCE_LANGUAGE}.json`));
  const news = englishNews();
  const state = readJson(STATE_FILE, {});
  const targets = LANGUAGES.filter((l) => l.code !== SOURCE_LANGUAGE && (!onlyLang || l.code === onlyLang));
  if (onlyLang && targets.length === 0) throw new Error(`Unknown language "${onlyLang}"`);

  let changedFiles = 0;
  let failures = 0;

  for (const lang of targets) {
    const done = state[lang.code] || {};
    const nextDone = {};
    const pending = {}; // key -> English text
    const where = {};   // key -> how to put the translation back

    // Decide, for one string, whether the existing translation still holds.
    const resolve = (key, english, existing, place) => {
      if (english.trim() === '') return english;
      const current = typeof existing === 'string' && existing !== '' ? existing : null;
      const upToDate = current !== null && (SEED || (!ALL && done[key] === hash(english)));
      if (upToDate) {
        nextDone[key] = hash(english);
        return current;
      }
      pending[key] = english;
      where[key] = place;
      return current ?? english; // shown until the translation arrives
    };

    // Home page copy: same shape as English, protected fields copied over.
    const homeFile = path.join(CONTENT_DIR, 'home', `${lang.code}.json`);
    const oldHome = readJson(homeFile, {});
    const home = reshape(englishHome, (p, english) => {
      if (isProtected(p)) return english;
      const key = `home:${p.join('.')}`;
      return resolve(key, english, getPath(oldHome, p), { file: 'home', path: p });
    });

    // News card text (title, summary, category) per article.
    const newsFile = path.join(CONTENT_DIR, 'news-i18n', `${lang.code}.json`);
    const oldNews = readJson(newsFile, {});
    const newsOut = {};
    for (const [slug, fields] of Object.entries(news)) {
      newsOut[slug] = {};
      for (const k of NEWS_FIELDS) {
        const key = `news:${slug}.${k}`;
        newsOut[slug][k] = resolve(key, String(fields[k]), oldNews[slug]?.[k], { file: 'news', path: [slug, k] });
      }
    }

    const count = Object.keys(pending).length;
    console.log(`[${lang.code}] ${count} string(s) to translate`);
    if (DRY_RUN) {
      for (const [key, text] of Object.entries(pending).slice(0, 15)) console.log(`   ${key}: ${text.slice(0, 70)}`);
      if (count > 15) console.log(`   … and ${count - 15} more`);
      continue;
    }

    if (count && !SEED) {
      const translated = await translateStrings(pending, lang.english, (m) => console.log(`[${lang.code}]${m}`));
      for (const [key, text] of Object.entries(translated)) {
        const { file, path: p } = where[key];
        const target = file === 'home' ? home : newsOut;
        const parent = getPath(target, p.slice(0, -1));
        parent[p[p.length - 1]] = text;
        nextDone[key] = hash(pending[key]);
      }
      const missed = count - Object.keys(translated).length;
      if (missed) {
        failures += missed;
        console.log(`::warning::${lang.code}: ${missed} string(s) could not be translated and keep their previous text; they are retried on the next run.`);
      }
    } else if (count && SEED) {
      console.log(`   (--seed: ${count} string(s) have no translation yet and are left for the next run)`);
    }

    if (writeJson(homeFile, home)) changedFiles++;
    if (writeJson(newsFile, newsOut)) changedFiles++;
    state[lang.code] = sortKeys(nextDone);
  }

  if (!DRY_RUN) writeJson(STATE_FILE, sortKeys(state));
  console.log(DRY_RUN ? 'Dry run: nothing written.' : `Done: ${changedFiles} file(s) updated, ${failures} string(s) left for the next run.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

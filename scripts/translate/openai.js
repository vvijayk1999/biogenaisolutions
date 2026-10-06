import OpenAI from 'openai';

// Any current OpenAI chat model works; set the OPENAI_MODEL repository
// variable to change it without editing code.
const MODEL = process.env.OPENAI_MODEL || 'gpt-5.4-mini';

// Strings per request. Small enough that one bad reply only costs a retry
// of a few dozen strings.
const BATCH_SIZE = 40;

let client;
function openai() {
  if (!client) {
    if (!process.env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY is not set.');
    client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return client;
}

function systemPrompt(languageName) {
  return `You translate website copy for BioGenAI Solutions, an AI, bioinformatics and healthcare-technology consulting firm, from English into ${languageName}.

You receive a JSON object mapping ids to English strings. Reply with a JSON object mapping the same ids to their translations, and nothing else.

Rules:
- Translate naturally and idiomatically for a professional B2B scientific audience. Keep the tone confident and precise.
- Short strings are interface labels (buttons, menu items, form labels, screen-reader labels). Translate them as natural UI text in ${languageName}.
- Keep "BioGenAI" and "BioGenAI Solutions" exactly as written.
- Keep widely used technical names and acronyms as they are usually written in ${languageName} technical writing (for example LLM, RAG, MLOps, HL7, API, Python, reCAPTCHA).
- Keep **double asterisks** around the same words or their translation: they mark bold text.
- Keep placeholders such as {n} and {total} exactly as written, and numbers unchanged.
- Translate every sentence. Do not add, drop, merge or explain anything.`;
}

/** Problems with one translated string, or [] when it looks right. */
function check(source, translated) {
  const problems = [];
  if (typeof translated !== 'string' || translated.trim() === '') return ['empty'];
  const count = (s, re) => (s.match(re) || []).length;
  if (count(source, /\*\*/g) !== count(translated, /\*\*/g)) problems.push('bold markers');
  for (const ph of source.match(/\{\w+\}/g) || []) if (!translated.includes(ph)) problems.push(`placeholder ${ph}`);
  if (source.includes('BioGenAI') && !translated.includes('BioGenAI')) problems.push('brand name');
  return problems;
}

async function translateBatch(strings, languageName) {
  const response = await openai().chat.completions.create({
    model: MODEL,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: systemPrompt(languageName) },
      { role: 'user', content: JSON.stringify(strings) },
    ],
  });
  return JSON.parse(response.choices[0].message.content);
}

/**
 * Translate { id: english } into { id: translation }. Ids whose translation
 * fails the checks (after one retry) are left out, so the caller keeps the
 * previous text and tries again on the next run.
 */
export async function translateStrings(strings, languageName, log = console.log) {
  const ids = Object.keys(strings);
  const result = {};
  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    let pending = Object.fromEntries(ids.slice(i, i + BATCH_SIZE).map((id) => [id, strings[id]]));
    for (let attempt = 1; attempt <= 2 && Object.keys(pending).length; attempt++) {
      let reply = {};
      try {
        reply = await translateBatch(pending, languageName);
      } catch (err) {
        log(`  request failed (attempt ${attempt}): ${err.message}`);
      }
      const retry = {};
      for (const [id, source] of Object.entries(pending)) {
        const problems = check(source, reply[id]);
        if (problems.length === 0) result[id] = reply[id];
        else retry[id] = source;
        if (problems.length && attempt === 2) log(`  skipped ${id}: ${problems.join(', ')}`);
      }
      pending = retry;
    }
  }
  return result;
}

import MarkdownIt from 'markdown-it';

/**
 * Markdown for CMS-authored copy.
 *
 * Card and section text is inline-only: escaped text plus **bold**. Layout
 * (paragraphs, lists, chips, flows) comes from the block type chosen in the
 * CMS, so typing in a text field can never break a card's structure.
 */
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

export function inlineMarkdown(source) {
  if (typeof source !== 'string' || source === '') return '';
  return source
    .replace(/[&<>"]/g, (c) => ESCAPES[c])
    .replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '<strong>$1</strong>');
}

/** Plain text for attributes and menus: the markers removed, nothing else. */
export function stripMarkdown(source) {
  if (typeof source !== 'string') return '';
  return source.replace(/\*\*/g, '');
}

/** URL-safe id for a heading: "From Data to AI" -> "from-data-to-ai". */
export function slugify(text) {
  return String(text)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
}

// Full markdown for news articles and the legal pages. Raw HTML is off, so
// the CMS body field cannot inject markup; ## headings get anchor ids.
const md = new MarkdownIt({ html: false, linkify: false, typographer: false });
md.core.ruler.push('heading_ids', (state) => {
  const tokens = state.tokens;
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].type === 'heading_open' && tokens[i].tag === 'h2') {
      const text = tokens[i + 1].children.filter((t) => t.type === 'text' || t.type === 'code_inline')
        .map((t) => t.content).join('');
      tokens[i].attrSet('id', slugify(text));
    }
  }
});

export function renderMarkdown(source) {
  return typeof source === 'string' ? md.render(source) : '';
}

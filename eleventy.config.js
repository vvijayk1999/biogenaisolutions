import { inlineMarkdown, renderMarkdown, stripMarkdown } from './lib/markdown.js';

export default function configure(eleventyConfig) {
  // Stylesheets, scripts, images and the CMS panel are copied as-is.
  eleventyConfig.addPassthroughCopy({ 'src/assets': 'assets' });
  eleventyConfig.addPassthroughCopy({ 'src/admin': 'admin' });
  eleventyConfig.addPassthroughCopy({ 'content/uploads': 'uploads' });

  // Content files live outside src/, so tell the dev server to watch them.
  eleventyConfig.addWatchTarget('content/');

  // Escape everything by default. Markup from the filters below is already
  // escaped, so templates pass it through with `| safe`.
  eleventyConfig.setNunjucksEnvironmentOptions({ autoescape: true });

  // CMS text fields: escaped text with **bold** (see lib/markdown.js).
  eleventyConfig.addFilter('md', (value) => inlineMarkdown(value));
  eleventyConfig.addFilter('markdown', (value) => renderMarkdown(value));
  // The same text with the markers removed, for attributes and menus.
  eleventyConfig.addFilter('plain', (value) => stripMarkdown(value));

  // "Sep 6, 2026", "6 sept 2026", "2026年9月6日" … from an ISO date.
  eleventyConfig.addFilter('localDate', (value, lang) => {
    const date = value instanceof Date ? value : new Date(`${value}T00:00:00Z`);
    return new Intl.DateTimeFormat(`${lang}-u-nu-latn`, {
      year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
    }).format(date);
  });

  // "{n} of {total}" style labels.
  eleventyConfig.addFilter('fill', (template, values) =>
    String(template).replace(/\{(\w+)\}/g, (m, k) => (k in values ? values[k] : m)));

  return {
    dir: { input: 'src', includes: '_includes', data: '_data', output: '_site' },
    templateFormats: ['njk'],
    htmlTemplateEngine: 'njk',
  };
}

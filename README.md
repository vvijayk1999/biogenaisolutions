# BioGenAI Solutions — website

The website is built with [Eleventy](https://www.11ty.dev/) from content
files that can be edited in a browser through [Decap CMS](https://decapcms.org/).
It is published on Netlify. English is the source language; a GitHub Action
translates English changes into the other ten languages with OpenAI.

```
 Editor saves in /admin ──► commit to main ──► Netlify rebuilds the site
                                  │
                                  └─► GitHub Action translates the change
                                       ──► commit to main ──► Netlify rebuilds
```

## Editing content

Open **`/admin`** on the live site (for example
`https://biogenaisolutions.com/admin`) and sign in with your email and
password (see *CMS sign-in* below for how accounts are created).

| Collection | What it holds |
| --- | --- |
| **Home page** | Every section of the home page, in English: hero, Solutions and Services cards, Vision/Mission, Research and papers, News section text, Partners, About, Contact form labels, footer, menu and button labels. |
| **News** | News articles. The four newest appear in the News menu; tick *Featured* on one article to show it in the large card. Untick *Draft* to publish. |
| **Legal pages** | Legal, Privacy Policy and Terms of Service. |
| **Translations** | The home page in the other ten languages. Filled in automatically; use only to correct a translation. |

- **Saving publishes.** Each save is a commit to `main`, and the live site
  updates about a minute later.
- **Bold text:** wrap words in `**double asterisks**`.
- **Card bodies** are lists of blocks: paragraph, highlight line, closing
  note, bullet or numbered list, pills, flow (A → B → C), numbered steps, and
  stages. Add, remove or drag blocks to reorder them.
- **Translations follow automatically.** A few minutes after an English
  change, the other languages are updated (the workflow commits, then Netlify
  rebuilds). Until then the other languages show the previous translation, or
  English for brand-new text.
- **Correcting a translation:** edit it under *Translations*. The correction
  stays until the English text it was translated from changes.
- **Structure lives in English.** To add, remove or reorder cards, do it on
  the English home page; the other languages follow.
- **What is not translated:** news article pages and the legal pages are
  English only (the news cards on each home page are translated). Paper titles
  and author lines stay in English in every language.

## One-time setup

### 1. Netlify

Connect the repository to a Netlify site. `netlify.toml` sets the build
(`npm run build`, publish `_site`, Node 22), so no build settings are needed
in the Netlify UI.

**Contact form (Netlify Forms).** Netlify does not email anyone about
submissions until this is set up:

1. **Forms → Enable form detection**, then trigger a new deploy
   (**Deploys → Trigger deploy**). Afterwards the **Forms** page lists a form
   named `contact`. Until then, submissions are rejected.
2. **Site configuration → Notifications → Emails and webhooks → Form
   submission notifications → Add notification → Email notification**: enter
   the address that should receive enquiries and choose the `contact` form.
3. Send a test message from the live site. It appears under **Forms →
   contact**. If it is under **Spam submissions** instead, mark it as "not
   spam"; Netlify does not email about submissions it flags as spam. The email
   comes from `formresponses@netlify.com`, so check the junk folder too.

**Confirmation email to the visitor.** After each accepted submission,
`netlify/functions/submission-created.mjs` emails the visitor a "thank you
for contacting us" message in the language of the page they used. The wording
is in the CMS under *Home page → Contact → Confirmation email to the visitor*
and is translated automatically. The visitor's own message is never copied
into it. To turn it on, add these environment variables in Netlify (**Project
configuration → Environment variables**), both with **Contains secret
values** ticked, then trigger a deploy:

| Key | Value |
| --- | --- |
| `SMTP_USER` | the full Purelymail address to send from, e.g. `contact@biogenaisolutions.com` |
| `SMTP_PASS` | that mailbox's password |

Without them the form works as before and no confirmation is sent.

**Inquiry email to the team.** The same function can also send the team a
"New BioGenAI Contact Inquiry" email (name, email, job title, company, area of
interest in English, comments). Replying to it answers the visitor. Netlify's
own notification layout cannot be changed, so use this instead of a Netlify
notification for the people who should get this format: add the variable
`INQUIRY_NOTIFY_TO` with their addresses, comma-separated (for example
`ernest@example.com, someone@example.com`), trigger a deploy, then delete
their Netlify notification under **Forms → Submission notifications** so they
don't get both. Failures
are logged under **Logs → Functions → submission-created**. Turn on reCAPTCHA
as well, so the form cannot be used to send confirmations to strangers.

**reCAPTCHA on the contact form (optional).** Without keys the form works
with the hidden spam trap only, and the "Protected by reCAPTCHA" note is not
shown. To turn reCAPTCHA on:

1. At <https://www.google.com/recaptcha/admin/create> create a key: type
   **Challenge (v2) → "I'm not a robot" Checkbox**, domains
   `biogenaisolutions.com` and your `*.netlify.app` address.
2. In Netlify, **Site configuration → Environment variables**, add
   `SITE_RECAPTCHA_KEY` (the site key; scopes Builds and Runtime) and
   `SITE_RECAPTCHA_SECRET` (the secret key; scope Runtime).
3. **Deploys → Trigger deploy.** The checkbox then appears on the form in
   every language, and Netlify rejects submissions without a valid tick.

Netlify's own built-in reCAPTCHA is not used: it would only appear on the
English page, and Netlify would then reject submissions from the other
languages.

### 2. CMS sign-in (email and password)

The CMS uses Netlify Identity for sign-in and Netlify Git Gateway to save to
this repository, so editors need no GitHub account.

1. In Netlify, open **Site configuration → Identity** and click **Enable
   Identity**.
2. Under **Registration**, set **Registration preferences** to **Invite
   only**.
3. Under **Services → Git Gateway**, click **Enable Git Gateway**.
4. Open the **Identity** tab, click **Invite users** and enter the editor's
   email. They get an email, follow the link, choose a password, and land in
   the CMS. From then on they sign in at `/admin` with that email and
   password; "Forgot password?" on the sign-in box sends a reset link.
5. To remove an editor, delete them on the **Identity** tab.

### 3. Automatic translation

1. Add the repository secret **`OPENAI_API_KEY`** (**Settings → Secrets and
   variables → Actions → Secrets**).
2. Optional: add the repository variable **`OPENAI_MODEL`** to choose the
   model. The default is set in `scripts/translate/openai.js`.
3. The workflow asks for permission to push in its own file. If its push is
   refused (some organizations restrict this), allow it under **Settings →
   Actions → General → Workflow permissions**.

The workflow is `.github/workflows/translate.yml`. It runs when
`content/home/en.json` or a news article changes on `main`, and can be started
by hand from the **Actions** tab (with an option to retranslate everything).
Strings that fail a translation check keep their previous text and are retried
on the next run.

## Working locally

Requires Node 20.11 or newer.

```sh
npm install
npm start            # site at http://localhost:8080, rebuilds on change
npm run build        # one-off build into _site/
```

To use the CMS locally without signing in, run `npx decap-server` alongside
`npm start` and open <http://localhost:8080/admin/>. Saves are written straight
to the files in `content/`.

Translation from the command line (needs `OPENAI_API_KEY` in the environment):

```sh
npm run translate -- --dry-run   # list what would be translated
npm run translate                # translate what changed in English
npm run translate -- --lang=de   # one language only
npm run translate -- --all       # retranslate everything
```

## Project layout

```
content/                    ← everything the CMS edits
  home/en.json              English home page (the source)
  home/<lang>.json          translated home pages (generated, correctable)
  news/<slug>.md            news articles (English)
  news-i18n/<lang>.json     translated news card text (generated)
  pages/*.md                Legal, Privacy Policy, Terms of Service
  uploads/                  images uploaded through the CMS
  translation-state.json    which English text each translation came from
src/                        ← the site templates
  index.njk                 home page, rendered once per language
  news.njk, page.njk        article pages and legal pages
  _includes/                page shell, navigation, footer, card macros
  _data/site.js             loads content/ for the templates
  _data/icons.json          the card icons, by name
  admin/                    the CMS (index.html and config.yml)
  assets/                   CSS, JavaScript and images, copied as-is
lib/                        content loading, markdown, the language list
scripts/translate/          the translation pipeline
```

### Styles and scripts

`src/assets/css/global.css` is the base layer and `variation-1.css` the theme
layer loaded after it, so it wins; `pages.css` adds the article and legal page
styles. `src/assets/js/main.js` handles the navbar, language menu, search,
card carousels, the contact form and scroll effects.

### Languages

The languages are listed in `lib/languages.js`. To add one, add it there and
to the *Translations* collection in `src/admin/config.yml`, then run the
translation workflow by hand: the new language's files are created and
translated from English.

### Text formatting

Home page text fields support `**bold**` only; layout comes from the block
types, so text can never break a card. News articles and legal pages are full
Markdown (headings, lists, links, bold, italic). HTML typed into the CMS is
shown as text, not interpreted.

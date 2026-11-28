const fs = require('node:fs');
const path = require('node:path');
const Handlebars = require('handlebars');
const config = require('../configs/app.config');
const { DEFAULT_LANGUAGE, directionOf, translate } = require('./i18n.util');

// Templates for emails and PDFs live in src/templates as Handlebars files (.hbs):
//   layouts/   the outer page (email.hbs, pdf.hbs); a layout prints the rendered template with {{{body}}}
//   partials/  pieces shared by templates, used as {{> button url=... label=...}} (named after the file)
//   emails/    one template per email: <name>.hbs (HTML) and <name>.text.hbs (plain text)
//   pdfs/      one template per PDF
// {{value}} is HTML-escaped, so data from users is safe to print; {{{value}}} is not escaped and is only for
// HTML we produce ourselves (the layout's body). Plain-text templates (.text.hbs) are never escaped.
// Texts come from src/locales/*.json: {{t "email.resetPassword.greeting"}} in the template's `lang`. Its {placeholders}
// are filled from the template's data ({name} = name), or from the helper's own values: {{t "key" minutes=30}}.
// Every template gets lang, dir ('ltr' | 'rtl') and rtl (true for right-to-left), for <html lang dir> and layout.
const TEMPLATES_DIR = path.join(__dirname, '../templates');

// The logo in every email and PDF ({{> logo}}, from layouts/). One file, replaced per project: a PNG (mail apps
// do not show SVG), about 4x the 40px it is shown at. Emails attach it (src="cid:logo"); PDFs embed it as a
// data: URL, because the PDF renderer loads no files.
const STATIC_DIR = path.join(__dirname, '../../static');
const LOGO_PATH = path.join(STATIC_DIR, 'images/logo.png');
const LOGO_CID = 'logo';

// A file from static/ as a data: URL, for PDFs (their renderer loads no files): staticDataUri('fonts/x.woff2').
// Kept in memory after the first read (read again each time in development, like the templates). Only files inside
// static/ and of the types below.
const MIME_TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const dataUris = new Map();

const staticDataUri = (file) => {
    if (!dataUris.has(file) || !useCache()) {
        const full = path.resolve(STATIC_DIR, file);
        const type = MIME_TYPES[path.extname(full)];
        if (!full.startsWith(STATIC_DIR + path.sep) || !type) {
            throw new Error(`Invalid static file: ${file}`);
        }
        dataUris.set(file, `data:${type};base64,${fs.readFileSync(full).toString('base64')}`);
    }
    return dataUris.get(file);
};

const getLogoDataUri = () => staticDataUri('images/logo.png');

// The fonts every PDF prints with (static/fonts, OFL licences there): Roboto for Latin text, Noto Sans Arabic for
// Arabic. Bundled, because a server (often a Linux container) may have no Arabic font, or other fonts than a
// developer's PC. Used by partials/pdf-fonts.hbs.
const PDF_FONTS = {
    robotoLatin400: 'fonts/roboto-latin-400.woff2',
    robotoLatin700: 'fonts/roboto-latin-700.woff2',
    robotoLatinExt400: 'fonts/roboto-latin-ext-400.woff2',
    robotoLatinExt700: 'fonts/roboto-latin-ext-700.woff2',
    sansArabic400: 'fonts/noto-sans-arabic-400.woff2',
    sansArabic700: 'fonts/noto-sans-arabic-700.woff2',
};
const getPdfFonts = () => Object.fromEntries(Object.entries(PDF_FONTS).map(([name, file]) => [name, staticDataUri(file)]));

const handlebars = Handlebars.create();
// {{t "key"}} in the template's language; {{t "key" lang="en"}} in another one (a PDF that mixes two languages)
handlebars.registerHelper('t', (key, options) => {
    const root = options.data.root;
    const { lang, ...values } = options.hash;
    return translate(lang ?? root.lang ?? DEFAULT_LANGUAGE, key, { ...root, ...values });
});
const cache = new Map();
let partialsRegistered = false;

// Compiled templates are kept in memory; in development they are read again each time, so edits show at once
const useCache = () => config.env !== 'development';

const templatePath = (name) => {
    const file = path.resolve(TEMPLATES_DIR, `${name}.hbs`);
    // Names come from our code, but a name with "../" must never read a file outside the templates folder
    if (!file.startsWith(TEMPLATES_DIR + path.sep)) {
        throw new Error(`Invalid template name: ${name}`);
    }
    return file;
};

const registerPartials = () => {
    if (partialsRegistered && useCache()) {
        return;
    }
    const dir = path.join(TEMPLATES_DIR, 'partials');
    for (const file of fs.readdirSync(dir).filter((name) => name.endsWith('.hbs'))) {
        handlebars.registerPartial(path.basename(file, '.hbs'), fs.readFileSync(path.join(dir, file), 'utf8'));
    }
    partialsRegistered = true;
};

const compile = (name) => {
    if (useCache() && cache.has(name)) {
        return cache.get(name);
    }
    // Plain-text templates (<name>.text.hbs) are not HTML, so nothing in them is escaped
    const template = handlebars.compile(fs.readFileSync(templatePath(name), 'utf8'), { noEscape: name.endsWith('.text') });
    cache.set(name, template);
    return template;
};

const templateExists = (name) => fs.existsSync(templatePath(name));

// renderTemplate('emails/reset-password', { name, lang: 'ar' }, { layout: 'layouts/email' }) -> HTML string.
// A missing template throws (ENOENT), so a typo in a name fails loudly.
const renderTemplate = (name, data = {}, { layout } = {}) => {
    registerPartials();
    const lang = data.lang ?? DEFAULT_LANGUAGE;
    const values = { ...data, lang, dir: directionOf(lang), rtl: directionOf(lang) === 'rtl' };
    const body = compile(name)(values);
    return layout ? compile(layout)({ ...values, body }) : body;
};

module.exports = {
    renderTemplate,
    templateExists,
    getLogoDataUri,
    staticDataUri,
    getPdfFonts,
    TEMPLATES_DIR,
    LOGO_PATH,
    LOGO_CID,
};

import { SITE_LOCALES } from '#shared/seo';

// @nuxtjs/sitemap strips trailing slashes even in its last step, but locale homes are /ru/ and /en/
// (/ru is a 301): put the slash back into the finished XML.
const LOCALES = SITE_LOCALES.join('|');
const HOME_LOC = new RegExp(`(<loc>https?://[^/<]+/(?:${LOCALES}))(</loc>)`, 'g');
const HOME_HREF = new RegExp(`(href="https?://[^/"]+/(?:${LOCALES}))(")`, 'g');

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('sitemap:output', (ctx) => {
    ctx.sitemap = ctx.sitemap.replace(HOME_LOC, '$1/$2').replace(HOME_HREF, '$1/$2');
  });
});

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

const SITE_URL = 'https://guzekustomz.com';
const lastmod = new Date().toISOString().split('T')[0];

const PUBLIC_ROUTES = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/store', changefreq: 'daily', priority: '0.9' },
  { path: '/custom-order', changefreq: 'monthly', priority: '0.9' },
  { path: '/artgallery', changefreq: 'weekly', priority: '0.8' },
  { path: '/services', changefreq: 'monthly', priority: '0.8' },
  { path: '/guzequill', changefreq: 'weekly', priority: '0.7' },
  { path: '/guzequill-gallery', changefreq: 'weekly', priority: '0.6' },
  { path: '/book', changefreq: 'monthly', priority: '0.7' },
  { path: '/contact', changefreq: 'monthly', priority: '0.7' },
  { path: '/aboutus', changefreq: 'monthly', priority: '0.6' },
  { path: '/faq', changefreq: 'monthly', priority: '0.6' },
  { path: '/help', changefreq: 'monthly', priority: '0.6' },
  { path: '/returns', changefreq: 'yearly', priority: '0.4' },
  { path: '/terms', changefreq: 'yearly', priority: '0.3' },
  { path: '/privacy', changefreq: 'yearly', priority: '0.3' },
  { path: '/legal', changefreq: 'yearly', priority: '0.3' },
];

const urls = PUBLIC_ROUTES.map(
  ({ path, changefreq, priority }) => `
  <url>
    <loc>${SITE_URL}${path === '/' ? '/' : path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`
).join('');

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}
</urlset>
`;

writeFileSync(join(root, 'public', 'sitemap.xml'), sitemap.trim() + '\n');
console.log(`sitemap.xml generated with ${PUBLIC_ROUTES.length} URLs (lastmod: ${lastmod})`);

import fs from 'fs';
import path from 'path';

const src = path.resolve('src');

function walk(dir, files = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, files);
    else if (/\.(jsx?|tsx?)$/.test(e.name)) files.push(p);
  }
  return files;
}

for (const file of walk(src)) {
  if (file.includes('config/api.js')) continue;
  let c = fs.readFileSync(file, 'utf8');
  const before = c;

  c = c.replace(/'\$\{API_BASE_URL\}([^']*)'/g, '`${API_BASE_URL}$1`');
  c = c.replace(/'\$\{PRODUCT_IMAGE_BASE\}([^']*)'/g, '`${PRODUCT_IMAGE_BASE}$1`');
  c = c.replace(/'\$\{GALLERY_IMAGE_BASE\}([^']*)'/g, '`${GALLERY_IMAGE_BASE}$1`');
  c = c.replace(/'\$\{HERO_IMAGE_BASE\}([^']*)'/g, '`${HERO_IMAGE_BASE}$1`');
  c = c.replace(/'\$\{BACKEND_ORIGIN\}([^']*)'/g, '`${BACKEND_ORIGIN}$1`');

  c = c.replace(/const API_BASE_URL = `\$\{API_BASE_URL\}`;[^\n]*\n/g, '');
  c = c.replace(/const API_BASE_URL = '\$\{API_BASE_URL\}';[^\n]*\n/g, '');
  c = c.replace(/const API_BASE_URL = `\$\{API_BASE_URL\}\/bookings`;/g, 'const BOOKINGS_API = `${API_BASE_URL}/bookings`;');

  if (c !== before) {
    fs.writeFileSync(file, c);
    console.log('fixed', path.relative(src, file));
  }
}

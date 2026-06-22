import fs from 'fs';
import path from 'path';

const src = path.resolve('src');
const importLine =
  "import { API_BASE_URL, PRODUCT_IMAGE_BASE, GALLERY_IMAGE_BASE, HERO_IMAGE_BASE, BACKEND_ORIGIN } from '~config/api';\n";

function walk(dir, files = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, files);
    else if (/\.(jsx?|tsx?)$/.test(e.name)) files.push(p);
  }
  return files;
}

for (const file of walk(src)) {
  if (file.includes('config\\api.js') || file.includes('config/api.js')) continue;

  let c = fs.readFileSync(file, 'utf8');
  if (!c.includes('backend.guzekustomz.com')) continue;

  c = c.replace(/const API_BASE_URL = 'https:\/\/backend\.guzekustomz\.com\/api';\s*\n/g, '');
  c = c.replace(/const IMAGE_BASE = 'https:\/\/backend\.guzekustomz\.com\/productImage\/';\s*\n/g, '');
  c = c.replace(
    /const DEFAULT_IMAGE_BASE = 'https:\/\/backend\.guzekustomz\.com\/galleryImage\/';/g,
    'const DEFAULT_IMAGE_BASE = GALLERY_IMAGE_BASE;'
  );
  c = c.replace(/https:\/\/backend\.guzekustomz\.com\/api/g, '${API_BASE_URL}');
  c = c.replace(/https:\/\/backend\.guzekustomz\.com\/productImage\//g, '${PRODUCT_IMAGE_BASE}');
  c = c.replace(/https:\/\/backend\.guzekustomz\.com\/galleryImage\//g, '${GALLERY_IMAGE_BASE}');
  c = c.replace(/https:\/\/backend\.guzekustomz\.com\/heroImage\//g, '${HERO_IMAGE_BASE}');
  c = c.replace(/https:\/\/backend\.guzekustomz\.com/g, '${BACKEND_ORIGIN}');

  if (!c.includes("from '~config/api'")) {
    const m = c.match(/^(import .+\n)+/);
    if (m) c = m[0] + importLine + c.slice(m[0].length);
    else c = importLine + c;
  }

  fs.writeFileSync(file, c);
  console.log('updated', path.relative(src, file));
}

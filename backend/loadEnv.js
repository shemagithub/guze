import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

/**
 * Load .env from the backend folder (cPanel Node apps often have a different cwd).
 * Safe to import first from index.js before other local modules.
 */
const backendDir = path.dirname(fileURLToPath(import.meta.url));
const candidates = [
  path.join(backendDir, '.env'),
  path.join(process.cwd(), '.env'),
];

let loaded = false;
for (const envPath of candidates) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    loaded = true;
    console.log(`[env] Loaded ${envPath}`);
    break;
  }
}

if (!loaded) {
  dotenv.config();
  console.warn(
    '[env] No .env file found next to the app or in cwd. Using process env / defaults. ' +
      'On cPanel, put .env in the Application root or add variables in Setup Node.js App.'
  );
}

export function getJwtSecret() {
  return process.env.JWT_SECRET || 'your-secret-key';
}

export function envStatus() {
  return {
    hasJwtSecret: Boolean(process.env.JWT_SECRET),
    hasMysql: Boolean(process.env.MYSQL_HOST && process.env.MYSQL_USER && process.env.MYSQL_DATABASE),
    hasMailPassword: Boolean(process.env.EMAIL_PASSWORD || process.env.EMAIL_PASS),
    hasXentriPay: Boolean(process.env.XENTRIPAY_API_KEY),
    cwd: process.cwd(),
    backendDir,
  };
}

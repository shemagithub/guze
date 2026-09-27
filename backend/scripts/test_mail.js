#!/usr/bin/env node

import { testEmailConfiguration } from '../services/emailService.js';
import { testMailboxConnection } from '../services/mailboxService.js';

async function main() {
  console.log('Testing cPanel mail (SMTP + IMAP)...\n');

  const smtp = await testEmailConfiguration();
  console.log(smtp.success ? 'SMTP: connected' : `SMTP: failed — ${smtp.error || 'unknown'}`);

  try {
    await testMailboxConnection();
    console.log('IMAP: connected');
  } catch (error) {
    console.log(`IMAP: failed — ${error.message}`);
    process.exitCode = 1;
    return;
  }

  if (!smtp.success) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});

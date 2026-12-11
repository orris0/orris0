#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

function parseArgs(argv) {
  const options = { root: path.resolve(__dirname, '..'), structureOnly: false };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--structure-only') {
      options.structureOnly = true;
    } else if (arg === '--root') {
      if (!argv[index + 1]) throw new Error('--root requires a directory');
      options.root = path.resolve(argv[index + 1]);
      index += 1;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return options;
}

function readText(root, relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function exists(root, relativePath) {
  return fs.existsSync(path.join(root, relativePath));
}

function checkProduction(root, structureOnly = false) {
  const errors = [];
  const warnings = [];

  const requiredStructure = [
    'README.md',
    'package.json',
    '.env.example',
    '.gitignore',
    'CONTRIBUTING.md',
    'SECURITY.md',
    'CHANGELOG.md',
    'docs/ARCHITECTURE.md',
    'docs/DEPLOYMENT.md',
    'docs/CONTENT_AND_SAFETY.md',
    'docs/PRODUCTION_CHECKLIST.md',
    'src/README.md',
    'src/config/README.md',
    'src/middleware/README.md',
    'src/routes/README.md',
    'src/services/README.md',
    'src/utils/README.md',
    'data/README.md',
    'scripts/check-production.js',
    'tests/production-structure.test.js',
    'public/assets/images/README.md'
  ];

  for (const relativePath of requiredStructure) {
    if (!exists(root, relativePath)) errors.push(`Missing required structure file: ${relativePath}`);
  }

  if (!structureOnly) {
    const requiredProductionFiles = [
      'server.js',
      'api/index.js',
      'vercel.json',
      'public/index.html',
      'public/assets/css/style.css',
      'public/assets/js/main.js',
      'public/know-your-rights/index.html',
      'public/oversight/index.html',
      'public/registries/the-kelly.html',
      'public/registries/the-andrews.html',
      'public/registries/the-travellers-hotel.html',
      'public/registries/breaking-ground.html',
      'public/registries/brc-25th-street.html',
      'public/membership/index.html',
      'public/media-vault/index.html',
      'public/stretchtek-bermuda/index.html',
      'docs/MEMBERSHIP.md',
      'db/database-schema.sql',
      'db/supabase-auth-schema.sql',
      'src/services/stripe-webhook-handler.js'
    ];

    for (const relativePath of requiredProductionFiles) {
      if (!exists(root, relativePath)) errors.push(`Missing production file: ${relativePath}`);
    }
  }

  if (exists(root, 'package.json')) {
    try {
      const packageJson = JSON.parse(readText(root, 'package.json'));
      for (const script of ['start', 'check', 'test', 'verify']) {
        if (!packageJson.scripts || !packageJson.scripts[script]) {
          errors.push(`package.json is missing the "${script}" script`);
        }
      }
      if (packageJson.private !== true) {
        warnings.push('package.json should remain private to prevent accidental package publication');
      }
    } catch (error) {
      errors.push(`package.json is not valid JSON: ${error.message}`);
    }
  }

  if (exists(root, '.gitignore')) {
    const gitignore = readText(root, '.gitignore');
    for (const pattern of ['node_modules/', '.env', 'uploads/']) {
      if (!gitignore.includes(pattern)) errors.push(`.gitignore is missing: ${pattern}`);
    }
  }

  const publicPagesToCheck = [
    'public/index.html',
    'public/oversight/index.html',
    'public/know-your-rights/index.html',
    'public/membership/index.html',
    'public/media-vault/index.html',
    'public/stretchtek-bermuda/index.html'
  ];
  const forbiddenClaims = [
    'confidential intake',
    'confidential route to legal help',
    'YOUR-USERNAME',
    'YOUR_FORM_ID'
  ];

  for (const relativePath of publicPagesToCheck) {
    if (!exists(root, relativePath)) continue;
    const content = readText(root, relativePath).toLowerCase();
    for (const claim of forbiddenClaims) {
      if (content.includes(claim.toLowerCase())) {
        errors.push(`${relativePath} contains a forbidden or placeholder claim: ${claim}`);
      }
    }
  }

  // Membership must stay honest until Stripe/Supabase/Facebook launch
  // steps and tests pass: checkout disabled, family-code form disabled,
  // and the vault clearly a locked preview with no member content.
  const membershipPage = 'public/membership/index.html';
  if (exists(root, membershipPage)) {
    const content = readText(root, membershipPage);
    if (!content.includes('paid checkout is not open yet')) {
      errors.push(`${membershipPage} must state that paid checkout is not open yet`);
    }
    if (!content.includes('id="exclusive-button"') || !content.includes('aria-disabled="true"')) {
      errors.push(`${membershipPage} checkout button must remain disabled until launch tests pass`);
    }
    if (/data-stripe-link="https:/.test(content)) {
      errors.push(`${membershipPage} must not carry a live Stripe link before the test payment passes`);
    }
    if (!/id="family-code"[^>]*disabled/.test(content)) {
      errors.push(`${membershipPage} family-code input must remain disabled until verification is connected`);
    }
  }

  const vaultPage = 'public/media-vault/index.html';
  if (exists(root, vaultPage)) {
    const content = readText(root, vaultPage);
    if (!content.includes('sign-in is not connected yet')) {
      errors.push(`${vaultPage} must state that sign-in is not connected yet`);
    }
    if (!content.includes('no member content is published')) {
      errors.push(`${vaultPage} must state that no member content is published there`);
    }
  }

  const productPage = 'public/products/digital-creator-resume/index.html';
  if (exists(root, productPage) && readText(root, productPage).includes('PASTE_YOUR_STRIPE_LINK_HERE')) {
    warnings.push('Digital Creator Resume Template still uses a Stripe placeholder; online payment is not live');
  }

  return { errors, warnings };
}

function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
    return;
  }

  const { errors, warnings } = checkProduction(options.root, options.structureOnly);

  for (const warning of warnings) console.warn(`Warning: ${warning}`);
  for (const error of errors) console.error(`Error: ${error}`);

  if (errors.length > 0) {
    console.error(`Production structure check failed with ${errors.length} error(s).`);
    process.exitCode = 1;
    return;
  }

  console.log('Production structure check passed.');
}

if (require.main === module) main();

module.exports = { checkProduction, parseArgs };

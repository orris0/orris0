'use strict';

const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const test = require('node:test');

const projectRoot = path.resolve(__dirname, '..');
const { checkProduction } = require('../scripts/check-production');

function copyFile(sourceRoot, targetRoot, relativePath) {
  const target = path.join(targetRoot, relativePath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(path.join(sourceRoot, relativePath), target);
}

test('production structure files are present and internally consistent', () => {
  const result = checkProduction(projectRoot, true);
  assert.deepEqual(result.errors, []);
});

test('package metadata describes the live project and verification commands', () => {
  const packageJson = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'));
  assert.equal(packageJson.name, 'family-media-network');
  assert.equal(packageJson.homepage, 'https://orris0.vercel.app/');
  assert.equal(packageJson.private, true);
  assert.match(packageJson.scripts.verify, /check-production\.js/);
});

test('safety documentation rejects unsupported intake and payment claims', () => {
  const safety = fs.readFileSync(path.join(projectRoot, 'docs/CONTENT_AND_SAFETY.md'), 'utf8');
  assert.match(safety, /Do not promise confidentiality/);
  assert.match(safety, /Placeholder payment button/);
  assert.match(safety, /never be committed|Never commit/i);
});

test('checker rejects a confidential-intake claim in a public page', () => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'fmn-structure-'));
  try {
    const structureFiles = [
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
    for (const relativePath of structureFiles) copyFile(projectRoot, fixture, relativePath);

    const homePage = path.join(fixture, 'public/index.html');
    fs.mkdirSync(path.dirname(homePage), { recursive: true });
    fs.writeFileSync(homePage, '<p>Use our confidential intake.</p>');

    const result = checkProduction(fixture, true);
    assert.ok(result.errors.some((error) => error.includes('confidential intake')));
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
});

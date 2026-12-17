'use strict';
const assert = require('node:assert/strict');
const fs = require('fs'); const path = require('path'); const test = require('node:test');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

test('volunteer advocates is integrated with Family Media Network', () => {
  const page = read('public/volunteer-advocates/index.html');
  const home = read('public/index.html');
  const membership = read('public/membership/index.html');
  const nav = read('public/assets/js/group-nav.js');
  assert.ok(page.includes('/assets/js/group-nav.js'));
  for (const href of ['../oversight/', '../know-your-rights/', '../membership/', '../healing-coalition/', 'https://www.facebook.com/familymedianetwork']) assert.ok(page.includes(href), href);
  for (const href of ['/volunteer-advocates/', '/membership/', '/oversight/', '/know-your-rights/', '/healing-coalition/']) assert.ok(nav.includes(href), href);
  assert.ok(home.includes('href="volunteer-advocates/"'));
  assert.ok(membership.includes('href="../volunteer-advocates/"'));
  assert.ok(!membership.includes('no group link is published'));
});

test('volunteer advocates metadata, group link, and honest disabled states', () => {
  const page = read('public/volunteer-advocates/index.html');
  assert.match(page, /<title>Archive Volunteer Advocates/);
  assert.match(page, /name="description"/);
  assert.match(page, /property="og:title"/);
  assert.match(page, /rel="canonical" href="https:\/\/orris0\.vercel\.app\/volunteer-advocates\/"/);
  assert.ok(page.includes('https://facebook.com/groups/1099002072633567/'));
  assert.match(page, /Admin approval is required/);
  assert.match(page, /Paid membership is not open yet/);
  assert.match(page, /Checkout — disabled/);
  assert.match(page, /Interest form — not open/);
  assert.match(page, /screening questions stay held until Stripe/i);
  assert.match(page, /one-time donation of \$10 or more|one-time \$10 or more/);
  assert.match(page, /911/); assert.match(page, /988/);
  assert.ok(!/tax-deductible donation|501\(c\)/.test(page));
  const ids = [...page.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
});

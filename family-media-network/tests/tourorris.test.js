'use strict';

const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('home links the existing Tourorris card to /tourorris/ and keeps 12 cards', () => {
  const home = read('public/index.html');
  assert.equal((home.match(/class="feed-card"/g) || []).length, 12);
  assert.match(home, /Tourorris Rural Retreats — demo/);
  assert.match(home, /href="tourorris\/">Open demo/);
  assert.match(home, /href="tourorris\/">Tourorris demo<\/a>/);
  assert.equal((home.match(/Tourorris Rural Retreats — demo/g) || []).length, 1);
  assert.doesNotMatch(home, /href="https:\/\/orris0\.github\.io\/orris0\/"/);
  // Healing Coalition stays intact.
  assert.match(home, /The Healing Coalition against Cancer/);
  assert.match(home, /href="healing-coalition\/"/);
});

test('Tourorris page is a demo only, with all 9 supplied photos', () => {
  const page = read('public/tourorris/index.html');
  assert.match(page, /<link rel="canonical" href="https:\/\/orris0\.vercel\.app\/tourorris\/">/);
  assert.match(page, /Demo only/);
  assert.match(page, /not an official booking site; no prices, availability or booking are offered/i);
  assert.match(page, /no prices, availability, ownership or endorsement claim/);
  assert.match(page, /Nothing is booked here/);
  assert.match(page, /demo\/template enquiry only, with no booking promise/);
  assert.match(page, /href="https:\/\/orris0\.github\.io\/orris0\/"/);
  assert.match(page, /href="\.\.\/"/);
  assert.match(page, /<script src="\/assets\/js\/group-nav\.js"><\/script>/);
  for (const id of ['stays', 'gallery', 'experience', 'process', 'about', 'contact']) {
    assert.match(page, new RegExp(`id="${id}"`));
  }
  const photos = page.match(/data:image\/jpeg;base64,[A-Za-z0-9+/=]+/g) || [];
  assert.equal(photos.length, 9);
  assert.equal(new Set(photos).size, 9);
});

test('Tourorris page makes no price, availability, ownership or booking claims', () => {
  const page = read('public/tourorris/index.html');
  assert.doesNotMatch(page, /\$\s?\d|per night|nightly rate|book now|reserve now|check availability|now available|available now|availability calendar|sleeps \d|owned by|endorsed by|in partnership with|official partner/i);
  assert.doesNotMatch(page, /<form\b/i);
});

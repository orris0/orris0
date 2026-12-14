'use strict';

const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('StretchTek featured project is linked and stays honest', () => {
  const page = read('public/stretchtek-bermuda/index.html');
  assert.match(page, /StretchTek Bermuda/);
  assert.match(page, /tel:\+14415161231/);
  assert.match(page, /instagram\.com\/stretchtekbermuda/);
  assert.match(page, /Nothing is submitted from this page/);
  assert.match(page, /published with permission/);
  assert.match(page, /href="\.\.\/"/);
  assert.match(page, /id="visual-guide"/);
  assert.match(page, /Live Install — Visual Guide/);
  assert.equal((page.match(/data-guide=/g) || []).length, 5);
  assert.match(page, /not labelled a verified completed install/);
  assert.match(page, /Back to Family Media Network home/);
  assert.ok((page.match(/https:\/\/orris0\.vercel\.app\//g) || []).length >= 4);
  assert.ok((page.match(/data:image\/jpeg;base64,/g) || []).length >= 5);
  assert.doesNotMatch(page, /src="images\//);
  const home = read('public/index.html');
  assert.match(home, /<li><a href="stretchtek-bermuda\/">StretchTek Bermuda<\/a><\/li>/);
  assert.match(home, /id="featured-stretchtek"/);
  assert.match(home, /stretchtek-bermuda\/#visual-guide/);
  assert.match(home, /data:image\/jpeg;base64,/);
  assert.match(home, /Forms on this site do not send or store your account/);
  assert.doesNotMatch(home, /Family Media Network collects accounts/);
  assert.ok(home.indexOf('featured-stretchtek') < home.indexOf('id="mission"'));
  assert.match(read('public/membership/index.html'), /\.\.\/stretchtek-bermuda\//);
});

test('home dashboard uses real counts and cards only', () => {
  const home = read('public/index.html');
  assert.match(home, /id="dashboard"/);
  assert.match(home, /CSS Secrets &amp; jQuery Novice to Ninja Experience/);
  assert.match(home, /Shelter sites listed<\/span><b>5<\/b>/);
  assert.match(home, /Oversight records<\/span><b>15<\/b>/);
  assert.match(home, /Membership tiers<\/span><b>3<\/b>/);
  assert.equal((home.match(/class="feed-card"/g) || []).length, 12);
  assert.match(home, /id="themeToggle"/);
  assert.match(home, /id="dashSearch"/);
  assert.match(home, /Uploads are not active here/);
  assert.match(home, /crisis-banner/);
  assert.doesNotMatch(home, /1,248|42\.8 GB|Sarah \(Mom\)|Robert \(Dad\)|Cloud Capacity|Active now/);
});

test('home repair keeps demo and membership status honest', () => {
  const home = read('public/index.html');
  assert.match(home, /Tourorris Rural Retreats — demo/);
  assert.match(home, /Clear View Suites\/Villas photos provided by Orris\. Not an official booking site; no prices, availability or booking/);
  assert.match(home, /orris0\.github\.io\/Creating-a-website\//);
  assert.match(home, /paid membership is not open/);
  assert.match(home, /max-width:1180px/);
  assert.match(home, /rel="canonical"/);
});

test('retail ceiling photo is actual and claims only what is visible', () => {
  const page = read('public/stretchtek-bermuda/index.html');
  assert.match(page, /id="retail-ceiling"/);
  assert.match(page, /Retail ceiling with linear LED/);
  assert.equal((page.match(/data-retail=/g) || []).length, 4);
  assert.match(page, /Source: StretchTek Bda on Facebook/);
  assert.match(page, /No client, location, date, price, timeline, or warranty is claimed/);
  assert.ok((page.match(/data:image\/jpeg;base64,/g) || []).length >= 6);
});

test('Healing Coalition page is linked and makes no medical promises', () => {
  const page = read('public/healing-coalition/index.html');
  assert.match(page, /The Healing Coalition against Cancer/);
  assert.match(page, /facebook\.com\/hempifesto/);
  assert.match(page, /not medical advice/);
  assert.match(page, /data:image\/jpeg;base64,/);
  assert.doesNotMatch(page, /noindex|perfect health/i);
  assert.match(read('public/index.html'), /href="healing-coalition\/"/);
});

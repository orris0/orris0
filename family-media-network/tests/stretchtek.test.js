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

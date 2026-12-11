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
  assert.ok((page.match(/data:image\/jpeg;base64,/g) || []).length >= 5);
  assert.doesNotMatch(page, /src="images\//);
  assert.match(read('public/index.html'), /href="stretchtek-bermuda\/"/);
  assert.match(read('public/membership/index.html'), /\.\.\/stretchtek-bermuda\//);
});

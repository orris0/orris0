'use strict';
const assert = require('node:assert/strict');
const fs = require('fs'); const path = require('path'); const test = require('node:test');
const root = path.resolve(__dirname, '..');
const pages = ['public/index.html','public/membership/index.html','public/media-vault/index.html','public/oversight/index.html','public/know-your-rights/index.html','public/volunteer-advocates/index.html','public/products/digital-creator-resume/index.html','public/registries/brc-25th-street.html','public/registries/breaking-ground.html','public/registries/the-andrews.html','public/registries/the-kelly.html','public/registries/the-travellers-hotel.html'];
test('group nav on every FMN public page, honest welcome', () => {
  for (const p of pages) assert.ok(fs.readFileSync(path.join(root,p),'utf8').includes('/assets/js/group-nav.js'), p);
  const nav = fs.readFileSync(path.join(root,'public/assets/js/group-nav.js'),'utf8');
  for (const s of ['Book 1: HTML5','Book 2: JS','Book 3: Advanced UI','Book 4: Security','Shelters Directory','/volunteer-advocates/','Volunteer Advocates','/membership/','/healing-coalition/','private member access is not open yet','Creating-a-website/lessons/event-delegation.html']) assert.ok(nav.includes(s), s);
  assert.ok(!nav.includes('This is a secure private space'));
  assert.ok(!fs.readFileSync(path.join(root,'public/stretchtek-bermuda/index.html'),'utf8').includes('group-nav.js'));
});
test('FMN logo home button replaces wrapping text', () => {
  const stretch = fs.readFileSync(path.join(root,'public/stretchtek-bermuda/index.html'),'utf8');
  assert.equal((stretch.match(/class="fmn-logo-btn"/g)||[]).length, 3);
  assert.ok(!stretch.includes('>Family Media Network home</a>'));
  assert.ok(stretch.includes('aria-label="Family Media Network home"'));
  const vol = fs.readFileSync(path.join(root,'public/volunteer-advocates/index.html'),'utf8');
  assert.ok(vol.includes('class="fmn-logo-btn"'));
  assert.ok(fs.existsSync(path.join(root,'public/assets/fmn-logo-button.svg')));
});

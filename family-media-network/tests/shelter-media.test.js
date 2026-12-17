const fs=require('fs'),assert=require('assert');
const page=fs.readFileSync(__dirname+'/../public/shelter-media/index.html','utf8');
const home=fs.readFileSync(__dirname+'/../public/index.html','utf8');
const nav=fs.readFileSync(__dirname+'/../public/assets/js/group-nav.js','utf8');
assert.strictEqual((page.match(/data:image\/jpeg;base64,/g)||[]).length,6,'6 photos');
['Jul 16, 2022 · 6:06 PM','Jul 20, 2022 · 9:30 AM','Jul 20, 2022 · 10:13 AM','Jul 20, 2022 · 11:28 AM','Jul 20, 2022 · 11:29 AM','Sep 10, 2022 · 8:41 AM','Dec 9, 2022 · 10:37 PM EST','The Andrews'].forEach(t=>assert(page.includes(t),t));
assert(page.includes('drive.google.com/file/d/139vHUtVa7ndmf2xvO37xQ79rEA0hbqX8/preview'));
assert(home.includes('shelter-media/'));assert(nav.includes('/shelter-media/'));
console.log('shelter-media tests passed');

'use strict';
const assert=require('node:assert/strict');const fs=require('fs');const path=require('path');const test=require('node:test');
const root=path.resolve(__dirname,'..');const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const pages=['public/index.html','public/membership/index.html','public/media-vault/index.html','public/oversight/index.html','public/know-your-rights/index.html','public/products/digital-creator-resume/index.html','public/registries/brc-25th-street.html','public/registries/breaking-ground.html','public/registries/the-andrews.html','public/registries/the-kelly.html','public/registries/the-travellers-hotel.html'];
test('every FMN page has metadata and no duplicate ids',()=>{
 for(const p of pages){const s=read(p);assert.match(s,/name="description"/,p);assert.match(s,/name="viewport"/,p);assert.match(s,/<title>/,p);
  const ids=[...s.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,p);}
});
test('single theme toggle, honest 404/form/server',()=>{
 const nav=read('public/assets/js/group-nav.js');assert.ok(!nav.includes('gmn-light'));
 assert.match(read('public/404.html'),/Page not found/);
 const form=read('public/registries/form.html');assert.match(form,/not active yet/);assert.ok(!/end-to-end|Secure Incident/.test(form));
 const server=fs.readFileSync(path.join(root,'..','server.js'),'utf8');
 assert.match(server,/status\(503\)/);assert.match(server,/status\(404\)\.sendFile/);assert.ok(!server.includes("app.get('*', sendHomePage)"));
 assert.ok(!server.includes('app.use(cors())'));
});

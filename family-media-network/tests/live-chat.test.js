'use strict';
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const test = require('node:test');
const home = fs.readFileSync(path.resolve(__dirname, '..', 'public/index.html'), 'utf8');
test('home has moderated chat-or-video options in one room', () => {
  assert.equal((home.match(/class="feed-card"/g) || []).length, 12);
  assert.match(home, /id="live-chat"/);
  assert.match(home, /meet\.jit\.si\/FamilyMediaNetworkCommunityLive#config\.startWithVideoMuted=true&config\.startWithAudioMuted=true/);
  assert.match(home, /Text chat — camera and microphone off/);
  assert.match(home, /Video chat — camera optional/);
  assert.equal((home.match(/FamilyMediaNetworkCommunityLive/g) || []).length, 2);
});
test('live chat safety wording is honest', () => {
  assert.match(home, /only starts when the host\/moderator signs in/);
  assert.match(home, /public session, not a confidential one/);
  assert.match(home, /Do not share your shelter room/);
  assert.match(home, /call 911/);
  assert.match(home, /call or text 988/);
  assert.match(home, /The Healing Coalition against Cancer/);
});

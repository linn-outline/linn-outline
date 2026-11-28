import test from 'node:test';
import assert from 'node:assert/strict';
import { validToken, decodeDelivery, videoSource } from './model.mjs';
const record = (changes = {}) => ({fields: {active:{booleanValue:true}, expiresAt:{timestampValue:'2030-01-01T00:00:00Z'}, accessKey:{stringValue:'ss://example'}, ...changes}});
test('only full random delivery tokens are accepted', () => {
  assert.ok(validToken('a'.repeat(43)));
  for (const token of [null, 'xdjkdjafskfjdk', '../private', 'a'.repeat(44)]) assert.equal(validToken(token),false);
});
test('reject revoked, expired, malformed and missing deliveries', () => {
  const now = Date.parse('2026-01-01');
  assert.equal(decodeDelivery(record(), now).key,'ss://example');
  for (const r of [null, record({active:{booleanValue:false}}),record({expiresAt:{timestampValue:'2020-01-01'}}),record({accessKey:{stringValue:'javascript:alert(1)'}})]) assert.throws(() => decodeDelivery(r, now));
});
test('video embeds allow validated YouTube IDs or HTTPS MP4 only', () => {
  assert.equal(videoSource('https://youtu.be/abcdefghijk').url,'https://www.youtube-nocookie.com/embed/abcdefghijk');
  assert.equal(videoSource('https://example.com/guide.mp4').type,'video');
  for (const value of ['', 'javascript:alert(1)', 'https://evil.com/embed/x','http://example.com/a.mp4']) assert.equal(videoSource(value),null);
});

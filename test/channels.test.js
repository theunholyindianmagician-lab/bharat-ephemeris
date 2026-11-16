'use strict';
/** test/channels.test.js — every served name on the web door belongs to one named channel (APEX §3.14), and the aside names are the only JD/clock doors. */
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../yantra/web.js');

test('W.CHANNELS covers every export of web.js exactly once', () => {
  const named = Object.values(W.CHANNELS).flatMap((c) => c.names), exported = Object.keys(W);
  for (const k of exported) assert.ok(named.includes(k), `${k} has no channel`);
  for (const k of named) assert.ok(exported.includes(k), `${k} is named but not served`);
  assert.equal(new Set(named).size, named.length, 'no name in two channels');
  assert.deepEqual(Object.keys(W.CHANNELS), ['star', 'graha', 'calendar', 'kalpa', 'drk', 'aside', 'anka']);
});

test('the aside channel is where the Julian day is read: daysOfJd/jdOfDays invert, KALI_JD0 is meridian.js\'s', () => {
  const M = require('../yantra/meridian.js');
  assert.equal(W.KALI_JD0, M.KALI_JD0); assert.equal(W.MERIDIAN_DEG, M.MERIDIAN_DEG);
  for (const jd of [2451545, 2461347.25]) assert.ok(Math.abs(W.jdOfDays(W.daysOfJd(jd)) - jd) < 1e-9);
  assert.ok(Math.abs(M.jdOfRecordDays(M.recordDays(W.daysOfJd(2461347.25))) - 2461347.25) < 1e-9, 'a record day returns to the same JD');
});

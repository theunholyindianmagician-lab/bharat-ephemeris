'use strict';
/**
 * test/ayanamsha-label.test.js — the measured tiers' ayanāṃśa is named to a reader as what it is: the sky's measured precession
 * (the own series' Citrā-pakṣa precession and nutation, continued along its rate beyond its window), not D23 (the text's libration,
 * ±27°, anchored at Kali 0). Owner's ruling applied 2026-11-15: the label changes, no number moves.
 */
const test = require('node:test');
const assert = require('node:assert');
const ST = require('../yantra/patha/ss-tier.js');
const UB = require('../yantra/udaya-bija.js');

const MEASURED = [{ samskara: 'parameshvara' }, { samskara: 'kerala' }];   // the paramparā defaults: each carries the joint measurement
const BARE = [{ samskara: 'parameshvara', measured: false }, { samskara: 'kerala', measured: false }, { samskara: null }];
const JD_3000 = 2816787.5, JD_KALI0 = ST.KALI_JD0;                       // 1 January 3000 (Gregorian) 0h UT; the Kali epoch

test('the measured tiers name their ayanāṃśa the sky\'s measured precession, not D23, on the rule and on the page caption', () => {
  for (const o of MEASURED) {
    const rule = ST.ayanamshaRule(o), caption = ST.label(o).caption;
    assert.match(rule, /^measured from the own series — the sky's measured precession, not D23/, `${o.samskara}: the rule`);
    assert.match(rule, /unbounded: not D23's ±27° libration from Kali 0/, `${o.samskara}: the rule says it is unbounded`);
    assert.match(caption, /the ayanāṃśa it serves is the sky's measured precession .*not D23/, `${o.samskara}: the caption`);
  }
  for (const o of BARE) { assert.doesNotMatch(ST.ayanamshaRule(o), /measured precession/); assert.doesNotMatch(String(ST.label(o).caption), /measured precession/); }
});

test('the label is true: the measured precession leaves D23\'s ±27° in deep time, where D23 and udaya-bīja stay bounded', () => {
  for (const o of MEASURED) {
    assert.ok(ST.ayanamshaDeg(JD_3000, o) > 27, `${o.samskara}: ${ST.ayanamshaDeg(JD_3000, o)}° in 3000 CE`);
    assert.ok(ST.ayanamshaDeg(JD_KALI0, o) < -27, `${o.samskara}: ${ST.ayanamshaDeg(JD_KALI0, o)}° at Kali 0`);
  }
  const t3000 = JD_3000 - JD_KALI0;
  assert.ok(Math.abs(UB.textAyanamsha(t3000)) <= 27 && Math.abs(UB.textAyanamsha(0)) < 1e-9, 'D23: within ±27°, 0 at Kali 0');
});

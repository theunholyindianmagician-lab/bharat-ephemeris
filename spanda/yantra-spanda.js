'use strict';
/**
 * spanda/yantra-spanda.js — unified browser & Node wrapper combining yantra/index.js and spanda/zi-compat.js (ZI, AM).
 * Lives under spanda/ (not yantra/) to preserve Gate 2 boundary isolation (`yantra/` must never require `../spanda/`).
 */
const BE = require('../yantra/index.js');
const SC = require('./zi-compat.js');
const combined = { ...BE, spanda: SC, ZI: SC.ZI, AM: SC.AM, ENGINE: SC.ENGINE, engine: SC.ENGINE };
if (typeof window !== 'undefined') {
  window.ZI = SC.ZI;
  window.AM = SC.AM;
  window.ZICompat = SC;
}
module.exports = combined;

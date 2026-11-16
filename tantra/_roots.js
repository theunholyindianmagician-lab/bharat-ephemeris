// _roots.js — where the tantra finds the engine and its external inputs. Nothing in yantra/ reads this file.
const path = require('node:path'), os = require('node:os');
const REPO = path.resolve(__dirname, '..');
const env = (k, d) => (process.env[k] ? process.env[k].replace(/\/?$/, '/') : d);
module.exports = Object.freeze({
  REPO: REPO + '/', YANTRA: path.join(REPO, 'yantra') + '/', PATHA: path.join(REPO, 'yantra', 'patha') + '/', TULANA: path.join(REPO, 'tulana') + '/',
  // external inputs (not in this repository): the archived bharat-ephemeris-offline checkout (math-core, siddhanta-tier: the owner's dṛk series, used only to MEASURE),
  // the Bhārat Sovereign Engine data (the owner's own n-body series and the DE440 reference), the Mahakaal research runs, the anda engine, and NASA's DE432s kernel
  BEO: env('BEO_ARCHIVE', os.homedir() + '/Projects/01_KHAGOLA_CORE_ENGINES/bharat-ephemeris-offline/'),
  BSE: env('BSE_ROOT', os.homedir() + '/Desktop/BHARAT-SOVEREIGN-ENGINE/'),
  MAHAKAAL: env('MAHAKAAL_ROOT', os.homedir() + '/Mahakaal/'),
  ANDA: env('ANDA_ROOT', os.homedir() + '/Projects/01_KHAGOLA_CORE_ENGINES/anda-purnanka-engine/'),
  DE432S: process.env.DE432S || os.homedir() + '/de432s.bsp',
});

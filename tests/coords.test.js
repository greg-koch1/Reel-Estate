// Unit test of parseCoords, lifted out of the page so every format can be checked quickly.
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(process.env.SITE || path.join(__dirname, '..'), 'index.html'), 'utf8');
const start = src.indexOf('  const COORDISH'), end = src.indexOf('  const coordTxt');
const parseCoords = new Function(src.slice(start, end) + '\nreturn parseCoords;')();
const near = (a, b) => Math.abs(a - b) < 2e-5;
// Big South trailhead: 40.62808, -105.80445 = 40°37.685'N 105°48.267'W = 40°37'41.1"N 105°48'16.0"W
const cases = [
  ['40.62808, -105.80445', 40.62808, -105.80445],
  ['40.62808,-105.80445', 40.62808, -105.80445],
  ['40.62808 -105.80445', 40.62808, -105.80445],
  ['  40.62808 ,  -105.80445  ', 40.62808, -105.80445],
  ['40.62808; -105.80445', 40.62808, -105.80445],
  ['40.62808° N, 105.80445° W', 40.62808, -105.80445],
  ['40.62808N 105.80445W', 40.62808, -105.80445],
  ['N40.62808 W105.80445', 40.62808, -105.80445],
  ['n40.62808 w105.80445', 40.62808, -105.80445],
  ['N 40° 37.685\' W 105° 48.267\'', 40.628083, -105.80445],
  ['N40 37.685 W105 48.267', 40.628083, -105.80445],
  ['40°37.685\'N 105°48.267\'W', 40.628083, -105.80445],
  ['40°37\'41.1"N 105°48\'16.0"W', 40.628083, -105.804444],
  ['40° 37′ 41.1″ N, 105° 48′ 16.0″ W', 40.628083, -105.804444],
  ['40 37 41.1 N 105 48 16.0 W', 40.628083, -105.804444],
  ['40 37 41.1, -105 48 16.0', 40.628083, -105.804444],
  ['40 37.685 -105 48.267', 40.628083, -105.80445],
  ['W105.80445 N40.62808', 40.62808, -105.80445],
  ['105.80445W 40.62808N', 40.62808, -105.80445],
  ['lat 40.62808 lon -105.80445', 40.62808, -105.80445],
  ['Lat: 40.62808, Long: -105.80445', 40.62808, -105.80445],
  ['40.62808, 105.80445', 40.62808, -105.80445, 'took the longitude as west'],
  ['-105.80445, 40.62808', 40.62808, -105.80445, 'read as longitude, latitude'],
  ['https://www.google.com/maps/@40.62808,-105.80445,15z', 40.62808, -105.80445],
  ['https://www.google.com/maps/place/Big+South/@40.62808,-105.80445,14z/data=!3m1', 40.62808, -105.80445],
  ['https://maps.google.com/?q=40.62808,-105.80445', 40.62808, -105.80445],
  ['https://maps.apple.com/?ll=40.62808%2C-105.80445', 40.62808, -105.80445],
  ['geo:40.62808,-105.80445', 40.62808, -105.80445],
  // read like any other spot; the search box says they're outside Colorado (colorado.test.js)
  ['44.4280, -110.5885', 44.428, -110.5885],
  ['-33.86, 151.21', -33.86, 151.21],
  ['40, -105', 40, -105]
];
const rejects = ['North Fork', 'news', 'Lake 40', '40.6', '40.62808', '40 37 41 105 48', '95, -105', '40.6, 190', '40 61 00 N 105 00 W',
  'N40 N105', 'W40 W105', '40.6N 105.8', '40,6281', '40.5 30 N 105 W', 'Highway 14', 'Big South', '', '40 -37.5 N 105 W'];
let fail = 0;
for (const [q, lat, lng, note] of cases) {
  const c = parseCoords(q);
  const ok = c && near(c.lat, lat) && near(c.lng, lng) && (!note ? !c.notes.length : c.notes.some(n => n.includes(note)));
  if (!ok) { fail++; console.log('FAIL', JSON.stringify(q), '->', JSON.stringify(c)); }
}
for (const q of rejects) { const c = parseCoords(q); if (c) { fail++; console.log('FAIL should reject', JSON.stringify(q), '->', JSON.stringify(c)); } }
console.log(`${cases.length + rejects.length - fail} of ${cases.length + rejects.length} coordinate cases pass`);
process.exitCode = fail ? 1 : 0;

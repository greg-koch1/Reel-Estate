// Stand-in answers for the public lands search finds (data.test.js and lands.test.js): USGS's PAD-US service, CPW's Public Access
// Properties and CPW's lists of streams and lakes. answer(url, body, opts) runs the query's own where clause and geometry over the records
// below, so a wrong filter gives wrong records, as it would live. Names, types and acres are the real records' (December 2026); shapes are boxes.
const box = (w, s, e, n) => [[[w, s], [e, s], [e, n], [w, n], [w, s]]];
const one = (...b) => ({type: 'Polygon', coordinates: box(...b)});
const line = (...c) => ({type: 'LineString', coordinates: c});

// ---------- PAD-US: [FeatClass, Mang_Name, Des_Tp, Unit_Nm, GIS_Acres, box, Loc_Ds, State_Nm] ----------
const PADUS = [
  ['Fee', 'NPS', 'NP', 'Rocky Mountain National Park', 265475, [-105.91, 40.16, -105.49, 40.55]],
  ['Fee', 'NPS', 'NM', 'Yucca House National Monument', 36, [-108.6873, 37.2394, -108.6845, 37.2513]],
  ['Fee', 'NPS', 'NCA', 'Great Sand Dunes National Preserve', 41702, [-105.58, 37.7, -105.43, 37.95]],
  ['Fee', 'NPS', 'HCA', "Bent's Old Fort National Historic Site", 767, [-103.4356, 38.0274, -103.4172, 38.0503]],
  ['Fee', 'NPS', 'NRA', 'Curecanti National Recreation Area', 1120, [-107.5, 38.45, -107.45, 38.47]],
  // the forest's private inholding comes as a polygon of its own, as ArcGIS's simplified GeoJSON sends holes
  ['Fee', 'USFS', 'NF', 'Roosevelt National Forest', 814395, {type: 'MultiPolygon', coordinates: [box(-106.19, 40.56, -105.3, 40.99), box(-105.52, 40.7, -105.48, 40.74)]}],
  ['Fee', 'USFS', 'NF', 'Arapaho National Forest', 590997, [-106.2, 39.53, -105.35, 40.1]],
  ['Fee', 'USFS', 'NF', 'Arapaho National Forest', 129521, [-106.69, 40.1, -106.1, 40.4]],
  ['Fee', 'USFS', 'NF', 'Rio Grande National Forest', 1839117, [-107.56, 37.0, -105.48, 38.45]],
  ['Fee', 'USFS', 'NF', 'Carson National Forest', 82, [-106.5, 36.993, -106.4, 36.994]],
  ['Fee', 'USFS', 'NF', 'Medicine Bow National Forest', 111, [-106.3, 40.999, -106.2, 41.0]],
  ['Fee', 'USFS', 'NG', 'Comanche National Grassland', 443611, [-104.06, 36.99, -102.31, 37.91]],
  ['Fee', 'USFS', 'NG', 'Cimarron National Grassland', 23, [-102.05, 37.0, -102.04, 37.01]],
  ['Fee', 'FWS', 'NWR', 'Alamosa National Wildlife Refuge', 12077, [-105.8465, 37.3502, -105.7438, 37.4657]],
  ['Fee', 'FWS', 'NWR', 'Alamosa National Wildlife Refuge', 12077, [-105.8464, 37.3502, -105.7438, 37.4657]],
  ['Fee', 'FWS', 'NWR', 'Two Ponds National Wildlife Refuge', 70, [-105.1099, 39.8371, -105.1007, 39.8418]],
  ['Fee', 'FWS', 'NWR', 'San Luis Valley Conservation Area', 149, [-105.7174, 37.982, -105.7012, 37.9879]],
  ['Designation', 'USFS', 'WA', 'Comanche Peak Wilderness', 68025, [-105.82, 40.56, -105.46, 40.68]],
  ['Designation', 'USFS', 'WA', 'Rawah Wilderness', 74457, [-106.1, 40.6, -105.9, 40.8]],
  ['Designation', 'USFS', 'WA', 'Mount Zirkel Wilderness', 160505, [-106.86, 40.55, -106.57, 40.99]],
  ['Designation', 'USFS', 'WA', 'Mount Evans Wilderness', 73418, [-105.72, 39.47, -105.45, 39.68]],
  ['Designation', 'USFS', 'WA', 'Mount Massive Wilderness', 26490, [-106.5649, 39.1099, -106.41, 39.25]],
  ['Designation', 'FWS', 'WA', 'Leadville National Fish Hatchery_Wilderness Area', 2552, [-106.43, 39.2, -106.3971, 39.2569]],
  ['Designation', 'NPS', 'WA', 'Rocky Mountain National Park Wilderness Area', 249268, [-105.9, 40.17, -105.5, 40.54]],
  ['Designation', 'NPS', 'WA', 'Indian Peaks Wilderness Area', 2912, [-105.74, 40.15, -105.6, 40.1908]],
  ['Designation', 'USFS', 'WA', 'Indian Peaks Wilderness', 75182, [-105.8371, 39.9284, -105.5423, 40.16]],
  ['Designation', 'BLM', 'WA', 'Powderhorn  Wilderness Area', 47862, [-107.2665, 38.08, -107.0342, 38.2404]],
  ['Designation', 'USFS', 'WA', 'Powderhorn Wilderness', 14746, [-107.2, 38.0282, -107.05, 38.1]],
  ['Designation', 'NPS', 'WA', 'Sangre de Cristo Wilderness Area', 40600, [-105.6, 37.7, -105.45, 37.96]],
  ['Designation', 'USFS', 'WA', 'Sangre De Cristo Wilderness', 179340, [-106.0353, 37.5568, -105.37, 38.4558]],
  ['Designation', 'BLM', 'WA', 'Uncompahgre Wilderness Area', 3793, [-107.45, 38.1, -107.35, 38.202]],
  ['Designation', 'USFS', 'WA', 'Uncompahgre Wilderness', 98876, [-107.6817, 37.9772, -107.2906, 38.15]],
  ['Designation', 'BLM', 'WSA', 'Hack Lake Wilderness Study Area', 5, [-107.1526, 39.8306, -107.1339, 39.8313]],
  ['Designation', 'BLM', 'WSA', 'The Palisade Wilderness Study Area', 26687, [-109.03, 38.69, -108.82, 38.81]],
  ['Designation', 'BLM', 'WSA', 'Squaw/Papoose Canyon Wilderness Study Area', 7, [-109.0421, 37.5335, -109.04, 37.56]],
  ['Designation', 'BLM', 'WSA', 'Squaw Papoose Canyon Wilderness Study Area', 4767, [-109.03, 37.55, -108.9961, 37.6401]],
  ['Designation', 'BLM', 'NCA', 'Mcinnis Canyons National Conservation Area', 118987, [-109.0525, 39.0182, -108.7337, 39.2534]],
  ['Designation', 'BLM', 'NCA', 'Dominguez/Escalante National Conservation Area', 218115, [-108.63, 38.53, -108.17, 38.97]],
  ['Designation', 'BLM', 'NCA', 'John Wesley Powell National Conservation Area', 0, [-109.05, 40.9, -109.049, 40.91]],
  ['Designation', 'BLM', 'NM', 'Browns Canyon National Monument', 21617, [-106.0717, 38.6359, -105.9635, 38.7657]],
  ['Designation', 'USFS', 'NM', 'Browns Canyon National Monument', 21616, [-106.0716, 38.636, -105.9636, 38.7656]],
  ['Designation', 'BLM', 'NM', 'Canyons Of The Ancients National Monument', 182564, [-109.05, 37.24, -108.63, 37.68]],
  ['Designation', 'BLM', 'NM', 'Río Grande Del Norte National Monument', 23, [-105.8, 36.993, -105.7, 36.994]],
  ['Designation', 'USFS', 'NRA', 'Arapaho National Recreation Area', 34683, [-105.98, 40.0, -105.7, 40.25]],
  ['Designation', 'USFS', 'NRA', 'Molas Pass Recreation Area National Recreation Area', 461, [-107.7, 37.73, -107.69, 37.75]],
  ['Designation', 'USFS', 'WSR', 'Cache La Poudre, Colorado Wild and Scenic River', 21720, [-105.82, 40.66, -105.2, 40.69], 'Recreational'],
  ['Designation', 'USFS', 'WSR', 'Cache La Poudre, Colorado Wild and Scenic River', 10541, [-105.82, 40.45, -105.74, 40.66], 'Wild'],
  ['Designation', 'BLM', 'WSR', 'Rio Grande National Wild and Scenic River', 0, [-105.75, 36.993, -105.74, 36.994], 'Designated - Wild'],
  // ---- everything below must stay out: easements, field offices, proposed wilderness, river segments only suitable or eligible, areas of
  // critical environmental concern, roadless areas, state land inside a monument, and other states
  ['Easement', 'NPS', 'RECE', 'Curecanti Easement National Recreation Area', 5000, [-107.4, 38.4, -107.3, 38.5]],
  ['Easement', 'NPS', 'NP', 'Easement National Park', 1267, [-105.6, 40.3, -105.5, 40.4]],
  ['Fee', 'BLM', 'PUB', 'Royal Gorge Field Office', 680000, [-106.5, 37.5, -103.0, 39.5]],
  ['Designation', 'NPS', 'WSA', 'Dinosaur Proposed or Recommended Wilderness Area', 136254, [-109.05, 40.3, -108.4, 40.7]],
  ['Designation', 'BLM', 'WSR', 'Deep Creek Wild and Scenic River', 4000, [-107.3, 39.6, -107.1, 39.8], 'Suitable - Wild'],
  ['Designation', 'BLM', 'WSR', 'Blue River Wild and Scenic River', 3000, [-106.4, 39.9, -106.3, 40.0], 'Eligible - Recreational'],
  ['Designation', 'BLM', 'ACEC', 'Garden Park Area of Critical Environmental Concern', 2728, [-105.3, 38.5, -105.2, 38.6]],
  ['Designation', 'USFS', 'IRA', 'Curecanti Roadless Area', 12379, [-107.6, 38.5, -107.5, 38.6]],
  ['Fee', 'NPS', 'SOTH', 'Dinosaur National Monument State Parcel', 1500, [-108.9, 40.4, -108.8, 40.5]],
  ['Fee', 'USFS', 'NF', 'Santa Fe National Forest', 1500000, [-106.9, 35.5, -105.5, 36.9], null, 'NM']
].map(([FeatClass, Mang_Name, Des_Tp, Unit_Nm, GIS_Acres, b, Loc_Ds = null, State_Nm = 'CO']) => ({p: {FeatClass, Mang_Name, Des_Tp, Unit_Nm, GIS_Acres, Loc_Ds, State_Nm}, g: Array.isArray(b) ? one(...b) : b}));

// ---------- CPW Public Access Properties: [PropType, PropName, box] ----------
const CPW = [
  ['SP', 'Barr Lake State Park', [-104.77, 39.93, -104.73, 39.96]],
  ['SP', 'North Sterling State Park', [-103.3102, 40.7528, -103.29, 40.7964]],
  ['State Park', 'North Sterling State Park', [-103.28, 40.7568, -103.2647, 40.7893]],
  // CPW's stray space at the end
  ['SWA', 'Cline Ranch SWA ', [-105.95, 39.33, -105.9, 39.36]],
  ['SWA', 'Rio Grande SWA', [-106.2, 37.6, -106.1, 37.65]],
  ['SWA', 'Lone Dome SWA', [-108.7422, 37.5996, -108.6208, 37.6518]],
  ['Fishing Access', 'Lone Dome SWA', [-108.734, 37.6427, -108.7331, 37.6461]],
  ['SWA', 'Forest Lakes SWA', [-105.44, 40.9, -105.4, 40.94]],
  ['STL', "Dick's Peak STL", [-105.2, 38.9, -105.1, 39.0]],
  ['Recreation Area', 'Arkansas Headwaters RA - Big Bend', [-106.0, 38.58, -105.98, 38.6]],
  // not drawn on CPW's map, so not in the list either
  ['SFU', 'Bellvue SFU', [-105.2, 40.63, -105.19, 40.64]], ['SAA', 'Hidden SAA', [-105.3, 40.5, -105.29, 40.51]], ['WWA', 'Quiet WWA', [-105.3, 40.52, -105.29, 40.53]],
  ['Other', 'Office Parcel', [-105.1, 40.5, -105.09, 40.51]], ['Hunting Access (Non-STL)', 'Walk-in Hunting', [-103.5, 40.5, -103.4, 40.6]]
].map(([PropType, PropName, b]) => ({p: {PropType, PropName}, g: one(...b)}));

// ---------- CPW's streams (layer 10) and lakes (11) ----------
const pond = (x, y, r = 0.002) => one(x - r, y - r, x + r, y + r);
const STREAMS = [
  ['Cache la Poudre River', 'Larimer', line([-105.1, 40.55], [-105.0, 40.5])],
  // five test points, at 10, 30, 50, 70 and 90% of the way: the forest ends at -105.3
  ['Half Creek', 'Larimer', line([-105.4, 40.8], [-105.2, 40.8])],
  ['Forest Creek', 'Larimer', line([-105.85, 40.9], [-105.75, 40.9])],
  // all of it in the forest, and most of it in the wilderness too
  ['Border Creek', 'Larimer', {type: 'MultiLineString', coordinates: [[[-106.15, 40.7], [-106.05, 40.7]], [[-106.05, 40.7], [-105.95, 40.7]]]}],
  // half in the river corridor and the forest, half in the corridor alone
  ['Corridor Creek', 'Larimer', line([-105.35, 40.675], [-105.25, 40.675])],
  ...['Alamosa', 'Conejos', 'Costilla', 'Hinsdale', 'Mineral', 'Rio Grande', 'San Juan'].map((c, i) => ['Rio Grande River', c, line([-103.9 + i / 100, 39.2], [-103.8 + i / 100, 39.2])])
].map(([Search_Nam, COUNTYNAME, g], i) => ({p: {OBJECTID_1: 100 + i, Search_Nam, COUNTYNAME, Shape_Length: 1}, g}));
const LAKES = [
  ['Rawah Lake Number 1', 'Larimer', pond(-105.9527, 40.6965)], ['Rawah Lake Number 2', 'Larimer', pond(-105.9516, 40.6922)],
  ['Bellaire Lake', 'Larimer', pond(-105.6184, 40.772)], ['Horsetooth Reservoir', 'Larimer', pond(-105.165, 40.55, 0.01)],
  // private land inside the forest
  ['Inholding Lake', 'Larimer', pond(-105.5, 40.72)],
  // a CPW property inside the forest
  ['Forest Lake', 'Larimer', pond(-105.42, 40.92)],
  // a U around a private peninsula: its centroid is on that land, outside the forest, and its wider arm is in the forest
  ['Horseshoe Lake', 'Larimer', {type: 'Polygon', coordinates: [[[-105.33, 40.85], [-105.25, 40.85], [-105.25, 40.9], [-105.26, 40.9], [-105.26, 40.86], [-105.3, 40.86], [-105.3, 40.9], [-105.33, 40.9], [-105.33, 40.85]]]}],
  ['Comanche Lake', 'Pueblo', pond(-104.6, 38.2)],
  ...[1, 2, 3, 4, 5, 6].map(i => [`Rio Grande Pond ${i}`, 'Rio Grande', pond(-103.5 + i / 100, 39.3)])
].map(([Search_Name, COUNTYNAME, g], i) => ({p: {OBJECTID: 3000 + i, Search_Name, COUNTYNAME, Shape_Length: 1, Shape_Area: 1}, g}));

// ---------- just enough SQL for the page's where clauses: AND, OR, =, IN, [NOT] LIKE, UPPER(field), quoted strings; a null matches nothing ----------
function matcher(where) {
  const tok = where.match(/'(?:[^']|'')*'|[A-Za-z_]\w*|[(),=]|\S/g) || [];
  let i = 0;
  const next = w => { if (String(tok[i]).toUpperCase() !== w) throw new Error(`expected ${w} at ${tok.slice(i, i + 4).join(' ')} in ${where}`); i++; };
  const is = w => String(tok[i]).toUpperCase() === w;
  const str = () => { const s = tok[i++]; if (!/^'/.test(s || '')) throw new Error(`expected a string, got ${s}`); return s.slice(1, -1).replace(/''/g, "'"); };
  const or = () => { const a = [and()]; while (is('OR')) { i++; a.push(and()); } return p => a.some(f => f(p)); };
  const and = () => { const a = [term()]; while (is('AND')) { i++; a.push(term()); } return p => a.every(f => f(p)); };
  function term() {
    if (is('(')) { i++; const f = or(); next(')'); return f; }
    let up = false;
    if (is('UPPER')) { up = true; i++; next('('); }
    const f = tok[i++];
    if (up) next(')');
    const val = p => { if (!(f in p)) throw new Error(`no field ${f}`); return p[f] == null ? null : up ? String(p[f]).toUpperCase() : String(p[f]); };
    if (is('=')) { i++; const s = str(); return p => val(p) === s; }
    if (is('IN')) { i++; next('('); const l = [str()]; while (is(',')) { i++; l.push(str()); } next(')'); return p => l.includes(val(p)); }
    const not = is('NOT');
    if (not) i++;
    next('LIKE');
    const re = new RegExp(`^${str().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.')}$`);
    return p => { const v = val(p); return v != null && re.test(v) !== not; };
  }
  const f = or();
  if (i < tok.length) throw new Error(`left over: ${tok.slice(i).join(' ')}`);
  return f;
}
const ringIn = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
// the real service knows a hole from a polygon, whatever its GeoJSON says
const holds = (g, p) => (g.type === 'Polygon' ? g.coordinates : g.coordinates.flat(1)).filter(r => ringIn(p, r)).length % 2 === 1;

const CITE = 'U.S. Geological Survey (USGS) Gap Analysis Project (GAP), 2025, Protected Areas Database of the United States (PAD-US) 4.1: U.S. Geological Survey data release, https://doi.org/10.5066/P96WBCHS';
const BUSY = {error: {code: 429, message: 'Unable to perform operation. Too many large geometry non-cacheable requests.', details: ['API calls for large geometry quota exceeded (61)! maximum allowed (60) per Minute']}};

// down: {padus, cpwland, waters, shapes} fail; busy: {left: n}, the next n PAD-US queries answer 429, as the service does past 60 a minute
function answer(url, body, {down = {}, busy} = {}) {
  const u = new URL(url), q = new URLSearchParams(u.search);
  for (const [k, v] of new URLSearchParams(body || '')) q.set(k, v);
  const json = b => ({status: 200, body: b}), fail = () => ({status: 500, body: {error: 'down'}});
  let list, m;
  if (/\/Manager_Name_PADUS\/FeatureServer\/0(\/query)?$/.test(u.pathname)) {
    if (down.padus) return fail();
    if (!/query$/.test(u.pathname)) return json({name: 'PADUS4_1ManagerName', copyrightText: CITE});
    if (busy && busy.left > 0) { busy.left--; return json(BUSY); }
    list = PADUS;
  } else if (/\/LandAccess2025\/MapServer\/0\/query$/.test(u.pathname) && q.has('where')) {
    if (down.cpwland) return fail();
    list = CPW;
  } else if ((m = /\/NonDisplay2025\/MapServer\/(10|11)\/query$/.exec(u.pathname))) {
    if (q.has('objectIds') ? down.shapes : down.waters) return fail();
    list = m[1] === '10' ? STREAMS : LAKES;
  } else return null;
  if (q.has('where')) list = list.filter(x => matcher(q.get('where'))(x.p));
  if (q.has('objectIds')) { const ids = q.get('objectIds').split(',').map(Number); list = list.filter(x => ids.includes(x.p.OBJECTID || x.p.OBJECTID_1)); }
  if (q.has('geometry')) {
    if (q.get('geometryType') !== 'esriGeometryMultipoint') throw new Error('the page asks with one multipoint, not a call for each point');
    const {points} = JSON.parse(q.get('geometry'));
    list = list.filter(x => points.some(p => holds(x.g, p)));
  }
  const out = q.get('outFields'), pick = p => out === '*' ? {...p} : Object.fromEntries(out.split(',').map(f => { if (!(f in p)) throw new Error(`no field ${f}`); return [f, p[f]]; }));
  if (q.get('f') === 'json') return json({features: list.map(x => ({attributes: pick(x.p)}))});
  return json({type: 'FeatureCollection', features: list.map((x, i) => ({type: 'Feature', id: i + 1, geometry: q.get('returnGeometry') === 'false' ? null : x.g, properties: pick(x.p)}))});
}
module.exports = {answer, PADUS, CPW, STREAMS, LAKES};

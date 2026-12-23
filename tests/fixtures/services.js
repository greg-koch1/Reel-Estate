// Stand-in answers from every service Reel Estate's statewide data comes from, for the offline tests (data.test.js, prebuilt.test.js and
// snow.test.js). make(now) returns respond(url, body), which gives {status, body} for a known service and null for anything else; body is a
// POST's form. Times are
// relative to now and DWR's are Colorado clock times, as DWR sends them, so run browsers with timezoneId America/Denver.
// PAD-US, CPW's properties and its lists of waters are in lands.js, and CPW's special regulations in regs.js (opts.regs). make(now, {gibs: true}) also answers NASA GIBS snow tiles, as {status, bin} with the file's bytes (see gibs.js).
// The two lists of more trailheads answer with none unless make(now, {th: true}) asks for some (FSTH and USTH).
const gibs = require('./gibs.js'), lands = require('./lands.js'), regs = require('./regs.js');
const M = 6e4, H = 36e5, DAY = 864e5;
const denParts = ms => Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'})
  .formatToParts(new Date(ms)).map(x => [x.type, x.value]));
const denLocal = ms => { const p = denParts(ms); return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`; };
const denIso = ms => {
  const p = denParts(ms), off = Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(ms / 1000) * 1000) / M), a = Math.abs(off);
  return `${denLocal(ms)}${off < 0 ? '-' : '+'}${String(Math.floor(a / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`;
};
const iso = ms => new Date(ms).toISOString().replace('.000Z', '+00:00');
const pt = (x, y) => ({type: 'Point', coordinates: [x, y]});
const sq = (x, y, r) => ({type: 'Polygon', coordinates: [[[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r], [x - r, y - r]]]});
const fcol = (feats, extra) => Object.assign({type: 'FeatureCollection', features: feats.map((f, i) => ({type: 'Feature', id: i + 1, geometry: f.g, properties: f.p || {}}))}, extra || {});

// fishing closures and invasive species, the same records layers.test.js uses
function closures(now) {
  const fut = new Date(now + 10 * DAY), FUTURE = `${fut.getMonth() + 1}/${fut.getDate()}/${String(fut.getFullYear()).slice(2)}`;
  return {
    0: [{g: pt(-106.004, 38.5435), p: {Water: 'Sands Lake', Location: 'Sands Lake SWA', Dates: '10/30/26 - current', Type: 'Fish Salvage', URL: 'https://cpw.state.co.us/news/10302026/public-fish-salvage-begins-sands-lake-state-wildlife-area-salida',
      Reason: 'Size, bag, and possession limits are suspended until\r\nthis emergency public salvage is lifted.', End_: null}}],
    1: [
      {g: pt(-105.30, 39.30), p: {Water: 'South Platte River', Location: 'Cheesman Dam to Deckers', Dates: '10/2/2025 - current', Type: 'Mandatory', URL: 'https://cpw.state.co.us/news/example', Reason: 'CPW Fishing Closure', CPW: 'Yes', End_: null}},
      {g: pt(-105.31, 39.31), p: {Water: 'Antero Reservoir', Location: null, Dates: '5/13/2026 - current', Type: 'Mandatory', URL: 'https://www.denverwater.org/tap/antero', Reason: 'Denver Water Recreational Closure', CPW: 'No', End_: null, Lake: 1}},
      {g: pt(-106.9, 38.5), p: {Water: 'Tomichi Creek', Location: 'Sargents down', Dates: '7/10/26 - 9/30/26', Type: 'Voluntary', End_: null}},
      {g: pt(-102.56, 37.63), p: {Water: null, Location: null, Dates: null, Type: 'Mandatory', End_: null, Lake: 1}},
      {g: pt(-106.0, 39.6), p: {Water: 'Blue RIver ', Location: 'Below Dillon SWA', Dates: `${FUTURE} - current`, Type: 'Voluntary', Reason: 'Voluntary fishing closure is in effect daily, noon to midnight', End_: null}}],
    2: [
      {g: {type: 'LineString', coordinates: [[-105.32, 39.28], [-105.28, 39.32]]}, p: {Water: 'South Platte River', Location: 'Cheesman Dam to Deckers', Dates: '10/2/25 - current', Type: 'Mandatory', URL: 'https://cpw.state.co.us/news/example', Reason: 'CPW Fishing Closure', End_: null}},
      {g: {type: 'LineString', coordinates: [[-107.3, 39.55], [-107.2, 39.57]]}, p: {Water: 'Colorado River', Location: 'Glenwood to Rifle', Dates: '7/17/26 - current', Type: 'Voluntary', Reason: 'Voluntary fishing closure is in effect daily, noon to midnight', End_: null}},
      {g: {type: 'LineString', coordinates: [[-107.9, 40.0], [-107.8, 40.05]]}, p: {Water: 'White River', Location: 'Forks to CR 5', Dates: '7/25/26 - 9/19/26', Type: 'Voluntary', End_: null}},
      {g: {type: 'LineString', coordinates: [[-106.6, 39.6], [-106.5, 39.62]]}, p: {Water: 'Eagle River', Location: 'Wolcott down', Dates: '7/17/26 - current', Type: 'Voluntary', End_: 1}}]
  };
}
const ANS = [
  {g: pt(-105.295, 39.305), p: {WaterBody: 'SOUTH PLATTE RIVER #9C', CommonName: 'New Zealand mudsnail', Year: 2020}},
  {g: pt(-105.295, 39.305), p: {WaterBody: 'SOUTH PLATTE RIVER #9C', CommonName: 'New Zealand mudsnail', Year: 2018}},
  {g: pt(-105.295, 39.305), p: {WaterBody: 'SOUTH PLATTE RIVER #9C', CommonName: 'Eurasian watermilfoil', Year: 2021}},
  {g: pt(-108.5, 39.06), p: {WaterBody: 'COLORADO RIVER #1', CommonName: 'Zebra mussel', Year: 2025}},
  {g: pt(-105.0, 40.0), p: {WaterBody: 'BOULDER CREEK #1A', CommonName: 'Rusty crayfish', Year: 2014}},
  {g: null, p: {WaterBody: 'POUDRE RIVER', CommonName: 'New Zealand mudsnail', Year: 2023}}
];
const WASH = [
  {g: pt(-105.22, 39.25), p: {Station_Na: ' Deckers Fly Shop', Website: ' https://example.com/flyshop', Address: '1 River Rd, Deckers, CO', Type: 'Retailer', Station_Type: 'Wader Station'}},
  {g: pt(-105.5, 39.0), p: {Station_Na: 'Lake launch', Website: null, Address: null, Type: 'County', Station_Type: 'Non-Motorized Boat Cleaning Station'}}
];

// USGS Geographic Names: places stored as several points (Vail's parts; points along a gulch); the landforms come in two pages
const mp = pts => ({type: 'MultiPoint', coordinates: pts});
const GNIS = {
  1: [{g: mp([[-106.36, 39.64], [-106.43, 39.62], [-106.40, 39.64]]), p: {gaz_name: 'Town of Vail'}}, {g: mp([[-107.88, 37.28]]), p: {gaz_name: 'Durango High School District'}},
    {g: mp([[-104.99, 39.74]]), p: {gaz_name: 'City and County of Denver'}}],
  2: [{g: mp([[-106.59, 39.64], [-106.60, 39.65]]), p: {gaz_name: 'Edwards Census Designated Place'}}],
  3: [{g: mp([[-106.37, 39.64]]), p: {gaz_name: 'Vail'}}, {g: mp([[-106.43, 39.59]]), p: {gaz_name: 'Minturn'}}],
  5: [[{g: mp([[-106.2506, 38.6256], [-106.2487, 38.6263], [-106.2531, 38.6247], [-106.2509, 38.6255]]), p: {gaz_name: 'Tabeguache Peak', gaz_featureclass: 'Summit'}},
    // a bent gulch: its middle point is on the gulch, the average of its points is not
    {g: mp([[-105.50, 40.00], [-105.48, 40.02], [-105.46, 40.00]]), p: {gaz_name: 'Dry Gulch', gaz_featureclass: 'Valley'}}],
    [{g: mp([[-105.482, 40.018]]), p: {gaz_name: 'Dry Gulch', gaz_featureclass: 'Valley'}}, {g: mp([[-107.0, 38.0], [-107.01, 38.01]]), p: {gaz_name: 'Dry Gulch', gaz_featureclass: 'Valley'}},
      {g: mp([[-106.30, 39.80], [-106.20, 39.70]]), p: {gaz_name: 'Gore Range', gaz_featureclass: 'Range'}}]]
};

function make(now = Date.now(), opts = {}) {
  const at = ago => Math.floor((now - ago) / M) * M;
  // ---- gauges ----
  const U = {
    'USGS-06752000': {ll: [-105.2242, 40.6644], t: at(20 * M), v: '55.0', name: 'CACHE LA POUDRE RIV AT MO OF CN, NR FT COLLINS, CO', tempC: '4.5', v24: '45', p: ['20', '25', '35', '45', '60', '90', '120'], n: 140},
    'USGS-06751490': {ll: [-105.251667, 40.7875], t: at(30 * M), v: '0.90', name: 'NORTH FORK CACHE LA POUDRE RIVER AT LIVERMORE, CO', tempC: '50', v24: '0.92', p: ['1.5', '2', '3', '5', '8', '12', '20'], n: 40},
    'USGS-09010500': {ll: [-105.8656, 40.3258], t: at(3 * DAY), v: '12', name: 'COLORADO RIVER BELOW BAKER GULCH NR GRAND LAKE, CO'},
    'USGS-06746095': {ll: [-105.8636, 40.5631], t: at(15 * M), v: null, name: 'JOE WRIGHT CREEK ABOVE JOE WRIGHT RESERVOIR, CO'},
    'USGS-06741510': {ll: [-105.1764, 40.3786], t: at(15 * M), v: '30', name: 'BIG THOMPSON RIVER AT LOVELAND, CO', v24: '29'}
  };
  const STATS_P = ['5', '10', '25', '50', '75', '90', '95'];
  const statsFor = {'USGS-06752000': U['USGS-06752000'], 'USGS-06751490': U['USGS-06751490'], 'USGS-06754000': {p: ['10', '15', '25', '40', '70', '100', '150'], n: 90}};
  const D = [
    {abbrev: 'CLAFTCCO', stationName: 'CACHE LA POUDRE AT CANYON MOUTH NEAR FORT COLLINS', stationType: 'Stream Gage', waterSource: 'CACHE LA POUDRE RIVER', usgsStationId: '06752000', latitude: 40.6644, longitude: -105.2242, measValue: 54.1, measDateTime: denIso(at(15 * M)), stage: 2.3},
    {abbrev: 'JWCCHACO', stationName: 'JOE WRIGHT CREEK BELOW CHAMBERS LAKE ', stationType: 'Stream Gage', waterSource: 'JOE WRIGHT CREEK', usgsStationId: null, latitude: 40.6131, longitude: -105.8569, measValue: 16, measDateTime: denIso(at(14 * M)), stage: 1.5, v24: 20, tempC: 3.0},
    {abbrev: 'PLAKERCO', stationName: 'SOUTH PLATTE RIVER NEAR KERSEY', stationType: 'Stream Gage', waterSource: 'SOUTH PLATTE RIVER', usgsStationId: '06754000', latitude: 40.4119, longitude: -104.5636, measValue: 110, measDateTime: denIso(at(30 * M)), stage: 4.1, v24: 104},
    {abbrev: 'DIVERT01', stationName: 'SOME DITCH HEADGATE', stationType: 'Diversion Structure', waterSource: 'CACHE LA POUDRE RIVER', usgsStationId: null, latitude: 40.6, longitude: -105.1, measValue: 30, measDateTime: denIso(at(10 * M)), stage: null},
    {abbrev: 'OLDGAGCO', stationName: 'OLD GAGE NEAR NOWHERE', stationType: 'Stream Gage', waterSource: 'NOWHERE CREEK', usgsStationId: null, latitude: 40.2, longitude: -105.9, measValue: 3, measDateTime: denIso(at(2 * DAY)), stage: null},
    {abbrev: 'NULGAGCO', stationName: 'QUIET GAGE', stationType: 'Stream Gage', waterSource: 'QUIET CREEK', usgsStationId: null, latitude: 40.25, longitude: -105.95, measValue: null, measDateTime: denIso(at(20 * M)), stage: null}
  ].map(r => Object.assign({moreInformation: `https://dwr.state.co.us/Tools/Stations/${r.abbrev}`, parameter: 'DISCHRG', units: 'CFS', flagA: 'O', flagB: null}, r));
  const NWPS = [
    {lid: 'FTDC2', name: 'Cache la Poudre River at Canyon Mouth near Fort Collins', latitude: 40.6644, longitude: -105.2242, pedts: {forecast: 'QRIFF', observed: 'HGIRG'}},
    {lid: 'FOSC2', name: 'Fossil Creek (CO) at Fort Collins', latitude: 40.512222, longitude: -105.0775, pedts: {forecast: '', observed: 'HGIRR'}},
    {lid: 'NOWHERE', name: 'Missing coordinates'}
  ];
  // ---- SNOTEL ----
  const day = k => { const p = denParts(now - k * DAY); return `${p.year}-${p.month}-${p.day}`; };
  const SNOTEL = [
    {stationTriplet: '551:CO:SNTL', stationId: '551', name: 'Joe Wright', latitude: 40.53, longitude: -105.89, elevation: 10120, wteq: [[7, 3.0, 5.0], [1, 3.5, 5.8]], snwd: 14},
    {stationTriplet: '335:CO:SNTL', stationId: '335', name: 'Berthoud Summit', latitude: 39.80364, longitude: -105.77786, elevation: 11300, wteq: [[2, 1.9, 4], [1, 2.4, 4]], snwd: 13},
    {stationTriplet: '1033:CO:SNTL', stationId: '1033', name: 'Lowland Station', latitude: 40.6, longitude: -105.6, elevation: 8000, wteq: [[1, 0, 0]]}
  ];
  // ---- trailheads and campgrounds, burn scars, cutthroat dots, spots, Gold Medal ----
  const REC1 = [
    {g: pt(-105.8037, 40.6268), p: {recareaname: 'BIG SOUTH TRAILHEAD', markeractivity: 'Trailhead', markeractivitygroup: 'Hiking', recareaurl: 'https://www.fs.usda.gov/recarea/arp/recarea/?recid=35112', openstatus: 'open', open_season_start: null, open_season_end: null, forestname: 'ARAPAHO AND ROOSEVELT NATIONAL FORESTS'}},
    {g: pt(-105.8016, 40.6304), p: {recareaname: 'BIG SOUTH CAMPGROUND', markeractivity: 'Campground Camping', recareaurl: 'https://www.fs.usda.gov/recarea/arp/recarea/?recid=35113', openstatus: 'closed', open_season_start: Date.UTC(2026, 4, 15), open_season_end: Date.UTC(2026, 9, 1), forestname: 'Arapaho and Roosevelt National Forests'}}
  ];
  const REC2 = [
    {g: pt(-105.33, 40.6865), p: {recareaname: 'POUDRE PARK PICNIC AREA', markeractivity: 'Fishing', openstatus: 'open', forestname: 'Arapaho and Roosevelt National Forests'}},
    {g: pt(-105.6, 40.7), p: {recareaname: 'SNOWMOBILE STAGING', markeractivity: 'Snowmobiling', openstatus: 'open'}},
    {g: pt(-105.8037, 40.6268), p: {recareaname: 'BIG SOUTH TRAILHEAD', markeractivity: 'Trailhead', openstatus: 'open'}}
  ];
  const CAMP = [
    {g: pt(-105.18, 40.59), p: {Name: 'TIMBER CAMPGROUND', CGPropertyName: 'Lory State Park', URL1: 'https://cpw.state.co.us/placestogo/parks/Lory', Type: 'Campground', Manager: 'CPW', CGNumSites: 6, CGReservable: 'Yes', Display: 'Y'}},
    {g: pt(-105.7, 40.65), p: {Name: 'Forest camp', Manager: 'USFS', Display: 'Y'}},
    {g: pt(-105.2, 40.5), p: {Name: 'Hidden camp', Manager: 'CPW', Display: 'N'}}
  ];
  // more trailheads, about 111 m to each 0.001° of latitude: the Forest Service's site inventory, then USGS's list
  const fsTh = (x, y, name, o = {}) => ({g: pt(x, y), p: {public_site_name: name, site_name: 'X', site_type: 'TRAILHEAD', seasonal_operational_status: 'OPEN', open_season: null, usda_portal_url: null, ...o}});
  const FSTH = opts.th ? [
    fsTh(-105.8037, 40.6273, 'Big South Trailhead (#944)'), // 56 m from the one on the current list
    fsTh(-105.8037, 40.6300, 'BIG SOUTH TH'), // 356 m from it, the same name
    fsTh(-105.8037, 40.6240, 'Peterson Lake Trailhead'), // 311 m from it, another name
    fsTh(-105.2833, 40.695, 'Greyrock Trailhead (#946)/Greyrock Meado', {seasonal_operational_status: 'OPEN WITH REDUCED SERVICES', open_season: 'Mid-June ', usda_portal_url: 'https://www.fs.usda.gov/r02/arp/recreation/greyrock-trailhead'}),
    fsTh(-105.6975, 40.6497, null, {site_name: 'BROWNS LAKE', open_season: 'Open year-round ', usda_portal_url: 'javascript:alert(1)'}),
    fsTh(-105.5, 40.5, ' ', {site_name: 'Unnamed'})
  ] : [];
  const usTh = (x, y, NAME, by) => ({g: pt(x, y), p: {NAME, SOURCE_ORIGINATOR: by}});
  const USTH = opts.th ? [
    usTh(-105.2836, 40.6955, 'Greyrock TH', 'Department of the Interior, Bureau of Land Management'), // the Forest Service's, listed again
    usTh(-105.6455, 40.3125, 'Bear Lake TH', 'Department of the Interior, National Park Service, Intermountain Region'),
    usTh(-108.7, 39.325, 'MAJOR CREEK Trailhead', 'Department of the Interior, Bureau of Land Management'),
    usTh(-105.1, 39.8, 'M 59 River Trail', 'U.S. Geological Survey'),
    usTh(-105.2, 39.9, 'Refuge Loop Trailhead', 'U.S. Fish and Wildlife Service - Transportation Program')
  ] : [];
  const FIRE_H = [
    {g: sq(-105.35, 40.62, 0.08), p: {INCIDENT: 'HIGH PARK', FIRE_YEAR_INT: 2012, GIS_ACRES: 87415}},
    {g: sq(-105.82, 40.62, 0.12), p: {INCIDENT: 'CAMERON PEAK', FIRE_YEAR_INT: 2020, GIS_ACRES: 200000}}
  ];
  const FIRE_N = [
    {g: sq(-105.82, 40.62, 0.13), p: {poly_IncidentName: 'Cameron Peak', poly_GISAcres: 208913, attr_FireDiscoveryDateTime: Date.UTC(2020, 7, 13, 18), attr_IncidentTypeCategory: 'WF'}},
    {g: sq(-105.2, 40.45, 0.03), p: {poly_IncidentName: 'Alexander Mountain', poly_GISAcres: 9668, attr_FireDiscoveryDateTime: Date.UTC(2024, 6, 29, 20), attr_IncidentTypeCategory: 'WF'}},
    {g: sq(-105.5, 40.3, 0.02), p: {poly_IncidentName: 'Pile burn', poly_GISAcres: 400, attr_FireDiscoveryDateTime: Date.UTC(2025, 2, 1), attr_IncidentTypeCategory: 'RX'}}
  ];
  const SPOTS = [
    {g: pt(-105.80412345678, 40.62751234567), p: {DOW_NAME: 'CACHE LA POUDRE RIVER', FA_NAME: 'Big South access', PROP_NAME: 'Roosevelt National Forest', ELEV_FT: 8440, STOCKED: 'No', LOC_TYPE: 'Stream', OPP_FAMILY: 'Y', OPP_RUSTIC: 'Y', OPP_ICE: 'N', BOATING: 'none',
      SURVEY_URL: 'https://cpw.state.co.us/survey/poudre', PROP_URL: null, COUNTYNAME: 'Larimer', ACCESS_EASE: 'moderate', FISH_PRESSURE: 'low', HANDI_PIER: 'N', WATERCODE: 12345, UNI_ID: 4321}},
    {g: pt(-105.88, 40.54), p: {DOW_NAME: 'JOE WRIGHT RESERVOIR', FA_NAME: 'This field purposely left blank', PROP_NAME: null, ELEV_FT: 10100, STOCKED: 'Cutthroat, grayling', LOC_TYPE: 'Lake', OPP_FAMILY: 'N', OPP_RUSTIC: 'Y', OPP_ICE: 'Y', BOATING: 'electric',
      SURVEY_URL: null, PROP_URL: null, COUNTYNAME: 'Larimer', ACCESS_EASE: 'unsure', FISH_PRESSURE: 'moderate', HANDI_PIER: 'Y', WATERCODE: 2345, UNI_ID: 5432}},
    {g: sq(-105.5, 40.5, 0.01), p: {DOW_NAME: 'A POLYGON SPOT'}}
  ];
  const GOLD = {34: [{g: {type: 'LineString', coordinates: [[-105.5, 40.68], [-105.4, 40.69]]}, p: {WATERNAME: 'Cache la Poudre River', Gold_Medal_Stretch: 'Pingree Park Road bridge downstream to Hewlett Gulch'}}],
    35: [{g: sq(-105.88, 40.54, 0.01), p: {NAME: 'Joe Wright Reservoir', DOW_NAME: 'JOE WRIGHT RESERVOIR'}}]};
  const CLOS = closures(now), regsAsked = {};

  const json = body => ({status: 200, body});
  const fail = () => ({status: 500, body: {error: 'down'}});
  const down = opts.down || {};
  return function respond(url, body) {
    const u = decodeURIComponent(url);
    let m;
    if (opts.override) { const o = opts.override(u, {U, D, SNOTEL, json, fail}); if (o) return o; }
    if ((m = lands.answer(url, body, {down, busy: opts.busy, extra: opts.extra, page: opts.page}))) return m;
    if ((m = regs.answer(url, opts.regs || {}, regsAsked))) return m;
    if (opts.gibs && /gibs\.earthdata\.nasa\.gov/.test(u)) return gibs.answer(u, now, down);
    // USGS water data
    if (/api\.waterdata\.usgs\.gov\/ogcapi\/v[01]\/collections\/latest-continuous\/items/.test(u)) {
      if (down.usgs) return fail();
      if ((m = /monitoring_location_id=(USGS-\d+)/.exec(u))) return json({type: 'FeatureCollection', features: [
        {type: 'Feature', geometry: pt(...U[m[1]].ll), properties: {monitoring_location_id: m[1], parameter_code: '00065', time: iso(at(20 * M)), value: '2.31'}},
        {type: 'Feature', geometry: pt(...U[m[1]].ll), properties: {monitoring_location_id: m[1], parameter_code: '00060', time: iso(U[m[1]].t), value: U[m[1]].v}}]});
      if (/parameter_code=00010/.test(u)) return json({type: 'FeatureCollection', features: Object.entries(U).filter(([, g]) => g.tempC).map(([id, g]) => ({type: 'Feature', geometry: pt(...g.ll), properties: {monitoring_location_id: id, parameter_code: '00010', time: iso(at(25 * M)), value: g.tempC}}))});
      const feats = Object.entries(U).map(([id, g]) => ({type: 'Feature', geometry: pt(...g.ll), properties: {monitoring_location_id: id, parameter_code: '00060', time: iso(g.t), value: g.v}}));
      feats.push({type: 'Feature', geometry: pt(...U['USGS-06752000'].ll), properties: {monitoring_location_id: 'USGS-06752000', parameter_code: '00060', time: iso(at(80 * M)), value: '40.0'}});
      return json({type: 'FeatureCollection', features: feats});
    }
    if (/api\.waterdata\.usgs\.gov\/ogcapi\/v[01]\/collections\/monitoring-locations\/items/.test(u)) {
      if (down.names) return fail();
      if ((m = /items\/(USGS-\d+)/.exec(u))) return json({type: 'Feature', id: m[1], properties: {monitoring_location_name: U[m[1]].name}});
      const ids = (/[?&]id=([^&]+)/.exec(u) || [])[1].split(',');
      return json({type: 'FeatureCollection', features: ids.filter(id => U[id]).map(id => ({type: 'Feature', id, properties: {monitoring_location_name: U[id].name}}))});
    }
    if (/api\.waterdata\.usgs\.gov\/ogcapi\/v[01]\/collections\/continuous\/items/.test(u)) {
      if (down.trends) return fail();
      if ((m = /monitoring_location_id=(USGS-\d+)/.exec(u))) {
        // the gauge card's last 7 days, one reading an hour
        const g = U[m[1]], pts = [];
        for (let t = at(7 * DAY); t <= g.t; t += H) pts.push({type: 'Feature', geometry: null, properties: {time: iso(t), value: String(40 + Math.round(15 * (t - (now - 7 * DAY)) / (7 * DAY)))}});
        return json({type: 'FeatureCollection', features: pts});
      }
      return json({type: 'FeatureCollection', features: Object.entries(U).filter(([, g]) => g.v24).map(([id, g]) => ({type: 'Feature', geometry: null, properties: {monitoring_location_id: id, time: iso(g.t - DAY + 5 * M), value: g.v24}}))});
    }
    if (/api\.waterdata\.usgs\.gov\/statistics\/v0\/observationNormals/.test(u)) {
      if (down.stats) return fail();
      const ids = [...u.matchAll(/monitoring_location_id=(USGS-\d+)/g)].map(x => x[1]).filter(id => statsFor[id]);
      const mmdd = /start_date=(\d\d-\d\d)/.exec(u)[1];
      const feat = id => ({type: 'Feature', id, properties: {monitoring_location_id: id, data: [{parameter_code: '00060', values: [{computation: 'percentile', time_of_year_type: 'day_of_year', time_of_year: mmdd, percentiles: STATS_P, values: statsFor[id].p, sample_count: statsFor[id].n}]}]}});
      // the last site comes on a second page, to exercise USGS's next tokens
      if (/next_token=page2/.test(u)) return json({type: 'FeatureCollection', features: ids.slice(-1).map(feat), next: null});
      return json({type: 'FeatureCollection', features: ids.slice(0, -1).map(feat), next: ids.length > 1 ? 'page2' : null});
    }
    // Colorado DWR
    if (/dwr\.state\.co\.us\/Rest\/GET\/api\/v2\/telemetrystations\/telemetrystation\//.test(u)) return down.dwr ? fail() : json({ResultCount: D.length, ResultList: D.map(r => { const o = Object.assign({}, r); delete o.v24; delete o.tempC; return o; })});
    if (/telemetrytimeseriesraw/.test(u)) {
      if (down.dwr) return fail();
      const abbrevs = /abbrev=([^&]+)/.exec(u)[1].split(',');
      const list = /parameter=DISCHRG/.test(u)
        ? D.filter(r => r.v24 != null && abbrevs.includes(r.abbrev)).map(r => ({abbrev: r.abbrev, parameter: 'DISCHRG', measDateTime: denLocal(Date.parse(r.measDateTime) - DAY + 10 * M), measValue: r.v24, measUnit: 'cfs'}))
        : D.filter(r => r.tempC != null && abbrevs.includes(r.abbrev)).map(r => ({abbrev: r.abbrev, parameter: 'WATTEMP', measDateTime: denLocal(at(40 * M)), measValue: r.tempC, measUnit: 'degC'}));
      // DWR answers 404 when nothing matches
      return list.length ? json({ResultCount: list.length, ResultList: list}) : {status: 404, body: {Message: 'No records'}};
    }
    if (/telemetrytimeserieshour/.test(u)) {
      const r = D.find(x => x.abbrev === /abbrev=([^&]+)/.exec(u)[1]), list = [];
      for (let t = at(7 * DAY); t <= now; t += H) list.push({abbrev: r.abbrev, measDate: denLocal(Math.floor(t / H) * H), measValue: r.measValue + Math.round(4 * Math.sin(t / DAY * Math.PI))});
      return json({ResultCount: list.length, ResultList: list});
    }
    // NOAA river forecasts
    if (/api\.water\.noaa\.gov\/nwps\/v1\/gauges\?/.test(u)) return down.nwps ? fail() : json({gauges: NWPS});
    if ((m = /api\.water\.noaa\.gov\/nwps\/v1\/gauges\/(\w+)\/stageflow\/forecast/.exec(u))) return json({issuedTime: iso(at(2 * H)), secondaryUnits: 'kcfs', data: [{validTime: iso(at(-6 * H)), secondary: 0.06}, {validTime: iso(at(-30 * H)), secondary: 0.08}, {validTime: iso(at(-54 * H)), secondary: 0.05}]});
    // NRCS SNOTEL
    if (/wcc\.sc\.egov\.usda\.gov\/awdbRestApi\/services\/v1\/stations/.test(u)) return down.snotel ? fail() : json(SNOTEL.map(s => ({stationTriplet: s.stationTriplet, stationId: s.stationId, name: s.name, latitude: s.latitude, longitude: s.longitude, elevation: s.elevation, networkCode: 'SNTL'})));
    if (/wcc\.sc\.egov\.usda\.gov\/awdbRestApi\/services\/v1\/data/.test(u)) return down.snotel ? fail() : json(SNOTEL.map(s => ({stationTriplet: s.stationTriplet, data: [
      {stationElement: {elementCode: 'WTEQ'}, values: s.wteq.map(([k, value, median]) => ({date: day(k), value, median}))},
      ...(s.snwd != null ? [{stationElement: {elementCode: 'SNWD'}, values: [{date: day(1), value: s.snwd}]}] : [])]})));
    // Forest Service recreation sites (two pages) and CPW campgrounds
    if (/EDW_RecreationOpportunities_01\/MapServer\/0\/query/.test(u)) return down.rec ? fail() : /resultOffset=2/.test(u) ? json(fcol(REC2)) : json(fcol(REC1, {exceededTransferLimit: true}));
    if (/BaseData2025\/MapServer\/5\/query/.test(u)) return down.camp ? fail() : json(fcol(CAMP));
    // more trailheads: only for the questions the page asks, so a changed filter shows up here
    if (/EDW_RecInfraRecreationSites_02\/MapServer\/0\/query/.test(u)) return down.fsth ? fail() : /where=site_type='TRAILHEAD'&/.test(u) ? json(fcol(FSTH)) : null;
    if (/structures\/MapServer\/61\/query/.test(u)) return down.usth ? fail() : /where=source_originator <> 'USDA, Forest Service'&/.test(u) ? json(fcol(USTH)) : null;
    // fire perimeters
    if (/InterAgencyFirePerimeterHistory_All_Years_View\/FeatureServer\/0\/query/.test(u)) return down.fire ? fail() : json(fcol(FIRE_H));
    if (/WFIGS_Interagency_Perimeters\/FeatureServer\/0\/query/.test(u)) return down.fire ? fail() : json(fcol(FIRE_N));
    // cutthroat habitat dots
    if (/CPWHPHAquaticData\/FeatureServer\/0\/query/.test(u) && /returnCentroid=true/.test(u)) return json({features: [{attributes: {OBJECTID: 1}, centroid: {x: -105.851234567, y: 40.601234567}}, {attributes: {OBJECTID: 2}, centroid: {x: -105.9, y: 40.7}}, {attributes: {OBJECTID: 3}}]});
    // CPW spots and Gold Medal waters
    if (/NonDisplay2025\/MapServer\/0\/query/.test(u)) return down.spots ? fail() : json(fcol(SPOTS));
    if ((m = /FishingInfo2025\/MapServer\/(34|35)\/query/.exec(u))) return json(fcol(GOLD[m[1]]));
    // fishing closures and invasive species
    if (/Drought_Related_Fishing_Regulations\/FeatureServer\/layers/.test(u)) return json({layers: [0, 1, 2].map(id => ({id, editingInfo: {dataLastEditDate: Date.UTC(2026, 9, 30, 22, 38) + id}}))});
    if ((m = /Drought_Related_Fishing_Regulations\/FeatureServer\/(\d)\/query/.exec(u))) return down.closures ? fail() : json(fcol(CLOS[m[1]]));
    if (/ANS_MasterList_OnePer_Prohibited_3\/FeatureServer\/0\/query/.test(u)) return json(fcol(ANS));
    if (/ANS_MasterList_OnePer_Prohibited_3\/FeatureServer\/0\?f=json/.test(u)) return json({editingInfo: {dataLastEditDate: Date.UTC(2026, 10, 12, 21, 29)}});
    if (/wader_updated_\(2\)\/FeatureServer\/0\/query/.test(u)) return down.wash ? fail() : json(fcol(WASH));
    // USGS Geographic Names
    if ((m = /geonames\/MapServer\/([1235])\/query/.exec(u))) {
      if (down.gnis) return fail();
      if (m[1] !== '5') return json(fcol(GNIS[m[1]]));
      return /resultOffset=2/.test(u) ? json(fcol(GNIS[5][1])) : json(fcol(GNIS[5][0], {properties: {exceededTransferLimit: true}}));
    }
    return null;
  };
}

// which service a URL belongs to, for counting requests
function service(url) {
  const u = decodeURIComponent(url);
  for (const [name, re] of [['usgs', /api\.waterdata\.usgs\.gov/], ['dwr', /dwr\.state\.co\.us/], ['nwps-list', /nwps\/v1\/gauges\?/], ['nwps', /api\.water\.noaa\.gov/], ['snotel', /awdbRestApi/],
    ['rec', /EDW_RecreationOpportunities|BaseData2025\/MapServer\/5|EDW_RecInfraRecreationSites|structures\/MapServer\/61/], ['fire', /FirePerimeter|WFIGS/], ['cutt', /CPWHPHAquaticData.*returnCentroid/], ['spots', /NonDisplay2025\/MapServer\/0\//],
    ['gold', /FishingInfo2025\/MapServer\/3[45]\//], ['regs', /IdentifyFishingRegsDB|returnDistinctValues/], ['closures', /Drought_Related_Fishing_Regulations/], ['ans', /ANS_MasterList|wader_updated/], ['gibs', /gibs\.earthdata\.nasa\.gov/], ['gnis', /geonames\/MapServer/], ['padus', /Manager_Name_PADUS/], ['cpwland', /LandAccess2025\/MapServer\/0\/query$/]]) if (re.test(u)) return name;
  return null;
}

module.exports = {make, service, denLocal, denIso};

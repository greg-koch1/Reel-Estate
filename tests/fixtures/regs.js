// CPW's special fishing regulations, for the build: the lists of numbers (LOC_ID) behind the map's stretches, lakes, properties and end
// markers, and the Fishing Atlas page that looks one number's rules up, which answers in XML
const ONE = 'Fishing is by artificial flies and lures only.';
const XML = {
  // as the atlas sends it, but with the rules out of order and one of them twice
  300: [['North Platte River', 'Within the Brownlee II or Verner State Wildlife Areas', 'd', 'The bag and possession limit for trout is two fish.'],
    ['North Platte River', 'Within the Brownlee II or Verner State Wildlife Areas', 'a', ONE], ['North Platte River', 'Within the Brownlee II or Verner State Wildlife Areas', 'a', ONE]],
  // an empty Specific_Area, a rule without a letter, and two with the same one
  36: [['Boyd Lake', '', 'g', 'The minimum size for white bass is 10 inches in length.'], ['Boyd Lake', '', 'g', 'The minimum size for walleye and saugeye is 15 inches in length.'],
    ['Boyd Lake', '', null, 'Underwater spearfishing may be used as a method of fishing.']],
  // no Specific_Area at all, and characters XML has to escape
  462: [['Valco Ponds #4 &amp; #5', null, 'a', 'Release trout under 12&quot; &#38; over 16&#x22;.  It&apos;s &lt;1½ lb&gt; &amp;lt;']],
  301: [['Twin Creek, North &amp; South', null, 'n', 'All trout must be returned to the water immediately upon catch.']]
};
const MANY = Array.from({length: 41}, (_, i) => 1000 + i);
for (const id of MANY) XML[id] = [[`Creek ${id}`, '', 'a', ONE]];
// 45 numbers with rules; 456 has none; some end markers have no usable number
const LISTS = {'nd/5': [300, 301, ...MANY], 'nd/12': [36, 301], 'nd/13': [462], 'fish/19': [300, 456, -10, null]};

const el = (tag, v) => v == null ? '' : v === '' ? `    <${tag} />\n` : `    <${tag}>${v}</${tag}>\n`;
function xml(id) {
  const head = '<?xml version="1.0" encoding="UTF-16"?>\n';
  if (!(id > 0)) return `${head}Invalid key`;
  if (!XML[id]) return `${head}<NewDataSet />`;
  return `${head}<NewDataSet>\n${XML[id].map(([w, a, o, r]) => `  <LOCATION_NO_OVERLAP>\n${el('LOC_ID', id)}${el('Water', w)}${el('Specific_Area', a)}${el('REG_ORDER', o)}${el('REG_DESC', r)}  </LOCATION_NO_OVERLAP>\n`).join('')}</NewDataSet>`;
}

// opts: fail(id, nth ask for it) true to answer with an error, list ('nd/12') a list that's down, only [ids] the numbers CPW lists
function answer(url, opts, asked) {
  const u = new URL(url);
  let m;
  if (/IdentifyFishingRegsDB\.aspx$/.test(u.pathname)) {
    const id = Number(u.searchParams.get('key')), n = asked[id] = (asked[id] || 0) + 1;
    return opts.fail && opts.fail(id, n) ? {status: 500, body: {error: 'down'}} : {status: 200, bin: xml(id)};
  }
  if ((m = /(NonDisplay|FishingInfo)2025\/MapServer\/(\d+)\/query$/.exec(u.pathname)) && u.searchParams.get('returnDistinctValues') === 'true') {
    const k = `${m[1] === 'NonDisplay' ? 'nd' : 'fish'}/${m[2]}`;
    if (!LISTS[k]) return null;
    if (opts.list === k) return {status: 200, body: {error: {code: 500, message: 'Error performing query operation'}}};
    return {status: 200, body: {features: LISTS[k].filter(id => !opts.only || opts.only.includes(id)).map(id => ({attributes: {LOC_ID: id}}))}};
  }
  return null;
}
module.exports = {answer, xml, LISTS};

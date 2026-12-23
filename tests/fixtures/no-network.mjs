// Loaded before a script with node --import: every fetch fails at once, as it does with the network down, so a test of the real command
// line gives the same answer on a computer that is online.
globalThis.fetch = async url => { throw new TypeError(`fetch failed (no network in this test): ${url && url.url || url}`); };

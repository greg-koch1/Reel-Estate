// Waits until the map (window.__map, real MapLibre) has finished drawing, for the browser tests.
// MapLibre's 'idle' event comes once every tile is in, nothing is moving and the labels have been placed; loaded() is already true before
// the labels are. The frames are only queued by then: Chromium's software WebGL can be half a minute behind on a slow computer, and a
// screenshot (30 s at most) waits for all of them. A WebGL fence says when they are drawn, without holding up the page meanwhile, whose
// own time limits keep running.
exports.idle = (page, ms = 180000) => page.evaluate(ms => new Promise((res, rej) => {
  const m = window.__map, g = m.painter.context.gl, t0 = Date.now();
  let step = 'drawing', timer = 0;
  const late = setTimeout(() => { clearTimeout(timer); rej(new Error(`the map was still ${step} after ${ms / 1000} s`)); }, ms);
  m.once('idle', () => {
    const f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0);
    step = 'waiting for its frames';
    g.flush();
    const look = () => { if (g.getSyncParameter(f, g.SYNC_STATUS) === g.SIGNALED) { clearTimeout(late); g.deleteSync(f); res(Date.now() - t0); } else timer = setTimeout(look, 50); };
    look();
  });
  m.triggerRepaint();
}), ms);
// Gives the page's own time limits ten times as long. Chromium's software WebGL can hold the whole page still for 20 s while it draws the
// first frame, and the page's limits (10 s for tiles.json, 15 s for the contours) run on meanwhile: the page then gives up on an answer
// it already has and goes on without its map tiles. Only for suites that don't test those limits. Waits under 8 s stay as they are.
exports.unhurried = page => page.addInitScript(() => {
  const set = window.setTimeout;
  window.setTimeout = (f, ms, ...a) => set.call(window, f, ms >= 8000 ? ms * 10 : ms, ...a);
});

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

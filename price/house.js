// The house front, drawn live: a dark wall, one lit room behind the glass, and 36 panes that can each be on or off.
// Used by the price tool and the payment planner.
const House = (wall, cv, stage) => {
  'use strict';
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), c = cv.getContext('2d');
  const load = src => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
  // Panes in metres on the wall: window, row from the bottom, column, left, right, bottom, top.
  const PANES = /*PANES*/[[0,0,0,-1.3465,-1.105,1.0376,1.3856],[0,0,1,-1.0861,-0.8446,1.0376,1.3856],[0,0,2,-0.8257,-0.5842,1.0376,1.3856],[0,1,0,-1.3465,-1.105,1.4045,1.7525],[0,1,1,-1.0861,-0.8446,1.4045,1.7525],[0,1,2,-0.8257,-0.5842,1.4045,1.7525],[0,2,0,-1.3547,-1.1116,1.788,2.1501],[0,2,1,-1.0927,-0.8497,1.788,2.1501],[0,2,2,-0.8307,-0.5877,1.788,2.1501],[0,3,0,-1.3547,-1.1116,2.169,2.5311],[0,3,1,-1.0927,-0.8497,2.169,2.5311],[0,3,2,-0.8307,-0.5877,2.169,2.5311],[1,0,0,-0.3812,-0.1396,1.0376,1.3856],[1,0,1,-0.1208,0.1208,1.0376,1.3856],[1,0,2,0.1396,0.3812,1.0376,1.3856],[1,1,0,-0.3812,-0.1396,1.4045,1.7525],[1,1,1,-0.1208,0.1208,1.4045,1.7525],[1,1,2,0.1396,0.3812,1.4045,1.7525],[1,2,0,-0.3835,-0.1404,1.788,2.1501],[1,2,1,-0.1215,0.1215,1.788,2.1501],[1,2,2,0.1404,0.3835,1.788,2.1501],[1,3,0,-0.3835,-0.1404,2.169,2.5311],[1,3,1,-0.1215,0.1215,2.169,2.5311],[1,3,2,0.1404,0.3835,2.169,2.5311],[2,0,0,0.5842,0.8257,1.0376,1.3856],[2,0,1,0.8446,1.0861,1.0376,1.3856],[2,0,2,1.105,1.3465,1.0376,1.3856],[2,1,0,0.5842,0.8257,1.4045,1.7525],[2,1,1,0.8446,1.0861,1.4045,1.7525],[2,1,2,1.105,1.3465,1.4045,1.7525],[2,2,0,0.5877,0.8307,1.788,2.1501],[2,2,1,0.8497,1.0927,1.788,2.1501],[2,2,2,1.1116,1.3547,1.788,2.1501],[2,3,0,0.5877,0.8307,2.169,2.5311],[2,3,1,0.8497,1.0927,2.169,2.5311],[2,3,2,1.1116,1.3547,2.169,2.5311]]/*END*/.map(([win, row, col, x0, x1, z0, z1]) => ({ win, row, col, x0, x1, z0, z1, on: 0, to: 0, at: 0 }));
  const ROOM = { x0: -1.8, x1: 1.8, z0: .70, z1: 2.85 }, TOP = 4.45;
  const order = PANES.slice().sort((a, b) => a.win - b.win || a.row - b.row || a.col - b.col);
  let room, spill, R, k = 1, src, raf = 0, prev = 0, plan = () => 1, later = 0;
  const look = { x: 0, z: 0, tx: 0, tz: 0 };

  function size() {
    if (!room || !wall.naturalWidth) return;
    const phone = wall.naturalWidth < wall.naturalHeight * .8, half = phone ? 1.66 : 2.0;
    R = { x0: -half, x1: half, z0: .35, z1: 3.25 }; src = phone ? [-1.66, 3.32] : [-4.6, 6.8];
    const css = cv.clientWidth, dpr = Math.min(devicePixelRatio || 1, 3, Math.sqrt(3.2e6 / Math.max(1, css * css * 2.9 / (2 * half))));
    cv.width = Math.round(css * dpr); cv.height = Math.round(cv.width * (R.z1 - R.z0) / (R.x1 - R.x0)); k = cv.width / (R.x1 - R.x0);
    paint();
  }
  function paint() {
    const m = wall.naturalWidth / src[1], w = cv.width, h = cv.height;
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    c.drawImage(wall, (R.x0 - src[0]) * m, (TOP - R.z1) * m, (R.x1 - R.x0) * m, (R.z1 - R.z0) * m, 0, 0, w, h);
    const rm = room.naturalWidth / (ROOM.x1 - ROOM.x0), sum = [0, 0, 0];
    for (const p of PANES) {
      sum[p.win] += p.on / 12; if (p.on < .004) continue;
      const pw = p.x1 - p.x0, ph = p.z1 - p.z0;
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = p.on * .58; c.fillStyle = '#0b0a08'; c.fillRect((p.x0 - R.x0) * k, (R.z1 - p.z1) * k, pw * k, ph * k);
      c.globalCompositeOperation = 'screen'; c.globalAlpha = p.on;
      c.drawImage(room, (p.x0 + look.x - ROOM.x0) * rm, (ROOM.z1 - p.z1 - look.z) * rm, pw * rm, ph * rm, (p.x0 - R.x0) * k, (R.z1 - p.z1) * k, pw * k, ph * k);
    }
    // light landing on the sill, trim and boards around each window
    c.globalCompositeOperation = 'screen';
    const sw = spill.naturalWidth / 3, sh = spill.naturalHeight, sx = (R.x0 + 2) / 4 * sw, cut = (R.x1 - R.x0) / 4 * sw;
    sum.forEach((v, i) => { if (v > .004) { c.globalAlpha = Math.min(1, v); c.drawImage(spill, i * sw + sx, 0, cut, sh, 0, 0, w, h); } });
  }
  function step(t) {
    const dt = Math.min(48, t - prev); prev = t; let busy = false;
    for (const p of PANES) {
      if (p.on === p.to) continue;
      if (t < p.at) { busy = true; continue; }
      p.on += (p.to - p.on) * (1 - Math.exp(-dt / (p.to > p.on ? 74 : 48)));
      if (Math.abs(p.to - p.on) < .006) p.on = p.to; else busy = true;
    }
    for (const a of ['x', 'z']) { const d = look['t' + a] - look[a]; if (Math.abs(d) > .0004) { look[a] += d * (1 - Math.exp(-dt / 130)); busy = true; } else look[a] = look['t' + a]; }
    paint(); raf = busy ? requestAnimationFrame(step) : 0;
  }
  const wake = () => { if (room && !raf) { prev = performance.now(); raf = requestAnimationFrame(step); } };
  function aim(gap) {
    if (!room) return; const t = performance.now(); let n = 0;
    order.forEach((p, i) => { const to = plan(p, i); if (to === p.to) return; p.to = to; p.at = t + n++ * gap; if (calm.matches) p.on = to; });
    wake();
  }
  // want(pane, index) gives how lit each pane should be, 0 to 1. fresh turns everything off first.
  function show(want, say, fresh) {
    plan = want; stage.setAttribute('aria-label', say); clearTimeout(later);
    if (!fresh || !room || calm.matches) return aim(12);
    for (const p of PANES) { p.to = 0; p.at = 0; } wake(); later = setTimeout(() => aim(32), 330);
  }
  // Moving your head, or the page, changes what you can see through the glass.
  if (!calm.matches) {
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) addEventListener('pointermove', e => { look.tx = (e.clientX / innerWidth - .5) * .13; look.tz = (.5 - e.clientY / innerHeight) * .05; wake(); }, { passive: true });
    else addEventListener('scroll', () => { look.tz = -.10 * Math.min(1, scrollY / 520); wake(); }, { passive: true });
  }
  const column = e => { const b = cv.getBoundingClientRect(), x = R.x0 + (e.clientX - b.left) / b.width * (R.x1 - R.x0); return Math.max(0, Math.min(2, Math.round((x + .975) / .975))); };
  Promise.all([wall.decode(), load('price/room.webp'), load('price/spill.webp')]).then(([, a, b]) => {
    room = a; spill = b; size(); new ResizeObserver(size).observe(cv); wall.addEventListener('load', size); cv.classList.add('on');
    setTimeout(() => aim(24), calm.matches ? 0 : 380);
  }).catch(() => cv.remove());
  return { show, column: e => R ? column(e) : -1 };
};

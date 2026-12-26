// Time and speed: a steady clock from an unsteady one, how much of the ride each picture shows, how many pixels it gets, and everything the graphics card must meet before the ride begins.
const RATES = [50, 60, 72, 75, 90, 100, 120, 144, 165, 240];

// The browser says when each picture was made, but rounds and wobbles. A picture stays up for a whole number of the screen's own beats, so that is what the ride moves by.
// tick(now in ms) answers seconds. What rounding leaves over is paid back a little at a time, so the clock never runs away from the real one.
export function makeClock() {
  const N = 48, ring = new Float64Array(N).fill(0), sorted = new Float64Array(N); let n = 0, last = NaN, beat = 0, owed = 0;
  function measure() { sorted.set(ring); sorted.sort(); const m = sorted[N >> 1], a = sorted[N >> 3], b = sorted[N - 1 - (N >> 3)]; beat = 0; if (b - a > m * 0.35 || !(m > 0)) return; let s = 0; for (let i = N >> 2; i < N - (N >> 2); i++) s += sorted[i]; s /= N - 2 * (N >> 2); beat = s; for (const r of RATES) if (Math.abs(s * r - 1) < 0.012) beat = 1 / r; }
  return {
    get beat() { return beat; }, // seconds between pictures, 0 while not known or not steady
    reset() { last = NaN; owed = 0; },
    tick(now) {
      const raw = (now - last) / 1000; last = now; if (!(raw > 0)) return raw === 0 ? 0 : 1 / 60; if (raw > 0.25) { owed = 0; return 0.1; }
      ring[n++ % N] = raw; if (n >= N && n % 12 === 0) measure(); if (!beat) return Math.min(raw, 0.1);
      const k = Math.max(1, Math.round(raw / beat)), whole = k * beat; owed += raw - whole; if (Math.abs(owed) > beat * 0.75) { const dt = raw + (owed - (raw - whole)) * 0.5; owed = 0; return Math.max(0, Math.min(0.1, dt)); }
      const pay = Math.max(-beat * 0.02, Math.min(beat * 0.02, owed * 0.05)); owed -= pay; return Math.min(0.1, whole + pay);
    },
  };
}

// Physics goes in whole steps; the picture does not. at: the moment shown, a sixtieth behind the physics so there is always a snapshot on either side, and never backwards. After a long stop the ride waits rather than leaps.
export function makeSteps(step, { most = 0.0667, behind = 1 / 60 } = {}) {
  let acc = 0; const me = { shown: 0, reset() { acc = 0; me.shown = 0; }, advance(dt, go) { me.shown = Math.min(Math.max(0, dt), most); acc += me.shown; while (acc >= step - 1e-9) { acc -= step; if (go() === false) { acc = 0; break; } } if (acc < 0) acc = 0; return me.shown; }, at: (t) => Math.max(0, t - behind + acc) }; return me;
}
// Slow motion that leans in and out: a spring with no bounce, so neither the speed of time nor its change ever jumps.
export function makeSlow() {
  let k = 1, v = 0; const me = { get k() { return k; }, set(x) { k = x; v = 0; }, toward(want, dt) { const w = want < k ? 13 : 9, e = Math.exp(-w * dt), x = k - want, q = (v + w * x) * dt; k = Math.max(0.1, Math.min(1, want + (x + q) * e)); v = (v - w * q) * e; return k; } }; return me;
}
// What the camera follows, at the very moment that is drawn: the physics is up to two steps ahead of it.
const MODE = ['ground', 'air', 'bail', 'done', 'rail'];
export function makeView() {
  const o = { v: [0, 0, 0], speed: 0, mode: 'ground', airT: 0, edge: 0, t: 0, sig: null, far: 0, land: null, lookBack: false, grab: 0, spin: 0, spunTotal: 0, ttl: 9 };
  return (s, snap, t) => { o.v[0] = snap[8]; o.v[1] = snap[9]; o.v[2] = snap[10]; o.speed = snap[17]; o.edge = snap[12]; o.mode = MODE[Math.round(snap[11])] || 'ground'; o.airT = o.mode === 'air' ? (s.mode === 'air' ? Math.max(0, s.airT - (s.t - t)) : o.airT) : 0; o.t = t; o.sig = s.sig; o.far = s.far; o.land = s.land; o.lookBack = s.lookBack; o.grab = s.grab; o.spin = s.spin; o.spunTotal = s.spunTotal; o.ttl = s.ttl; return o; };
}

// Frames a second, and the slowest one in a hundred, over the last ten seconds.
export function makeMeter(N = 600) { const ring = new Float32Array(N), l = new Float32Array(N); let n = 0; return { add(ms) { if (ms > 0 && ms < 2000) ring[n++ % N] = ms; }, reset() { n = 0; }, read() { const m = Math.min(n, N); if (!m) return { fps: 0, low: 0 }; let sum = 0; const from = Math.max(0, n - 60); for (let i = from; i < n; i++) sum += ring[i % N]; l.fill(0); for (let i = 0; i < m; i++) l[i] = ring[i]; l.sort(); const k = Math.max(1, Math.round(m / 100)); let w = 0; for (let i = 0; i < k; i++) w += l[N - 1 - i]; return { fps: Math.round(1000 * (n - from) / sum), low: Math.round(1000 * k / w) }; } }; }

// The three pictures. pixels: the most drawn before the picture is enlarged to the window, screen: how fine the window itself may be.
// Full depends on the card (gauge() below): 2560 x 1440 on a good one and wherever it could not be told, 1920 x 1200 on a plain laptop. Slow frames bring it down from there, never under three quarters of the width.
let power = 0; export const PICTURE = { light: { name: 'Light', pixels: 1.1e6, screen: 1, samples: 0 }, full: { name: 'Full', get pixels() { return power > 1400 ? 4.2e6 : power > 0 && power < 500 ? 2.3e6 : 3.7e6; }, screen: 2, samples: 4 }, max: { name: 'Max', pixels: 8.3e6, screen: 2, samples: 4 } };
export const SCALES = [1, 0.9, 0.81, 0.73];
// Chooses how large the picture is drawn. It goes down after about two seconds of slow frames (one when they are very slow), only at a calm moment, by as much as is needed in one go, and never comes back up during a ride; a size that was too slow twice is not tried again.
// Some screens only show 30 pictures a second whatever is drawn: then the pixels come back and 30 becomes the goal.
export function makeScaler(at = 0) {
  let i = at, buf = [], took = 0, fell = 0, slow = 0, from = 0, before = at, base = 60, bad = 0, good = 0, ups = 0, due = -1; const mid = (l, k) => l[Math.floor((l.length - 1) * k)];
  return {
    get scale() { return SCALES[i]; }, get held() { return base === 30; }, get weak() { return bad >= 5; }, get easy() { return good >= 40; },
    set(k) { i = Math.max(0, SCALES.findIndex((q) => q <= k + 1e-6)); if (!SCALES.some((q) => q <= k + 1e-6)) i = SCALES.length - 1; buf = []; slow = 0; due = -1; return SCALES[i]; },
    step(dt, { calm = true, riding = true } = {}) { // seconds since the last picture; answers a new scale, or 0
      if (!(dt > 0) || dt > 0.25) return 0; buf.push(dt); took += dt;
      if (buf.length >= 60 || (took > 1.1 && buf.length >= 16)) {
        const l = buf.sort((a, b) => a - b), m = mid(l, 0.5), even = mid(l, 0.1) > 0.029 && mid(l, 0.9) < 0.0375 && m > 0.0315 && m < 0.0352, late = mid(l, 0.75); buf = []; took = 0; if (base === 30 && m < 0.024) base = 60;
        if (m <= (base === 30 ? 0.038 : 0.0205) && late <= (base === 30 ? 0.045 : 0.0255)) { slow = 0; bad = Math.max(0, bad - 1); if (from && m < from * 0.9) from = 0; if (i === 0 && base === 60) good++; else if (!riding && i > 0 && ups < 1 && fell < 2 && ++good >= 20) { good = 0; ups++; due = i - 1; } }
        else { good = 0; slow++; if (from && even && m > from * 0.92) { base = 30; i = before; from = 0; slow = 0; bad = 0; due = -1; return SCALES[i]; } if (slow >= (m > 0.030 ? 1 : 2)) { slow = 0; if (i === SCALES.length - 1) bad++; else { if (!from) { from = m; before = i; } const want = SCALES[i] * Math.sqrt(0.0155 / Math.max(m, late * 0.8)); let j = i + 1; while (j < SCALES.length - 1 && j < i + 2 && SCALES[j] > want) j++; due = j; fell++; } } }
      }
      if (due >= 0 && calm) { i = due; due = -1; return SCALES[i]; } return 0;
    },
  };
}

// ---- what the graphics card can do ----
// A few hundred thousand pixels of sums, doubled until they take long enough to time. Answers thousands of millions of sums a second, roughly: 200 is a thin laptop, 2000 a good one. 0 when it cannot be told.
export function gauge() {
  try {
    const c = document.createElement('canvas'); c.width = c.height = 512; const gl = c.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' }); if (!gl) return 0; const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); return q; }, p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 q = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(q, 0.0, 1.0); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; out vec4 o; void main(){ vec4 a = gl_FragCoord.xyxy * 0.01, b = a.yzwx; for (int i = 0; i < 64; i++) { a = fract(a * b + 0.317) * 1.7 + b * 0.1; b = b * 0.7 + a.wxyz * 0.31; } o = a + b; }'));
    gl.linkProgram(p); gl.useProgram(p); const px = new Uint8Array(4), go = (n) => { const t = performance.now(); for (let i = 0; i < n; i++) gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; }; go(1); let n = 1, ms = go(1); while (ms < 12 && n < 256) { n *= 2; ms = go(n); }
    gl.getExtension('WEBGL_lose_context')?.loseContext(); return power = n * 512 * 512 * 64 * 36 / (ms * 1e6); } catch { return 0; }
}
// Draws one of everything, seen or not, so that no shader, texture or buffer is met for the first time in the middle of a jump. draw(): makes the picture with every pass.
export function warm(scene, draw) {
  const undo = [], lit = new Set(); const look = (o, on) => { on &&= o.visible; if (o.isLight && on) lit.add(o); for (const c of o.children) look(c, on); }; look(scene, true);
  const put = (o, k, v) => { if (o[k] === v) return; const was = o[k]; undo.push(() => { o[k] = was; }); o[k] = v; };
  scene.traverse((o) => {
    if (o.isLight) { if (!lit.has(o)) put(o, 'visible', false); return; } if (o !== scene) put(o, 'visible', true); if (!o.geometry) return; const g = o.geometry; put(o, 'frustumCulled', false);
    if (Object.hasOwn(o, 'onBeforeRender')) put(o, 'onBeforeRender', () => {}); if (o.isInstancedMesh && !o.count) put(o, 'count', 1); if (g.isInstancedBufferGeometry && !g.instanceCount) put(g, 'instanceCount', 1); if (!(g.drawRange.count > 0)) put(g.drawRange, 'count', 3);
  });
  try { draw(); } finally { while (undo.length) undo.pop()(); }
}

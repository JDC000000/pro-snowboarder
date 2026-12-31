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

// The three pictures. pixels: the most drawn before the picture is enlarged to the window, screen: how fine the window itself may be, party: the same at a good phone's party.
// Full depends on the card (gauge() below): 2560 x 1440 on a good one and wherever it could not be told, 1920 x 1200 on a plain laptop. Slow frames bring it down from there, never under three quarters of the width.
let power = 0; export const PICTURE = { light: { name: 'Light', pixels: 1.1e6, screen: 1, samples: 0, party: 1.75 }, full: { name: 'Full', get pixels() { return power > 3000 ? 4.2e6 : power > 1400 ? 3.7e6 : power > 0 && power < 500 ? 2.1e6 : 3.2e6; }, screen: 2, samples: 4 }, max: { name: 'Max', pixels: 8.3e6, screen: 2, samples: 4 } };
export const SCALES = [1, 0.93, 0.86, 0.79, 0.73, 0.67];
// Chooses how large the picture is drawn. It goes down after about two seconds of slow frames (one when they are very slow), only at a calm moment, by as much as is needed in one go. A size that was too slow is not tried again.
// Where the card can say how long it worked (makeTimer below) it goes down before the first picture comes late, leaves the size alone when the wait is not the card's fault, and comes back up one size at a time once there has been room for three windows on end.
// Where it cannot, nobody can know how much room there is during a ride, so it comes back up only between rides. Some screens only show 30 pictures a second whatever is drawn: then the pixels come back and 30 becomes the goal.
// least: the smallest share of the width it may go to. A fine screen can give up more than a coarse one before it looks soft.
export function makeScaler(at = 0, { least = 0.73 } = {}) {
  const END = Math.max(1, SCALES.findLastIndex((q) => q >= least - 1e-6)), LATE = 14.6, ROOM = 11.6;
  let i = at, n = 0, took = 0, fell = 0, slow = 0, from = 0, before = at, base = 60, bad = 0, good = 0, ups = 0, due = -1, top = 0, roomy = 0, rest = 0, wait = 9, rose = false, idle = 0; const fails = new Uint8Array(SCALES.length); const ring = new Float64Array(240), card = new Float64Array(240); let nc = 0; const mid = (l, m, k) => l[Math.floor((m - 1) * k)];
  return {
    get scale() { return SCALES[i]; }, get held() { return base === 30; }, get weak() { return bad >= 5; }, get easy() { return good >= 40; },
    set(k, anew) { if (anew) { fell = ups = top = 0; fails.fill(0); } i = SCALES.findIndex((q) => q <= k + 1e-6); if (i < 0 || i > END) i = END; n = nc = took = slow = 0; due = -1; return SCALES[i]; },
    step(dt, { calm = true, riding = true, gpu = 0 } = {}) { // seconds since the last picture, and what the card needed for one, in thousandths, 0 when it cannot say; answers a new scale, or 0
      if (!(dt > 0) || dt > 0.25) return 0; if (n < 240) ring[n++] = dt; took += dt; if (gpu > 0 && nc < 240) card[nc++] = gpu;
      if (n >= 60 || (took > 1.1 && n >= 16)) {
        const l = ring.subarray(0, n).sort(), m = mid(l, n, 0.5), even = mid(l, n, 0.1) > 0.029 && mid(l, n, 0.9) < 0.0375 && m > 0.0315 && m < 0.0352, late = mid(l, n, 0.75), g = nc > 4 ? mid(card.subarray(0, nc).sort(), nc, 0.6) : 0; n = nc = took = 0; if (rest > 0) rest--; if (!riding && idle++ > 1) { idle = 0; if (g && g < 12) top = Math.max(0, top - 1); fails.fill(0); wait = 9; } if (base === 30 && m < 0.024) base = 60;
        const fine = m <= (base === 30 ? 0.038 : 0.0205) && late <= (base === 30 ? 0.045 : 0.0255), full = g > (base === 30 ? 29 : LATE);
        if (fine && !full) { slow = 0; bad = Math.max(0, bad - 1); if (from && m < from * 0.9) from = 0; if (i === 0 && base === 60) good++;
          if (g && i > top && !rest) { const q = SCALES[i - 1] / SCALES[i]; roomy = g * q * q < ROOM ? roomy + 1 : 0; if (roomy >= 3) { roomy = 0; rest = 4; rose = true; due = i - 1; } } else if (!g && !riding && i > top && ups < 2 && fell < 3 && ++good >= 20) { good = 0; ups++; due = i - 1; } }
        else if (g && g < 9 && !fine) { slow = roomy = 0; } // late, but not for want of drawing: fewer pixels would only make it soft
        else { good = roomy = 0; slow++; if (from && even && m > from * 0.92 && !full) { base = 30; i = before; from = 0; slow = 0; bad = 0; due = -1; return SCALES[i]; } if (slow >= (m > 0.030 ? 1 : 2)) { slow = 0; if (i >= END) bad += fine ? 0 : 1; else { if (!from && !fine) { from = m; before = i; } if (rest && rose && due < 0) top = Math.min(END, i + 1); /* it had only just come up: never again */ const want = SCALES[i] * Math.sqrt(g ? Math.min(0.99, 12.6 / g) : 0.0155 / Math.max(m, late * 0.8)); let j = i + 1; while (j < END && j < i + 4 && SCALES[j] > want + 0.02) j++; due = j; fell++; if (rose || fails[i]) { if (++fails[i] >= 2) top = Math.max(top, Math.min(END, i + 1)); } else fails[i] = 1; /* twice too slow: not again in this ride */ if (rose) wait = Math.min(64, wait * 2); /* up and down again: each time it waits twice as long before it tries */ rose = false; rest = wait; } } }
      }
      if (due >= 0 && calm) { i = due; due = -1; return SCALES[i]; } return 0;
    },
  };
}
// How long the graphics card itself works on one picture, where the browser tells (Chrome does on most machines): one picture in four is timed, and nothing ever waits for an answer. begin() and end() go round the drawing; ms is the last answer, once, else 0.
export function makeTimer(gl) {
  const X = gl.getExtension?.('EXT_disjoint_timer_query_webgl2'); if (!X) return { begin() {}, end() {}, take: () => 0 }; const Q = [0, 1, 2].map(() => gl.createQuery()), out = [false, false, false]; let k = 0, open = -1, n = 0;
  return {
    begin() { if (++n % 4 || out[k]) return; open = k; gl.beginQuery(X.TIME_ELAPSED_EXT, Q[k]); }, end() { if (open < 0) return; gl.endQuery(X.TIME_ELAPSED_EXT); out[open] = true; open = -1; k = (k + 1) % 3; },
    take() { let ms = 0; for (let i = 0; i < 3; i++) if (out[i] && i !== open && gl.getQueryParameter(Q[i], gl.QUERY_RESULT_AVAILABLE)) { out[i] = false; const v = gl.getQueryParameter(Q[i], gl.QUERY_RESULT) / 1e6; if (v > 0.2 && v < 200 && !gl.getParameter(X.GPU_DISJOINT_EXT)) ms = v; } return ms; },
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
// A phone gets sixty pictures a second at most, whatever its screen can do: more only makes it warm. On a screen of about sixty every picture is drawn. want: 30 when nobody is playing.
export function makeCap() {
  const N = 24, ring = new Float64Array(N), sorted = new Float64Array(N); let n = 0, last = NaN, beat = 0, next = 0;
  return (now, want = 60) => { // true when this one is to be drawn
    const raw = now - last; last = now; if (raw > 0 && raw < 100) { ring[n++ % N] = raw; if (n >= N && n % 8 === 0) { sorted.set(ring); sorted.sort(); beat = sorted[N >> 1]; } }
    const step = 1000 / want; if (!beat || beat > step * 0.88) { next = 0; return true; } if (now < next - Math.min(2, beat * 0.25)) return false; next = Math.max(next + step, now + step - beat); return true;
  };
}
// When even the smallest picture stays slow: what goes next, a step at a time, each after some more seconds of slow frames, and never back during a visit. 1: only the rider throws a sharp shadow. 2: nobody further off than 45 m, a third of the snow in the air and none along the ground. 3: a coarser picture still.
export function makeShed(at = 0) { let k = Math.max(0, Math.min(3, at | 0)), wait = 0; return { get level() { return k; }, get pixels() { return k > 2 ? 0.8 : 1; }, step(dt, weak) { wait = weak ? wait + dt : 0; if (wait < 6 || k > 2) return false; wait = 0; k++; return true; } }; }

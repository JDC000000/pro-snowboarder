// Seeded random numbers and 2D noise. No Math.random anywhere in the simulation.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash01(n) {
  let t = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  t = Math.imul(t ^ (t >>> 13), 0xc2b2ae35);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
}
export function hashText(s) { let t = 2166136261; for (let i = 0; i < s.length; i++) t = Math.imul(t ^ s.charCodeAt(i), 16777619); return Math.floor(hash01(t) * 4294967295); }
export function makeNoise(seed) {
  const h = (i, j) => hash01(Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(seed + 11, 1274126177));
  const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  // value noise, 0..1
  const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j);
    const a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y, oct) => {
    let s = 0, a = 0.5, n = 0;
    for (let o = 0; o < oct; o++) { s += a * noise(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= 0.5; }
    return s / n;
  };
  // sharp crests, round gullies, 0..1
  const ridged = (x, y, oct) => {
    let s = 0, a = 0.5, n = 0, w = 1;
    for (let o = 0; o < oct; o++) {
      let r = 1 - Math.abs(noise(x, y) * 2 - 1);
      r = r * r * w; s += a * r; n += a; w = Math.min(1, r * 1.6);
      x = x * 2.07 + 31.7; y = y * 2.07 + 5.3; a *= 0.45;
    }
    return s / n;
  };
  return { noise, fbm, ridged };
}

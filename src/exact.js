// The same bits everywhere. A browser may work out a sine, a power or a distance its own way: Chrome and Safari differ in the last digit, and a ride grows that into another ride.
// The server rides every score again to see that the points are right, so everything the ride is made of (physics, hill, points) takes these in the place of the browser's own.
// Only sums that every browser must round alike are used: + - * / and the square root. The method is the one Chrome has always had (fdlibm, Sun Microsystems 1993, free to use with this notice), so on Chrome next to nothing moves.
// In a file of the ride: import { EXACT as Math } from './exact.js'; and Math.pow in the place of **, which is the browser's own too.
const N = globalThis.Math, { floor, abs, sqrt, min, max } = N, f = new Float64Array(1), w = new Int32Array(f.buffer); // w[1]: sign, exponent and the top of the number. Every machine this runs on has the low half first
const hi = (x) => { f[0] = x; return w[1]; }, top = (x) => { f[0] = x; w[0] = 0; return f[0]; }, scaled = (x, n) => { f[0] = x; w[1] += n << 20; return f[0]; };

// ---- sine, cosine, tangent
const kSin = (x, y) => { const z = x * x, v = z * x, r = 8.33333333332248946124e-03 + z * (-1.98412698298579493134e-04 + z * (2.75573137070700676789e-06 + z * (-2.50507602534068634195e-08 + z * 1.58969099521155010221e-10))); return x - ((z * (0.5 * y - v * r) - y) - v * -1.66666666666666324348e-01); };
const kCos = (x, y) => {
  const a = abs(x), z = x * x, r = z * (4.16666666666666019037e-02 + z * (-1.38888888888741095749e-03 + z * (2.48015872894767294178e-05 + z * (-2.75573143513906633035e-07 + z * (2.08757232129817482790e-09 + z * -1.13596475577881948265e-11)))));
  if (a < 0.3) return 1 - (0.5 * z - (z * r - x * y)); let q = 0.28125; if (a <= 0.78125) { f[0] = a; w[1] -= 0x00200000; w[0] = 0; q = f[0]; } const h = 0.5 * z - q; return 1 - q - (h - (z * r - x * y));
};
let y0 = 0, y1 = 0; // what is left of an angle after quarter turns are taken off, in two parts
function quarter(x) {
  const a = abs(x); if (!(a < 1.6e6)) x -= floor(x / 6.283185307179586) * 6.283185307179586; // nothing in the game turns that far
  const n = floor(abs(x) * 6.36619772367581382433e-01 + 0.5), t = abs(x); let r = t - n * 1.57079632673412561417e+00, e = n * 6.07710050650619224932e-11; const j = hi(x) >> 20 & 2047; y0 = r - e;
  if (j - (hi(y0) >> 20 & 2047) > 16) { let u = r; e = n * 6.07710050630396597660e-11; r = u - e; e = n * 2.02226624879595063154e-21 - ((u - r) - e); y0 = r - e; if (j - (hi(y0) >> 20 & 2047) > 49) { u = r; e = n * 2.02226624871116645580e-21; r = u - e; e = n * 8.47842766036889956997e-32 - ((u - r) - e); y0 = r - e; } }
  y1 = (r - y0) - e; if (x < 0) { y0 = -y0; y1 = -y1; return -n; } return n;
}
export function sin(x) { const a = abs(x); if (a < 0.7853981) return a < 7.450580596923828e-09 ? x : kSinOne(x); if (!(a < Infinity)) return NaN; const n = quarter(x) & 3; return n === 0 ? kSin(y0, y1) : n === 1 ? kCos(y0, y1) : n === 2 ? -kSin(y0, y1) : -kCos(y0, y1); }
const kSinOne = (x) => { const z = x * x, v = z * x, r = 8.33333333332248946124e-03 + z * (-1.98412698298579493134e-04 + z * (2.75573137070700676789e-06 + z * (-2.50507602534068634195e-08 + z * 1.58969099521155010221e-10))); return x + v * (-1.66666666666666324348e-01 + z * r); };
export function cos(x) { const a = abs(x); if (a < 0.7853981) return a < 7.450580596923828e-09 ? 1 : kCos(x, 0); if (!(a < Infinity)) return NaN; const n = quarter(x) & 3; return n === 0 ? kCos(y0, y1) : n === 1 ? -kSin(y0, y1) : n === 2 ? -kCos(y0, y1) : kSin(y0, y1); }
const T0 = [1.33333333333201242699e-01, 5.39682539762260521377e-02, 2.18694882948595424599e-02, 8.86323982359930005737e-03, 3.59207910759131235356e-03, 1.45620945432529025516e-03, 5.88041240820264096874e-04, 2.46463134818469906812e-04, 7.81794442939557092300e-05, 7.14072491382608190305e-05, -1.85586374855275456654e-05, 2.59073051863633712884e-05];
function kTan(x, y, odd) { // odd: minus one over it
  const neg = x < 0, big = abs(x) >= 0.6744; if (big) { if (neg) { x = -x; y = -y; } x = (7.85398163397448278999e-01 - x) + (3.06161699786838301793e-17 - y); y = 0; } const z = x * x, w = z * z, T = T0, r0 = T[0] + w * (T[2] + w * (T[4] + w * (T[6] + w * (T[8] + w * T[10])))), v0 = z * (T[1] + w * (T[3] + w * (T[5] + w * (T[7] + w * (T[9] + w * T[11]))))), s = z * x; let r = y + z * (s * (r0 + v0) + y); r += 3.33333333333334091986e-01 * s; const u = x + r;
  if (big) { const v = odd ? -1 : 1; return (neg ? -1 : 1) * (v - 2 * (x - (u * u / (u + v) - r))); } if (!odd) return u; const a = top(u), v = r - (a - x), q = -1 / u, t = top(q); return t + q * (1 + t * a + t * v);
}
export function tan(x) { const a = abs(x); if (a < 0.7853981) return a < 3.725290298461914e-09 ? x : kTan(x, 0, false); if (!(a < Infinity)) return NaN; const n = quarter(x); return kTan(y0, y1, (n & 1) === 1); }

// ---- the way back
const A = [3.33333333333329318027e-01, -1.99999999998764832476e-01, 1.42857142725034663711e-01, -1.11111104054623557880e-01, 9.09088713343650656196e-02, -7.69187620504482999495e-02, 6.66107313738753120669e-02, -5.83357013379057348645e-02, 4.97687799461593236017e-02, -3.65315727442169155270e-02, 1.62858201153657823623e-02];
const [A0, A1, A2, A3, A4, A5, A6, A7, A8, A9, A10] = A;
export function atan(x) {
  let a = abs(x), h = 0, l = 0, id = false; if (a !== a) return NaN; if (a >= 1.8014398509481984e16) return x > 0 ? 1.5707963267948966 : -1.5707963267948966; if (a < 7.450580596923828e-09) return x;
  if (a >= 0.4375) { id = true; if (a < 1.1875) { if (a < 0.6875) { h = 4.63647609000806093515e-01; l = 2.26987774529616870924e-17; a = (2 * a - 1) / (2 + a); } else { h = 7.85398163397448278999e-01; l = 3.06161699786838301793e-17; a = (a - 1) / (a + 1); } } else if (a < 2.4375) { h = 9.82793723247329054082e-01; l = 1.39033110312309984516e-17; a = (a - 1.5) / (1 + 1.5 * a); } else { h = 1.57079632679489655800; l = 6.12323399573676603587e-17; a = -1 / a; } }
  const z = a * a, v = z * z, s1 = z * (A0 + v * (A2 + v * (A4 + v * (A6 + v * (A8 + v * A10))))), s2 = v * (A1 + v * (A3 + v * (A5 + v * (A7 + v * A9)))); if (!id) { const r = a - a * (s1 + s2); return x < 0 ? -r : r; } const r = h - ((a * (s1 + s2) - l) - a); return x < 0 ? -r : r;
}
export function atan2(y, x) {
  if (x !== x || y !== y) return NaN; if (x === 1) return atan(y); const neg = hi(x) < 0, down = hi(y) < 0; if (y === 0) return neg ? (down ? -N.PI : N.PI) : y; if (x === 0) return down ? -1.5707963267948966 : 1.5707963267948966;
  if (abs(x) === Infinity) return abs(y) === Infinity ? (neg ? 2.356194490192345 : 0.7853981633974483) * (down ? -1 : 1) : (neg ? N.PI : 0) * (down ? -1 : 1); if (abs(y) === Infinity) return down ? -1.5707963267948966 : 1.5707963267948966;
  const k = ((hi(y) & 0x7fffffff) - (hi(x) & 0x7fffffff)) >> 20; let z = k > 60 ? 1.5707963267948966 : neg && k < -60 ? 0 : atan(abs(y / x)); if (!neg) return down ? -z : z; z = z - 1.2246467991473531772e-16; return down ? z - N.PI : N.PI - z;
}
const ratio = (t) => t * (1.66666666666666657415e-01 + t * (-3.25565818622400915405e-01 + t * (2.01212532134862925881e-01 + t * (-4.00555345006794114027e-02 + t * (7.91534994289814532176e-04 + t * 3.47933107596021167570e-05))))) / (1 + t * (-2.40339491173441421878 + t * (2.02094576023350569471 + t * (-6.88283971605453293030e-01 + t * 7.70381505559019352791e-02))));
export function asin(x) { const a = abs(x); if (a > 1 || a !== a) return NaN; if (a < 0.5) return a < 7.450580596923828e-09 ? x : x + x * ratio(x * x); if (a === 1) return x * 1.5707963267948966; const t = (1 - a) * 0.5, r = ratio(t), s = sqrt(t); let v; if (a >= 0.975) v = 1.5707963267948966 - (2 * (s + s * r) - 6.123233995736766e-17); else { const q = top(s), c = (t - q * q) / (s + q); v = 0.78539816339744827900 - ((2 * s * r - (6.123233995736766e-17 - 2 * c)) - (0.78539816339744827900 - 2 * q)); } return x > 0 ? v : -v; }
export function acos(x) { const a = abs(x); if (a > 1 || a !== a) return NaN; if (x === 1) return 0; if (x === -1) return N.PI; if (a < 0.5) return a <= 6.938893903907228e-18 ? 1.5707963267948966 : 1.5707963267948966 - (x - (6.123233995736766e-17 - x * ratio(x * x))); if (x < 0) { const z = (1 + x) * 0.5, s = sqrt(z); return N.PI - 2 * (s + (ratio(z) * s - 6.123233995736766e-17)); } const z = (1 - x) * 0.5, s = sqrt(z), d = top(s), c = (z - d * d) / (s + d); return 2 * (d + (ratio(z) * s + c)); }

// ---- growth and powers
export function exp(x) {
  const a = abs(x); if (x !== x) return x; if (x > 709.782712893384) return Infinity; if (x < -745.1332191019411) return 0; let h = 0, l = 0, k = 0;
  if (a > 0.34657359027997264) { if (a < 1.0397207708399179) { if (x > 0) { h = x - 6.93147180369123816490e-01; l = 1.90821492927058770002e-10; k = 1; } else { h = x + 6.93147180369123816490e-01; l = -1.90821492927058770002e-10; k = -1; } } else { k = (1.44269504088896338700 * x + (x < 0 ? -0.5 : 0.5)) | 0; h = x - k * 6.93147180369123816490e-01; l = k * 1.90821492927058770002e-10; } x = h - l; } else if (a < 3.725290298461914e-09) return 1 + x;
  const t = x * x, c = x - t * (1.66666666666666019037e-01 + t * (-2.77777777770155933842e-03 + t * (6.61375632143793436117e-05 + t * (-1.65339022054652515390e-06 + t * 4.13813679705723846039e-08)))); if (k === 0) return 1 - ((x * c) / (c - 2) - x); const y = 1 - ((l - (x * c) / (2 - c)) - h); return k >= -1021 ? (k === 1024 ? scaled(y, 1023) * 2 : scaled(y, k)) : scaled(y, k + 1000) * 9.33263618503218878990e-302;
}
export function log(x) {
  if (x === 0) return -Infinity; if (!(x > 0)) return NaN; if (x === Infinity) return x; let k = 0; if (x < 2.2250738585072014e-308) { k = -54; x *= 1.8014398509481984e16; } let h = hi(x); k += (h >> 20) - 1023; h &= 0xfffff; let i = (h + 0x95f64) & 0x100000; f[0] = x; w[1] = h | (i ^ 0x3ff00000); x = f[0]; k += i >> 20; const g = x - 1;
  if ((0xfffff & (2 + h)) < 3) { if (g === 0) return k === 0 ? 0 : k * 6.93147180369123816490e-01 + k * 1.90821492927058770002e-10; const R = g * g * (0.5 - 0.33333333333333333 * g); return k === 0 ? g - R : k * 6.93147180369123816490e-01 - ((R - k * 1.90821492927058770002e-10) - g); }
  const s = g / (2 + g), z = s * s, q = z * z, j = 0x6b851 - h; i = (h - 0x6147a) | j; const R = z * (6.666666666666735130e-01 + q * (2.857142874366239149e-01 + q * (1.818357216161805012e-01 + q * 1.479819860511658591e-01))) + q * (3.999999999940941908e-01 + q * (2.222219843214978396e-01 + q * 1.531383769920937332e-01));
  if (i > 0) { const m = 0.5 * g * g; return k === 0 ? g - (m - s * (m + R)) : k * 6.93147180369123816490e-01 - ((m - (s * (m + R) + k * 1.90821492927058770002e-10)) - g); } return k === 0 ? g - s * (g - R) : k * 6.93147180369123816490e-01 - ((s * (g - R) - k * 1.90821492927058770002e-10) - g);
}
// Powers. A square is multiplied out; the rest go through a logarithm kept in two parts, so nothing is lost on the way.
export function pow(x, y) {
  if (y === 2) return x * x; if (y === 1) return x; if (y === 0) return 1; if (x !== x || y !== y) return NaN; if (y === 0.5) return x === -Infinity ? Infinity : sqrt(x + 0); if (y === -1) return 1 / x; const whole = floor(y) === y;
  if (x === 0 || abs(x) === Infinity || abs(y) === Infinity) return N.pow(x, y); // no rounding in these
  let sign = 1; if (x < 0) { if (!whole) return NaN; if (y % 2) sign = -1; x = -x; } if (x === 1) return sign;
  let n = 0; if (x < 2.2250738585072014e-308) { x *= 9007199254740992; n = -53; } let j = hi(x); n += (j >> 20) - 1023; j &= 0xfffff; let ix = j | 0x3ff00000, k = 0; if (j > 0x3988e) { if (j < 0xbb67a) k = 1; else { n++; ix -= 0x100000; } } f[0] = x; w[1] = ix; const ax = f[0];
  const bp = k ? 1.5 : 1, u = ax - bp, v = 1 / (ax + bp), ss = u * v, sh = top(ss); f[0] = 0; w[1] = ((ix >> 1) | 0x20000000) + 0x00080000 + (k << 18); const th0 = f[0], tl0 = ax - (th0 - bp), sl = v * ((u - sh * th0) - sh * tl0); let s2 = ss * ss, r = s2 * s2 * (5.99999999999994648725e-01 + s2 * (4.28571428578550184252e-01 + s2 * (3.33333329818377432918e-01 + s2 * (2.72728123808534006489e-01 + s2 * (2.30660745775561754067e-01 + s2 * 2.06975017800338417784e-01))))); r += sl * (sh + ss); s2 = sh * sh;
  const th = top(3 + s2 + r), tl = r - ((th - 3) - s2), U = sh * th, V = sl * th + tl * ss, ph = top(U + V), pl = V - (ph - U), zh = 9.61796700954437255859e-01 * ph, zl = -7.02846165095275826516e-09 * ph + pl * 9.61796693925975554329e-01 + (k ? 1.35003920212974897128e-08 : 0), dh = k ? 5.84962487220764160156e-01 : 0, t1 = top(((zh + zl) + dh) + n), t2 = zl - (((t1 - n) - dh) - zh); // the logarithm to base two, in two parts
  const yh = top(y), pL = (y - yh) * t1 + y * t2, pH = yh * t1, z = pL + pH; if (z >= 1024) return sign * Infinity; if (z < -1074) return sign * 0; const m = z > 0.5 || z < -0.5 ? floor(z + 0.5) : 0, H = pH - m, t = top(pL + H), a = t * 6.93147182464599609375e-01, b = (pL - (t - H)) * 6.93147180559945286227e-01 + t * -1.90465429995776804525e-09, q = a + b, c = b - (q - a), tt = q * q, e = q - tt * (1.66666666666666019037e-01 + tt * (-2.77777777770155933842e-03 + tt * (6.61375632143793436117e-05 + tt * (-1.65339022054652515390e-06 + tt * 4.13813679705723846039e-08)))), rr = (q * e) / (e - 2) - (c + q * c), o = 1 - (rr - q);
  return sign * (m >= -1021 && m < 1024 ? scaled(o, m) : m >= 1024 ? scaled(o, m - 1) * 2 : scaled(o, m + 60) * 8.673617379884035e-19);
}
// How far: the largest part is taken out first, and what each sum rounds away is carried along.
export function hypot(a, b = 0, c, d) {
  if (d !== undefined) throw new Error('three at most'); a = abs(a); b = abs(b); const m = c === undefined ? max(a, b) : max(a, b, abs(c)); if (m === 0 || !(m < Infinity)) return m; a /= m; b /= m; let s = a * a, n = b * b, p = s + n; if (c === undefined) return sqrt(p) * m; const k = (p - s) - n; s = p; c /= m; n = c * c - k; p = s + n; return sqrt(p) * m;
}
const no = (n) => () => { throw new Error(`Math.${n} is not the same everywhere`); };
export const EXACT = Object.freeze({ PI: N.PI, E: N.E, LN2: N.LN2, SQRT2: N.SQRT2, SQRT1_2: N.SQRT1_2, floor, abs, sqrt, min, max, ceil: N.ceil, round: N.round, trunc: N.trunc, sign: N.sign, imul: N.imul, fround: N.fround, sin, cos, tan, asin, acos, atan, atan2, exp, log, pow, hypot, random: no('random'), cbrt: no('cbrt'), log2: no('log2'), log10: no('log10'), sinh: no('sinh'), cosh: no('cosh'), tanh: no('tanh') });

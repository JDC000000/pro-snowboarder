// The painted look of the party: how far the picture is a painting (ink lines, hard edges of light, one bold colour behind), 0 in the ride and 1 once he has crossed the line. One number for every material and for the last pass over the picture.
export const PAINT = { value: 0 };
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const paintAt = (since) => ss(0, 0.9, since); // since: seconds since the finish line, far below nothing before it
export const BEHIND = { value: [0.1, 0.2, 0.5] }; // the colour of the zone being ridden, for every material (world.js sets it)
// What stands behind the party in each zone: one bold colour, light at the snow and deep at the top of the sky, linear light
export const BACK = { 'x-games': [0.10, 0.12, 0.55], seymour: [0.62, 0.10, 0.36], callahan: [0.05, 0.42, 0.44], 'peak-chair': [0.10, 0.45, 0.60], backcountry: [0.10, 0.34, 0.16] };
// The brush, for any shader that also has AIR_GLSL. Every step is as wide as a pixel at its edge, so it neither shimmers nor shows stairs.
export const PAINT_GLSL = /* glsl */`uniform float uPaint; uniform vec3 uBack;
float pLum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float pDay() { return max(0.02, pLum(uHaze[0] + uHaze[1]) * 0.5); } // how light the hour is
float pCut(float at, float v, float soft) { float w = max(fwidth(v), soft); return smoothstep(at - w, at + w, v); } // a crisp border
float pStep(float v, float n) { float q = v * n, w = clamp(fwidth(q), 0.03, 0.5), f = fract(q); return (floor(q) + smoothstep(0.5 - w, 0.5 + w, f)) / n; } // a few values instead of all of them
vec3 pBack(float v) { vec3 h = uBack / max(pLum(uBack), 1e-3); float L = pDay() * mix(0.16, 1.75, v); vec3 s = uSunCol / max(pLum(uSunCol), 1e-3); return mix(h, mix(vec3(1.0), s, 0.75), 0.06 + 0.80 * v * v) * L; } // the one colour behind, from its deepest (0) to its palest (1)
float pTone(vec3 c) { return clamp(0.50 + 0.21 * log2(max(pLum(c), 1e-5) / pDay()), 0.0, 1.0); }
`;

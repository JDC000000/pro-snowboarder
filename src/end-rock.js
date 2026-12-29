import * as THREE from 'three'; import { ACT, POSE, danceAt, ss, mix, clamp, V } from './finale-acts.js';
export const T = { go: ACT.cut, big: ACT.cut + 2.4, home: ACT.cut + 3.4, dance: ACT.cut + 4 };
export const spots = (plan) => ({ goal: plan.ring, home: plan.ring, room: 3.6, clear: null });
export function make(ctx) { return { ready: true, at(w, c) { const at = c.W(...c.spots.home), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI); return { at, q, pose: w > T.dance ? danceAt(c.beat - c.d0, '', c.turn) : POSE.hero(w), seen: true, wet: 0, shade: true }; }, draw() {}, warm() {}, hide() {}, dispose() {} }; }
export function shot(w, info, h) { const [x, z] = info.spots.home; return { from: h.at([x + 0.2, z - 5.6 * h.far], 1.4), to: h.at([x, z], 1.2), fov: 42, cut: 1 }; }

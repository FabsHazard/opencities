// Lets people walk on the courts, stairs and lawns around the Hamilton New Zealand Temple and in the two enclosed gardens at Hamilton Gardens. The map's own ground lies lower there, so without this people would sink under the paving.
// It writes `floors` in scene.json: strips about 2 m wide, wherever the gardens are higher than the map. Run it last, after `npm run landmark`, because `npm run new` leaves them out.
//   node --experimental-strip-types site/scripts/art/hamilton-floors.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { bare, bedZ, COURT, high, L, LANDING, lawnZ, SEA, SIDE, SPOT, STREET, walkZ } from "./hamilton-temple-plan.mjs";

const { PI, abs, cos, max, min, round, sin } = Math, PLACE = new URL("../../../places/nz/hamilton/", import.meta.url), file = new URL("scene.json", PLACE), scene = JSON.parse(readFileSync(file, "utf8")), { center } = JSON.parse(readFileSync(new URL("place.json", PLACE), "utf8")), wide = 111320 * cos((center[0] * PI) / 180), up = groundOf(scene.hills), low = scene.hills.low ?? 0, floors = [];
/** Leaves out the points that lie on the line between the two around them, within 3 cm. */
const thin = (line) => { let far = 0, at = 0; const [a, b] = [line[0], line.at(-1)]; line.forEach(([x, z], i) => { const d = abs(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1) - z); if (d > far) [far, at] = [d, i]; }); return far > 0.03 ? [...thin(line.slice(0, at + 1)).slice(0, -1), ...thin(line.slice(at))] : [a, b]; };
/** One strip along `v` at `u`. `top` gives its height above the sea, or null where there is none. `turn` leads from the garden's directions to east and north. */
function strip([lat, lon], turn, u, v0, v1, w, top) {
  const E = (lon - center[1]) * wide, N = (lat - center[0]) * 111320, spot = (v) => { const [x, y] = turn(u, v); return [E + x, N + y]; }; let line = [];
  const end = () => { if (line.length > 1) floors.push([w, ...thin(line).flatMap(([v, z]) => { const [x, y] = spot(v); return [round(x * 2), round(y * 2), round((z - low) * 20) / 10]; })]); line = []; };
  for (let v = v0; v <= v1 + 1e-6; v += 0.5) { const z = top(u, v), [x, y] = spot(v); if (z !== null && z - low - up(x, -y) > 0.04) line.push([v, z]); else end(); } end();
}

// ---- The temple ----
const at = (f) => (u, v) => { const z = f(u, v); return z === null ? null : z + SEA; }, lay = (us, v0, v1, w, f) => { for (const u of us) strip(SPOT, L, u, v0, v1, w, at(f)); }, every = (a, b, s) => Array.from({ length: round((b - a) / s) + 1 }, (_, i) => a + i * s);
const down = (v, a, b, x, y) => x + ((y - x) * max(0, min(1, (v - a) / (b - a))));
lay([-8.58, 8.4], 35, 90.5, 2, (_, v) => (v > 88 ? SIDE : walkZ(v)) + 0.03); lay([-5, -2.7, -0.35, 2, 4.6, -6.9, 6.7], 38.5, 85.5, 2.3, (_, v) => (v > 82.4 ? -6.35 : lawnZ(v)) + 0.06);
lay([-3.1, -1, 1.1, 3.3], 85.7, 98.4, 2.2, (_, v) => (v < 88.3 ? SIDE + 0.02 : v < 90.5 ? LANDING : v < 92.5 ? down(v, 90.5, 92.5, LANDING, STREET + 0.05) : STREET + 0.06)); lay([-12, -9.7, -7.4, -5.2, 5.4, 7.6, 9.8, 12], 92.7, 98.4, 2.3, () => STREET + 0.06); lay([-5.7, 5.7], 88.4, 90.5, 2, () => SIDE);
lay([-13.4, -11.2, 11.2, 13.2], 40, 91.5, 2.2, (_, v) => bedZ(v) + 0.06);
const inTemple = (u, v) => (u > -14 && u < 12.8 && v > -37.8 && v < 20.4) || (u > -7.8 && u < 11.3 && v > -59.2 && v <= -37.8);
lay(every(-26, 25.4, 2.14), -142, 39, 2.3, (u, v) => (inTemple(u, v) ? null : u > -3.6 && u < 2.6 && v < 24.7 && v > 20 ? (v < 22.4 ? 2.75 : down(v, 22.4, 24.6, 2.75, COURT)) : v > 16.8 && v < 24.8 && u > -19.4 && u < 18 ? 1.9 : v > 24.8 ? COURT + 0.06 : max(bare(u, v), u < -13.6 ? 1.15 : -9) + 0.08));
lay(every(27.6, 53.8, 2.18), -140, 16.4, 2.3, (u, v) => bare(u, v) + 0.1); lay(every(-9, 13, 2.2), -160, -142, 2.3, (u, v) => (abs(u - 2) < 12 - (v + 142) * -0.32 ? bare(u, v) + 0.1 : null));

// ---- Hamilton Gardens ----
const GARDEN = [-37.807086, 175.302759], T = (5.3 * PI) / 180, G = (a, b) => [a * cos(T) + b * sin(T), b * cos(T) - a * sin(T)];
for (const a of every(-15, 15.4, 2.17)) strip(GARDEN, G, a, -17.4, 17.2, 2.3, () => 20.66); for (const a of every(-14.8, 15, 2.13)) strip(GARDEN, G, a, 20.2, 22.4, 2.3, () => 22.96); for (const s of [-1, 1]) strip(GARDEN, (b, a) => G(a, b), 18.7, s < 0 ? -8.4 : 3.4, s < 0 ? -3 : 9, 2, (_, a) => 20.6 + 2.3 * max(0, min(1, (6.9 + 1.9 - abs(a - 0.2)) / 3.4))); for (const a of every(22.2, 42.4, 2.02)) strip(GARDEN, G, a, -5.6, 25.6, 2.2, () => 23.34);
writeFileSync(file, JSON.stringify({ ...scene, floors })); console.log(`${floors.length} floors to walk on, ${round(JSON.stringify(floors).length / 1024)} KB`);

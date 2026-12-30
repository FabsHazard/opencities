// The four-legged structure on the aquarium's plaza in Draper, as a simple shape on purpose: four plain legs, a plain white roof with an opening in its middle, and a plain mast through it.
// Its footprint and heights are measured in the public domain USGS 3DEP laser scan of 2023, which misses the thin tip of the mast. The mast goes on to the published height of 165 feet.
// Its roof is a few flat pieces, and its lights, speakers, panels and joints are left out, because it was built as a stage in 2009.
//   node site/scripts/art/draper-claw.mjs OUT.glb   after draper-ground.mjs
import { AT, CLAW } from "./draper-plaza.mjs";
import { kit } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { hypot } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/draper-claw.mjs OUT.glb");
const k = kit(), { ground } = grounds("us/draper", AT), [cx, cy] = CLAW, low = ground(cx + 20, cy - 24), Z = (h) => h + low + 0.5, WHITE = "paint #eceae4", UNDER = "paint #c9c6bd", STEEL = "metal #8b9094", FOOT = "concrete #c4c1b8", bar0 = k.bar; k.bar = (m, a, b, w, h = w) => bar0(m, a, b, -w, h);
/** The roof over one quarter, from the opening outward: spots as [from the middle to the east, to the north, height over the plaza]. */
const ROWS = [
  [[5, 0, 28.6], [7.4, 0, 29.6], [9.7, 0, 29.2]], [[5, 4.6, 29.6], [7.8, 4.8, 30.2], [10.1, 4.6, 28.4]], [[4.6, 6.8, 30.8], [9, 8.4, 30.1], [13.1, 7.8, 27.3]], [[3.6, 7.8, 30.9], [9.2, 12, 29.8], [13.4, 13.6, 27.8]],
  [[2.8, 8.2, 30.4], [7.6, 13.4, 29.2], [10.2, 17.4, 27.6]], [[1.8, 8.4, 29.8], [4.4, 11.8, 29.9], [5.6, 14.9, 27.3]], [[0, 8.4, 29.3], [0, 11.4, 30], [0, 13.9, 28.2]],
];
/** One leg: the white roof runs down its upper part, and plain steel goes on to the ground. */
const LEG = [[11.6, 15.6, 27.9, 3.1], [13.2, 18.6, 25.6, 2.3], [14.9, 21.2, 22.6, 1.7], [16.3, 23.4, 19.6, 1.35], [17.4, 25.1, 16.6, 1.1]], BARE = [[17.2, 24.9, 17, 0.95], [18.2, 26.5, 13.2, 0.8], [19.2, 28, 8.6, 0.7], [20.1, 29.3, 3.4, 0.62], [20.4, 29.7, 1.6, 0.62]];
for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
  const at = ([x, y, z], drop = 0) => [cx + sx * x, cy + sy * y, Z(z - drop)], turn = sx * sy > 0, quad = (m, a, b, c, d) => (turn ? k.quad(m, a, b, c, d) : k.quad(m, d, c, b, a));
  for (let i = 0; i + 1 < ROWS.length; i++) { const p = ROWS[i], q = ROWS[i + 1]; for (let j = 0; j < 2; j++) { quad(WHITE, at(p[j]), at(p[j + 1]), at(q[j + 1]), at(q[j])); quad(UNDER, at(q[j], 0.35), at(q[j + 1], 0.35), at(p[j + 1], 0.35), at(p[j], 0.35)); } for (const j of [0, 2]) { const e = [at(p[j]), at(q[j]), at(q[j], 0.35), at(p[j], 0.35)]; quad(WHITE, ...(j ? e.reverse() : e)); } }
  // Across the leg its two edges stand on both sides of its line.
  const side = (l, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], L = hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / L, -(b[0] - a[0]) / L]; }, edge = (l, i, s, down = 0, more = 1) => { const [x, y, z, w] = l[i], n = side(l, i); return at([x + n[0] * w * s * more, y + n[1] * w * s * more, z], down); };
  const top = [[13.4, 13.6, 27.8], [9.2, 12, 29.8], [10.2, 17.4, 27.6]]; quad(WHITE, at(top[1]), at(top[0]), edge(LEG, 0, 1), at(LEG[0])); quad(WHITE, at(top[2]), at(top[1]), at(LEG[0]), edge(LEG, 0, -1));
  for (let i = 0; i + 1 < LEG.length; i++) { const r = (j, s) => edge(LEG, j, s, 0.55), m = (j) => at(LEG[j]); quad(WHITE, m(i), r(i, 1), r(i + 1, 1), m(i + 1)); quad(WHITE, r(i, -1), m(i), m(i + 1), r(i + 1, -1)); quad(UNDER, r(i, 1), r(i, -1), r(i + 1, -1), r(i + 1, 1)); }
  { const r = (s) => edge(LEG, 0, s, 0.55); quad(WHITE, edge(LEG, 0, 1), r(1), at(LEG[0]), at(LEG[0])); quad(WHITE, r(-1), edge(LEG, 0, -1), at(LEG[0]), at(LEG[0])); }
  // The steel under it: a plain tapering box from the roof to the foot.
  const beam = [[8.4, 11, 28.6, 1.3, 2.2], [11.6, 15.6, 26.5, 1.3, 2.1], [14.9, 21.2, 21.6, 1.1, 1.9], ...BARE.map((b, i) => [...b, 1.7 - i * 0.1])];
  for (let i = 0; i + 1 < beam.length; i++) { const f = (j, s, d) => { const [x, y, z, w, deep] = beam[j], n = side(beam, j), a = beam[Math.max(0, j - 1)], b = beam[Math.min(beam.length - 1, j + 1)], run = hypot(b[0] - a[0], b[1] - a[1]), fall = a[2] - b[2], L = hypot(run, fall), back = [(b[0] - a[0]) / run, (b[1] - a[1]) / run]; return at([x + n[0] * w * s - (d ? (back[0] * fall * deep) / L : 0), y + n[1] * w * s - (d ? (back[1] * fall * deep) / L : 0), z - 0.5 - (d ? (run * deep) / L : 0)]); }; quad(STEEL, f(i, -1, 0), f(i, 1, 0), f(i + 1, 1, 0), f(i + 1, -1, 0)); quad(STEEL, f(i, 1, 1), f(i, -1, 1), f(i + 1, -1, 1), f(i + 1, 1, 1)); quad(STEEL, f(i, 1, 0), f(i, 1, 1), f(i + 1, 1, 1), f(i + 1, 1, 0)); quad(STEEL, f(i, -1, 1), f(i, -1, 0), f(i + 1, -1, 0), f(i + 1, -1, 1)); }
  { const [fx, fy] = [cx + sx * 20.3, cy + sy * 29.4], g = ground(fx, fy), a = Math.atan2(sy * 29.4 - sy * 25, sx * 20.3 - sx * 17.3), sq = (w, h) => [[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [fx + (u * Math.cos(a) - v * Math.sin(a)) * w, fy + (u * Math.sin(a) + v * Math.cos(a)) * w]), g + h]; k.skin(FOOT, [sq(2.3, -0.8), sq(2.3, 0.45)]); k.skin(STEEL, [sq(1.35, 0.45), sq(0.85, 3.1)]); }
  k.bar(STEEL, at([4.4, 6.6, 30.3]), [cx + sx * 0.7, cy + sy * 0.7, Z(30.4)], 0.5, 0.7);
}
// The mast, plain and square, from over people's heads to its tip.
const sq = (w, h) => [[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [cx + (u - v) * w * 0.7, cy + (u + v) * w * 0.7]), Z(h)]; k.skin("paint #5f7690", [sq(0.35, 6.6), sq(0.95, 9), sq(1.15, 30), sq(0.95, 36), sq(0.45, 43.5)], { base: true }); k.skin(STEEL, [sq(0.3, 43.4), sq(0.05, 49.8)]);
k.save(out, { crease: 40 });

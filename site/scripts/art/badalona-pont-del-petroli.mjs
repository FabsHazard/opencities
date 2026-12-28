// The Pont del Petroli in Badalona, a pier of 1965 where tankers unloaded, and a walk out over the sea since 2009: its deck, slanted piles, railings and the platform at its end.
// Where it stands follows OpenStreetMap. Its width, piles and platform follow the figures on Catalan Wikipedia, and the deck's height the laser scan of the ICGC. The beams, railings and gate were drawn by eye from openly licensed photos on Wikimedia Commons.
// The scene also gets a floor on the deck, so people can walk out over the sea. Run this again after npm run new, as often as needed.
// Run with: node site/scripts/art/badalona-pont-del-petroli.mjs places/es/badalona
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { around } from "./scan-ground.mjs";
import { glb, shape } from "./tools.mjs";

const { ceil, hypot, round } = Math;
const [folder, keep] = process.argv.slice(2), read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { center } = read("place.json");
const SHORE = [41.4413434, 2.2465376], END = [41.4401745, 2.2489684];
const WOOD = "paint #8a6a50", CONCRETE = "concrete #b9b5aa", PILE = "metal #6f5a4c", RAIL = "metal #8d7f70", DARK = "metal #5a5149";
/** The deck's height over the sea, half its width, and how far apart its rows of piles stand, in meters. */
const D = 6.3, W = 1.6, ROW = 15;

// The model counts from the sea end, because the light version that people see from far away lays whatever is lower than its foot flat on the ground. Every spot is `t` meters out from the shore, `v` meters to the left and `h` meters above the sea.
const map = around(END, center), [e, n] = map.from(SHORE).map((d) => -d), LONG = hypot(e, n), u = [e / LONG, n / LONG], side = [-u[1], u[0]], { hills } = read("scene.json"), base = map.land(hills)([0, 0]), s = shape();
const flat = (t, v) => [(t - LONG) * u[0] + v * side[0], (t - LONG) * u[1] + v * side[1]], P = (t, v, h) => { const [x, y] = flat(t, v); return [x, h - base, -y]; };
const block = (m, t0, t1, v0, v1, h0, h1) => s.skin(m, [h0, h1].map((h) => [[t0, v1], [t0, v0], [t1, v0], [t1, v1]].map(([t, v]) => P(t, v, h))), { base: true });
const bar = (m, a, b, w, h) => s.bar(m, P(...a), P(...b), w, h);
const HEAD = LONG - 10, WIDE = 5;

// Planks between two edges of concrete, on two beams.
block(CONCRETE, 0, HEAD, -W, W, D - 0.2, D - 0.03);
block(WOOD, 0, HEAD, -W + 0.32, W - 0.32, D - 0.05, D + 0.02);
for (const v of [-0.85, 0.85]) block(CONCRETE, 0, HEAD, v - 0.25, v + 0.25, D - 1.05, D - 0.2);
// Every row is a crosshead on two piles that lean apart along the pier. Two of the rows have four.
for (let i = 1, t = ROW / 2; t < HEAD - 4; i++, t += ROW) {
  block(CONCRETE, t - 0.6, t + 0.6, -W, W, D - 1.75, D - 1.05);
  const leans = i === 6 || i === 11 ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : [[-1, -1], [1, 1]];
  for (const [along, across] of leans) bar(PILE, [t + along * 0.4, across * 1.1, D - 1.7], [t + along * 2, across * 1.35, -2.5], 0.39);
}
// The platform where ships tied up, on twenty piles.
block(CONCRETE, HEAD, LONG, -WIDE, WIDE, D - 0.7, D - 0.03); block(WOOD, HEAD + 0.4, LONG - 0.4, -WIDE + 0.4, WIDE - 0.4, D - 0.05, D + 0.02);
for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) bar(PILE, [HEAD + 1 + i * 2.67, -4.2 + j * 2.1, D - 0.6], [HEAD + 1 + i * 2.67 + (i < 2 ? -0.5 : 0.5), -4.2 + j * 2.1, -2.5], 0.39);

/** A railing along one edge. Its posts lean out and then back in under a round handrail, with thin wires between them. `out` points away from the deck. */
function rail(a, b, out) {
  const count = ceil(hypot(b[0] - a[0], b[1] - a[1]) / 2.5), at = (k, far, h) => [a[0] + (b[0] - a[0]) * k + out[0] * far, a[1] + (b[1] - a[1]) * k + out[1] * far, D + h];
  for (let i = 0; i <= count; i++) { const k = i / count; bar(RAIL, at(k, -0.1, 0), at(k, 0.02, 0.8), 0.08, 0.05); bar(RAIL, at(k, 0.02, 0.8), at(k, -0.14, 1.1), 0.08, 0.05); }
  bar(RAIL, at(0, -0.16, 1.12), at(1, -0.16, 1.12), 0.09);
  for (const [h, far] of [[0.2, -0.07], [0.4, -0.04], [0.6, -0.01], [0.8, 0.02]]) bar(DARK, at(0, far, h), at(1, far, h), 0.02);
}
for (const v of [-1, 1]) {
  rail([0, v * W], [HEAD, v * W], [0, v]); rail([HEAD, v * WIDE], [LONG, v * WIDE], [0, v]);
  rail([HEAD, v * W], [HEAD, v * WIDE], [-1, 0]);
  // The gate that closes the pier when the sea is rough: an open frame, wider than the deck.
  bar(DARK, [38, v * W * 0.98, D], [38, v * W * 0.98, D + 2.5], 0.12);
}
rail([LONG, -WIDE], [LONG, WIDE], [1, 0]);
bar(DARK, [38, -2.3, D + 2.5], [38, 2.3, D + 2.5], 0.14); bar(DARK, [38, -2.3, D + 2.2], [38, 2.3, D + 2.2], 0.08);
// The light at its end.
bar(DARK, [LONG - 1.2, 0, D], [LONG - 1.2, 0, D + 4.2], 0.16); block("lamp #ffdf9a", LONG - 1.4, LONG - 1, -0.2, 0.2, D + 4.2, D + 4.7);

const floor = (width, line) => [width, ...line.flatMap(([t, v]) => { const [x, y] = flat(t, v); return [round(2 * (x + map.offset[0])), round(2 * (y + map.offset[1])), +(2 * (D - (hills?.low ?? 0))).toFixed(1)]; })];
const floors = [floor(3, [[-3, 0], [HEAD + 1, 0]]), floor(9.4, [[HEAD, 0], [LONG - 0.3, 0]])], dir = keep ?? mkdtempSync(join(tmpdir(), "petroli-"));
try {
  const file = join(dir, "pont-del-petroli.glb");
  writeFileSync(file, glb(s));
  await addLandmark(folder, file, { id: "pont-del-petroli", name: "Pont del Petroli", building: "w27633216", at: END, replaces: [], open: true, by: "xaviviro", source: "https://ca.wikipedia.org/wiki/Pont_del_Petroli", license: "MIT", credit: "OpenCities, drawn in code from published measurements", notes: "A simple shape drawn in code by site/scripts/art/badalona-pont-del-petroli.mjs. Its place follows OpenStreetMap, its size the published figures and its height the ICGC's laser scan. The beams, railings, gate and colors were estimated from photos." }, console.log);
  writeFileSync(join(folder, "scene.json"), JSON.stringify({ ...read("scene.json"), floors }));
} finally { if (!keep) rmSync(dir, { recursive: true }); }

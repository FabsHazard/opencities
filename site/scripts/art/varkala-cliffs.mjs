// The sea cliffs of Varkala: a red laterite band above green slopes, with fallen boulders at the foot.
// The map's own ground has a height every 10 m, which turns these cliffs into soft green banks. Here every meter becomes a corner. Where each cliff runs is from OpenStreetMap, and how high it is from GEDTM30 through the map's own ground. The slopes, ledges, colors and boulders are estimated from openly licensed photos, listed in places/in/varkala/SOURCES.md.
// The map's own ground is lowered just enough to stay hidden behind them, so run it once after npm run new, without the models that it made before: node site/scripts/art/varkala-cliffs.mjs places/in/varkala
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { drawRock, landOf, noise, sink } from "./crags.mjs";
import { glb, mix } from "./tools.mjs";

const [folder] = process.argv.slice(2), read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { center } = read("place.json");
let scene = read("scene.json");
const { cos, sin, hypot, max, min, PI, round, floor } = Math, unit = (v) => max(0, min(1, v));
const LATERITE = ["#60392d", "#714537", "#805243", "#8f6650", "#9d7d61"], GRASS = ["#41682f", "#4a7034", "#3b602c"], SCRUB = ["#33562a", "#426430"], FOOT = "#3d632d", SOIL = "#8f6e50";

// Each line runs along the middle of the cliff, with the sea on its right. Two models can't share a map id, so the southern half of the longest one has the id of the beach under it.
const CLIFFS = [
  { id: "varkala-cliff", building: "w104721494", name: "Varkala Cliff", line: [[8.7395, 76.69959], [8.73883, 76.69966], [8.7382, 76.70003], [8.73808, 76.70041], [8.73797, 76.70119], [8.73788, 76.70134], [8.7378, 76.70159], [8.73772, 76.70172], [8.7376, 76.7018], [8.73742, 76.70234], [8.73729, 76.70245], [8.737, 76.70282], [8.73687, 76.70288], [8.73656, 76.70312], [8.73639, 76.7033], [8.73608, 76.70384], [8.73545, 76.70428], [8.73477, 76.70467], [8.73429, 76.70523], [8.73411, 76.70525]] },
  { id: "varkala-cliff-north", building: "w104721492", name: "Varkala Cliff", line: [[8.74249, 76.69883], [8.74221, 76.69882], [8.74177, 76.69899], [8.74124, 76.69924], [8.74077, 76.69952], [8.74039, 76.69961], [8.73972, 76.69966], [8.73961, 76.69965], [8.7395, 76.69959]] },
  { id: "varkala-south-cliff", halves: 2, building: "w104725336", also: "r5641402", name: "South Cliff", line: [[8.73248, 76.70647], [8.73237, 76.70667], [8.73218, 76.70671], [8.73138, 76.7071], [8.7312, 76.70726], [8.73085, 76.70745], [8.73078, 76.70756], [8.7305, 76.70779], [8.73034, 76.708], [8.73014, 76.70818], [8.72995, 76.70822], [8.72984, 76.7084], [8.72981, 76.70869], [8.72974, 76.70881], [8.72957, 76.70885], [8.72941, 76.70879], [8.7293, 76.70881], [8.72903, 76.70907], [8.72888, 76.70912], [8.72866, 76.70927], [8.72834, 76.7096], [8.72827, 76.70978], [8.7281, 76.70982], [8.728, 76.71001], [8.72782, 76.71008], [8.72724, 76.71059], [8.72643, 76.7114], [8.72584, 76.71172], [8.72572, 76.71189], [8.72512, 76.71235], [8.72501, 76.71251], [8.72486, 76.71256], [8.72462, 76.71278], [8.7245, 76.71296], [8.7243, 76.7131], [8.72349, 76.71387], [8.72319, 76.7142], [8.72276, 76.71476], [8.72224, 76.7151], [8.72195, 76.71521]] },
];
/** How far each patch reaches toward the sea and inland, in meters. */
const SEA = 20, INLAND = 21;

/** Draws one cliff, in one piece or in two that meet in the middle. */
function draw({ line, id, halves = 1 }, seed) {
  const home = line[line.length >> 1], KX = METERS * cos((home[0] * PI) / 180), to = ([lat, lon]) => [(lon - home[1]) * KX, (lat - home[0]) * METERS], from = ([x, y]) => [home[0] + y / METERS, home[1] + x / KX];
  let land = landOf(scene, center, { home });
  const points = line.map(to);
  // A spot every 2 m along the line, evened out, so the cliff bends instead of folding.
  let path = [];
  for (let i = 0; i + 1 < points.length; i++) { const [a, b] = [points[i], points[i + 1]], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let k = 0; k < n; k++) path.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]); }
  path.push(points.at(-1));
  const mean = (list) => list.reduce((s, v) => s + v, 0) / list.length;
  const even = (list, reach) => list.map((v, i) => { const r = min(reach, i, list.length - 1 - i), near = list.slice(i - r, i + r + 1); return Array.isArray(v) ? v.map((_, k) => mean(near.map((q) => q[k]))) : mean(near); });
  path = even(path, 5);
  // Out to the right of the line is the sea.
  const out = even(path.map((_, i) => { const a = path[max(0, i - 6)], b = path[min(path.length - 1, i + 6)], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; }), 8);
  const beside = (i, d) => path[i].map((v, k) => v + out[i][k] * d);
  const foot = even(path.map((_, i) => min(land(beside(i, 14)), land(beside(i, SEA)))), 6), before = land;
  /** The nearest spot of the line, and how far out to sea from it. */
  const known = new Map(), nearest = (x, y) => {
    const key = `${x},${y}`;
    if (!known.has(key)) { let least = Infinity, at = 0; path.forEach(([a, b], i) => { const d = (x - a) ** 2 + (y - b) ** 2; if (d < least) { least = d; at = i; } }); known.set(key, [at, (x - path[at][0]) * out[at][0] + (y - path[at][1]) * out[at][1]]); }
    return known.get(key);
  };
  /** Where the rim runs, which wanders a few meters, and the share of the height at which the green slope ends and the bare rock begins. */
  const reach = path.map(() => -Infinity), kx = METERS * cos((center[0] * PI) / 180), east = (home[1] - center[1]) * kx, north = (home[0] - center[0]) * METERS;
  // A building at the rim stands on the clifftop, so the rim runs on the sea side of it.
  for (const [, , ...ring] of scene.buildings) {
    const n = ring.length >> 1, corner = (k) => [ring[2 * (k % n)] / 2 - east, ring[2 * (k % n) + 1] / 2 - north], corners = Array.from({ length: n * 5 }, (_, k) => { const p = corner(floor(k / 5)), q = corner(floor(k / 5) + 1); return p.map((v, j) => mix(v, q[j], (k % 5) / 5)); });
    if (hypot(...corners[0]) > 1500) continue;
    const seats = corners.map(([x, y]) => { let least = 900, at = -1; path.forEach(([a, b], i) => { const d = (x - a) ** 2 + (y - b) ** 2; if (d < least) { least = d; at = i; } }); return at < 0 ? null : [at, (x - path[at][0]) * out[at][0] + (y - path[at][1]) * out[at][1]]; }).filter(Boolean);
    if (seats.length < corners.length || mean(seats.map(([, d]) => d)) > 9) continue;
    const far = max(...seats.map(([, d]) => d)), [a, b] = [min(...seats.map(([i]) => i)), max(...seats.map(([i]) => i))];
    for (let i = max(0, a - 3); i <= min(path.length - 1, b + 3); i++) reach[i] = max(reach[i], far + 1.5);
  }
  const rims = even(path.map((_, i) => min(10, max(reach[i], -3.5 + (noise(i / 9, seed + 2) - 0.5) * 7))), 2), top = even(path.map((_, i) => max(land(beside(i, rims[i] - 5)), land(beside(i, rims[i] - 9)))), 4), rimAt = (i) => rims[i], breakAt = (i) => 0.2 + 0.65 * unit((noise(i / 19, seed) * 0.7 + noise(i / 6, seed + 5) * 0.3 - 0.22) * 1.7), FACE = 2.6;
  const ground = (x, y) => {
    const [i, d] = nearest(x, y), low = foot[i], tall = top[i] - low, rim = rimAt(i), share = breakAt(i), slope = min(4 + 10 * share, 17 - rim - FACE), below = d - rim - FACE;
    const cliff = d < rim ? mix(top[i], before([x, y]) + 0.1, unit((rim - d - 2) / 5)) : below < 0 ? mix(top[i], low + tall * share, (d - rim) / FACE) : below < slope ? low + tall * share * (1 - below / slope) ** 1.15 : low;
    // The last meters of a line sink back into the map's own ground.
    const end = unit(min(i, path.length - 1 - i) / 16);
    return mix(before([x, y]), cliff, end * end * (3 - 2 * end));
  };
  const bushes = (x, y) => { const [i, d] = nearest(x, y), past = d - rimAt(i); return past > 3 && past < 15 ? 3.4 * noise(x * 0.16, y * 0.16, 4) + 1.5 : past < -1 ? 1.1 * noise(x * 0.2, y * 0.2, 7) : 0; };
  // Low plants at the foot, and the path that people walk along the rim.
  const paved = ([x, y]) => { const [i, d] = nearest(x, y), past = d - rimAt(i); return past > 4 && ground(x, y) < foot[i] + 0.9 ? `grass ${FOOT}` : past < -2.5 && past > -5.2 ? `stone ${SOIL}` : null; };
  const outline = [...path.map((_, i) => beside(i, -INLAND)), ...path.map((_, i) => beside(i, SEA)).reverse()];
  scene = sink(scene, center, { home, ground }, [{ edge: outline }]);
  land = landOf(scene, center, { home });
  const roll = (k) => { const v = sin(k * 91.7 + seed * 13.1) * 43758.5453; return v - floor(v); }, last = path.length - 1, middle = last >> 1;
  console.log(`${id}: ${last * 2} m long, ${round(min(...top))} to ${round(max(...top))} m high`);
  return Array.from({ length: halves }, (_, half) => {
    // The two halves overlap by a few meters. Only the outline that meets the map's own ground dives under it.
    const [a, b] = halves === 1 ? [0, last] : half ? [middle - 2, last] : [0, middle + 2], spots = Array.from({ length: b - a + 1 }, (_, k) => (half ? b - k : a + k)), inland = spots.map((i) => beside(i, -INLAND)), sea = spots.map((i) => beside(i, SEA));
    // The map puts a model on the ground at its own spot, so that lies on the beach.
    const edge = [...inland, ...sea.toReversed()], rim = halves === 1 ? undefined : [...inland.toReversed(), ...sea], at = beside((a + b) >> 1, SEA), base = land(at);
    const drawn = drawRock({ ground, bushes }, land, { edge, rim, at, base, rock: LATERITE, grass: GRASS, scrub: SCRUB, paved, rough: 2.1, columns: 0.15 });
    // Boulders that fell from the rim lie along the foot.
    for (let i = 14, n = 0; i < last - 14; i += 2 + floor(roll(n) * 7), n++) {
      if (i < a || i > b || (half && i <= middle + 2) || noise(i / 14, seed + 8) < 0.42) continue;
      const r = 0.5 + 1.5 * roll(n + 0.3) ** 2, [x, y] = beside(i, rims[i] + 11 + 3 * roll(n + 0.6)), h = ground(x, y) + r * 0.15, turn = roll(n + 0.8) * 6;
      drawn.g.skin(`cliff ${LATERITE[n % 2]}`, [[0.75, -0.6], [1, 0], [0.8, 0.5], [0.35, 0.82]].map(([w, u], j) => Array.from({ length: 7 }, (_, k) => { const t = turn + (k / 7) * 2 * PI, wide = r * w * (0.8 + 0.45 * roll(n * 7 + k + j * 0.37)); return drawn.at3([x + cos(t) * wide, y + sin(t) * wide * 0.8, h + u * r * 0.85]); })));
    }
    return { file: glb({ sets: drawn.g.sets, normals: drawn.normals }), at: from(at), id: half ? `${id}-${half + 1}` : id };
  });
}

const dir = mkdtempSync(join(tmpdir(), "cliffs-"));
try {
  const drawn = CLIFFS.flatMap(({ name, building, also, ...cliff }, k) => draw(cliff, 11 + k * 20).map((piece, half) => ({ name, building: half ? also : building, ...piece })));
  writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
  for (const { file, id, name, building, at } of drawn) {
    const path = join(dir, `${id}.glb`);
    writeFileSync(path, file);
    if (process.env.KEEP) writeFileSync(join(process.env.KEEP, `${id}.glb`), file);
    await addLandmark(folder, path, {
      id, name, building, at, by: "rajivjc", source: `https://www.openstreetmap.org/${building[0] === "w" ? "way" : "relation"}/${building.slice(1)}`, license: "ODbL-1.0", credit: "OpenStreetMap contributors; OpenGeoHub, GEDTM30 v1.2 (CC BY 4.0)", land: true,
      notes: "Drawn in code by site/scripts/art/varkala-cliffs.mjs. The line of the cliff is from OpenStreetMap and its height from GEDTM30, an estimate from satellites. The ledges, plants, boulders and colors are estimated from openly licensed photos.",
    }, console.log);
  }
} finally { rmSync(dir, { recursive: true }); }

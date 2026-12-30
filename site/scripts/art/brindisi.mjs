// BY=your-github-username node site/scripts/art/brindisi.mjs FOLDER
// Local plans in metres from the top of the Scalinata and the crypt entrance.
// OpenStreetMap outlines and steps, see places/it/brindisi/SOURCES.md for the dimensions and photographs.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, lift, masonry, sides } from "./masonry.mjs";

const folder = process.argv[2], by = process.env.BY;
if (!folder || !by) throw new Error("Give a folder for the models and set BY to your GitHub username.");
mkdirSync(folder, { recursive: true });
const place = fileURLToPath(new URL("../../../places/it/brindisi", import.meta.url));
const { PI, cos, sin } = Math;
const marble = "flood #ebe4d6", stone = "stone #d7cebe", trim = "stone #eee4cf", iron = "metal #3c3934", dark = "metal #42382d";
const carparo = "flood #cba875", ochre = "ashlar #bd9868", cap = "stone #e1c89e", path = "stone #c9b99d";
const point = (x, y, h) => [x, h, -y];
function solid(k, m, plan, bottom, top) {
  k.s.skin(m, [lift(plan, bottom), lift(plan, top)], { cap: false });
  k.lid(m, plan, top);
}
async function save(k, building, id, name, notes, open = false) {
  const columns = building === "n2714492696", file = join(folder, id + ".glb");
  k.turn(columns ? -38.2 : 24.5);
  writeFileSync(file, k.save());
  const source = "https://www.openstreetmap.org/" + ({ n: "node", w: "way", r: "relation" })[building[0]] + "/" + building.slice(1);
  await addLandmark(place, file, { building, id, name, by, source, license: "ODbL-1.0", credit: "OpenStreetMap contributors",
    at: columns ? [40.64115, 17.946847] : [40.644504, 17.947061], terrainFit: true, open, notes }, console.log);
}

function column(k, x, y, whole) {
  // The eight marble drums span 11.45 m. Only one survives on the second pedestal.
  k.square(stone, x, y, [[1.32, 0], [1.32, 0.3], [1.23, 0.34], [1.23, 0.53], [1.06, 0.70], [1.06, 3.46], [1.22, 3.63], [1.22, 3.86]], 12);
  k.square(trim, x, y, [[1.28, 3.86], [1.28, 4], [1.03, 4.12]], 12);
  k.turned(marble, x, y, [[0.98, 4.12], [1, 4.22], [0.85, 4.29], [0.92, 4.36], [0.87, 4.44]], 28);
  const r = (i) => 0.81 - i * 0.018;
  for (let i = 0; i < (whole ? 8 : 1); i++) {
    const a = 4.44 + i * 11.45 / 8, b = a + 11.45 / 8;
    k.turned(i % 2 ? "flood #e0d9ce" : marble, x, y, [[r(i) - 0.02, a], [r(i), a + 0.025], [r(i + 1), b - 0.025], [r(i + 1) - 0.02, b]], 32);
  }
  if (!whole) return;
  k.turned(marble, x, y, [[0.68, 15.89], [0.79, 16], [0.69, 16.12], [0.78, 16.6], [1.12, 17.48]], 28);
  // Two ranks of stylised acanthus leaves and the four projecting corners of the abacus.
  for (let i = 0; i < 16; i++) {
    const a = i * PI / 8, high = i % 2, out = (r, h) => point(x + cos(a) * r, y + sin(a) * r, h);
    k.s.bar(trim, out(0.7, 16.13), out(1.02 + high * 0.18, 16.73 + high * 0.57), 0.17, 0.22);
    k.s.bar(marble, out(1.02 + high * 0.18, 16.73 + high * 0.57), out(1.12 + high * 0.17, 16.6 + high * 0.57), 0.19);
  }
  k.square(trim, x, y, [[0.98, 17.37], [1.22, 17.56], [1.23, 17.74]], 12);
  k.turned(stone, x, y, [[0.84, 17.74], [0.88, 18.03], [0.84, 18.1], [0.9, 18.17], [0.91, 18.61], [0.96, 18.67], [0.96, 18.74]], 28);
}

{
  const k = masonry(), { s } = k;
  // The stair widens from 20.7 m at the top to 23.8 m at the quay. Fit the last
  // treads to the slight crossfall of the terrain, which falls away to the east.
  const length = 22.8, edge = (t) => [-10 - 1.9 * t, 10.7 + 1.2 * t];
  const tread = (i) => -6.68 * i / 52;
  for (let i = 0; i < 52; i++) {
    const t = i / 52, u = (i + 1) / 52, [l, r] = edge(t), [L, R] = edge(u);
    const plan = [[l, length * t], [r, length * t], [R, length * u], [L, length * u]];
    const top = plan.map(([x, y]) => point(x, y, tread(i) - 0.073 * x * t));
    s.skin(i % 2 ? "stone #d4c7b5" : stone, [top.map(([x, h, z]) => [x, h - 2.4, z]), top]);
    s.bar(trim, top[2], top[3], 0.053, 0.035);
  }
  // The waterfront tilts more sharply than the steps. A shallow apron meets the paving.
  const quay = [[-11.9, length], [11.9, length], [11.9, 26.4], [-11.9, 26.4]];
  s.skin(stone, [lift(quay, -10.8), quay.map(([x, y]) => point(x, y, tread(52) - 0.073 * x - (y - length) * 0.65))]);
  solid(k, stone, [[-12.6, -10.8], [-2.7, -18.4], [1.4, -19.6], [5.2, -21.7], [10.7, 0], [-10, 0]], -3.4, 0);
  solid(k, "stone #bcb3a1", [[-8.2, -5.2], [-11, -6.8], [-12.6, -10.8], [-2.7, -18.4], [1.4, -19.6], [5.2, -5.8]], -0.3, 0.14);
  column(k, 0.88, -11.15, true);
  column(k, -7.85, -8.97, false);
  for (const [x, y] of [[7.9, 11.8], [7.7, 17.2], [-7.6, 11], [-7.7, 16]]) {
    const h = tread(Math.floor(y * 52 / length)) - 0.073 * x * y / length;
    k.square(trim, x, y, [[0.7, h - 0.46], [0.7, h + 0.92], [0.79, h + 1.03], [0.79, h + 1.17]]);
    k.turned(iron, x, y, [[0.31, h + 1.17], [0.21, h + 1.52], [0.1, h + 1.68], [0.08, h + 3.1], [0.18, h + 3.24]], 10);
    for (let i = 0; i < 5; i++) {
      const a = i * PI / 2, r = i === 4 ? 0 : 0.52, u = x + r * cos(a), v = y + r * sin(a), z = h + (i === 4 ? 3.84 : 3.4);
      s.bar(iron, point(x, y, h + 2.7), point(u, v, z - 0.18), 0.075);
      k.turned("lamp #fff4d8", u, v, [[0.08, z - 0.23], [0.2, z - 0.13], [0.24, z], [0.2, z + 0.13], [0.09, z + 0.22]], 10);
    }
  }
  k.move(0, 3.78, 0);
  await save(k, "n2714492696", "colonne-romane", "Colonne Romane e Scalinata Virgiliana",
    "Drawn by site/scripts/art/brindisi.mjs. The two plinths, stairs and four lamps follow OpenStreetMap. The port gives the heights of the column's parts, the Touring Club the 52 steps. The capital, lamps, heights of the treads and colours are estimated. See SOURCES.md.", true);
}

const deck = 8.4;
{
  const k = masonry(), { s } = k;
  // Side elevation of the rudder, with the recess facing south towards the harbour.
  const profile = [[0, -1.6], [21.7, -1.6], [21.7, deck]];
  for (let i = 1; i <= 36; i++) {
    const t = i / 36, a = 1 - t;
    profile.push([21.7 * a ** 3 + 3 * 20.7 * a * a * t + 3 * 9.3 * a * t * t + 9.3 * t ** 3,
      deck * a ** 3 + 3 * 29 * a * a * t + 3 * 36 * a * t * t + 50 * t ** 3]);
  }
  profile.push([9.3, 54], [0, 54], [0, 49.1], [4.1, 49.1], [4.1, 43.4], [0, 43.4]);
  k.slab(carparo, { at: (u, h, d) => point(d + 0.045 * u, u, h) }, profile, -2.86, 2.86);
  const front = sides(box(-2.86, 2.86, 0, 10))[0];
  // Pale surround to the entrance to the crypt, with bronze doors and a transom.
  s.box(trim, 0, 0.11, 3.42, 0.28, 0.48, 5.86);
  s.box(dark, 0, 0.29, 2.68, 0.12, 0.48, 5.43);
  for (let j = 0; j < 5; j++) s.box(stone, 0, 1.01 - j * 0.2, 4.3, 0.49, -1.2, 0.14 * (j + 1));
  for (const x of [-0.67, 0.67]) for (let i = 0; i < 4; i++) s.box("metal #584c3c", x, 0.37, 1.15, 0.06, 0.83 + i * 0.93, 1.65 + i * 0.93);
  k.block(trim, front, -1.83, 1.83, 5.8, 6, 0, 0.31);
  k.block(stone, front, -1.1, 1.1, 6.23, 6.64, 0, 0.11);
  s.box(dark, 0.96, -21.76, 1.75, 0.17, deck, deck + 3.1);
  // Narrow stairwell openings on both flanks.
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const y = 2.35 + (i % 2) * 5.5;
      s.box(dark, sign * 2.86 + y * 0.045, -y, 0.085, 0.33, 11.6 + i * 3.78, 12.22 + i * 3.78);
    }
    for (const y of [8.6, 12, 15.4]) s.box(iron, sign * 2.86 + y * 0.045, -y, 0.08, 1.1, 10.1, 10.49);
  }
  // Lit niche with a simplified white figure and plinth.
  s.box("lamp #ffe4ab", 0.18, -4.06, 3.8, 0.1, 43.4, 49.1);
  k.square(trim, 0.1, 1.55, [[0.86, 43.4], [0.86, 43.76], [0.7, 43.9]]);
  k.turned(marble, 0.1, 1.55, [[0.64, 43.9], [0.50, 44.8], [0.36, 45.7], [0.43, 46.25], [0.25, 46.55], [0.29, 46.87], [0.18, 47.09], [0.04, 47.15]], 16);
  for (const sign of [-1, 1]) s.bar(trim, point(0.1 + sign * 0.34, 1.52, 46.24), point(0.1 + sign * 0.66, 1.15, 45.4), 0.21);
  const roof = [[-2.85, 0], [2.85, 0], [3.25, 9.28], [-2.44, 9.28]];
  solid(k, cap, roof, 53.84, 54.07);
  for (const f of sides(roof)) {
    const r = f.long / 2;
    for (let i = 0; i < 8; i++) {
      const u = -r + i * r / 4;
      s.bar(iron, f.at(u, 54.04), f.at(u, 54.95), 0.052);
    }
    for (const h of [54.51, 54.95]) s.bar(iron, f.at(-r, h), f.at(r, h), 0.058);
  }
  k.turned(iron, 0, 4.6, [[0.052, 54], [0.04, 56.15]], 8);
  k.turned("lamp #e45333", 0, 4.6, [[0.1, 56.15], [0.1, 56.33]], 8);
  await save(k, "w267756655", "monumento-al-marinaio", "Monumento al Marinaio d'Italia",
    "Drawn by site/scripts/art/brindisi.mjs from the OpenStreetMap footprint and harbour views. The municipality gives 54 m for the stone monument. The railing and beacon project above it. The curve, doors, recess, figure and finishes are estimates. The terrace and steps are a separate model. See SOURCES.md.");
}

{
  const k = masonry(), { s } = k;
  const front = [[-58.1, 24.5], [-39.5, 5.5], [-16.9, -4.1], [-15.7, -4.1], [-14.7, -3.3], [-14.1, -2.1], [-13.9, -0.9], [-9.1, -0.5]];
  const east = [[8.4, -0.4], [12.5, -1], [13.5, -2.1], [14.4, -3.6], [16.9, -5], [41.8, 1.2], [59.2, 15], [78.1, -0.5]];
  // A walk behind the coping and a series of inset arches at the returns.
  function wall(a, b, arches) {
    const f = sides([a, b])[0], r = f.long / 2;
    const holes = [];
    for (let i = 0; i < arches; i++) {
      const centre = (i - (arches - 1) / 2) * 5.6;
      holes.push({ u0: centre - 2.03, u1: centre + 2.03, y0: -0.7, y1: 7.1, deep: 1.4, arch: true, side: ochre });
      const back = { at: (u, h, d) => f.at(u, h, d - 1.39) };
      k.wall(ochre, back, centre - 2.06, centre + 2.06, -1, 7.15, 0,
        [{ u0: centre - 1.01, u1: centre + 1.01, y0: -0.5, y1: 4.65, deep: 0.32, arch: true }]);
      k.pane("stone #79614b", f, centre - 1.04, centre + 1.04, -0.6, 4.66, -1.72);
    }
    const depth = arches ? 1.76 : 0.05;
    k.wall(carparo, f, -r, r, -3, 7.95, 0, holes);
    k.block(ochre, f, -r, r, -3, 7.95, -2.7, -depth);
    k.pane(ochre, { at: (u, h) => f.at(-u, h, -2.7) }, -r, r, -3, 7.95, 0);
    k.block(path, f, -r, r, 7.94, 8, -2.74, 0.03);
    k.block(cap, f, -r - 0.04, r + 0.04, 8, 8.44, -0.36, 0.03);
    k.block(trim, f, -r - 0.04, r + 0.04, 8.44, 8.56, -0.41, 0.09);
  }
  for (const line of [front, east]) for (let i = 1; i < line.length; i++) wall(line[i - 1], line[i], i === (line === front ? 1 : 6) ? 3 : 0);
  // Paved shoulders behind the two sea walls. The beds follow the kerbs of
  // ways 267953822 and 267953823. The back edge slopes into the public garden.
  for (const [plan, bed] of [
    [[[-55.5, 25.1], [-38, 7.3], [-16.8, -2.1], [-14.1, 0.1], [-12.5, 39.2], [-27, 38], [-49, 32]],
      [[-18.8, 31.9], [-27.5, 32.5], [-46, 26.7], [-47.6, 22.3], [-40, 12.8], [-21.4, 3.7], [-19.1, 4.1]]],
    [[[12.5, 0.1], [17, -3.1], [40.7, 3.2], [57, 16.2], [55, 30], [40, 35], [14.6, 37.3]],
      [[19, 32.4], [17.6, 32.2], [17.1, 6.3], [18.1, 4.9], [35.2, 9.6], [51.7, 24], [52.7, 26.3], [52.4, 28.3], [51.1, 29.8]]],
  ]) {
    solid(k, path, plan, -2.2, 7.87);
    solid(k, cap, bed, 7.87, 8.07);
    solid(k, "lawn #718149", bed.map(([x, y]) => [x * 0.978 + Math.sign(x) * 0.65, y * 0.978 + 0.4]), 8.07, 8.12);
    const rear = plan.slice(-3).reverse();
    for (let i = 1; i < rear.length; i++) {
      const [a, b] = [rear[i - 1], rear[i]];
      const slope = [a, b, [b[0], b[1] + 8], [a[0], a[1] + 8]];
      s.skin("lawn #7b8951", [lift(slope, -1), slope.map(([x, y], j) => point(x, y, j < 2 ? 7.87 : 3.8))]);
    }
  }
  // Upper terrace. The openings between its arms and the tower take the twin stairs.
  const westPier = [[-14.5, -0.2], [-9.1, -0.5], [-8.1, 22.1], [-8.3, 39], [-12.5, 39.2]];
  const eastPier = [[8.4, -0.4], [12.5, -1], [14.6, 37.3], [10.6, 37.5], [9, 21.2]];
  for (const plan of [westPier, eastPier]) solid(k, ochre, plan, -2, deck);
  solid(k, path, [[-8.1, 22.1], [9, 21.2], [10.2, 33.2], [-8.7, 34.3]], -1, deck);
  // Each flight is slightly skewed in plan. The seventeen rear steps lead back down to the gardens.
  function flight(a, b, c, d, n, start, end) {
    const at = (p, q, i) => p.map((v, j) => v + (q[j] - v) * i / n);
    for (let i = 0; i < n; i++) {
      const plan = [at(a, d, i), at(b, c, i), at(b, c, i + 1), at(a, d, i + 1)];
      const h = start + (end - start) * (i + 1) / n;
      solid(k, i % 2 ? stone : path, plan, -1.4, h);
      s.bar(trim, point(...plan[0], h), point(...plan[1], h), 0.052, 0.035);
    }
  }
  flight([-9.1, -0.5], [-2.84, 0], [-1.86, 21.8], [-8.1, 22.1], 63, 0, deck);
  flight([2.84, 0], [8.4, -0.4], [9, 21.2], [3.77, 21.5], 63, 0.26, deck);
  flight([-8.7, 34.3], [10.2, 33.2], [10.6, 37.5], [-8.3, 39], 17, deck, 5.42);
  function rail(a, b, h) {
    const f = sides([a, b])[0], r = f.long / 2;
    for (const y of [h, h + 0.86]) s.bar(iron, f.at(-r, y), f.at(r, y), 0.067);
    const count = Math.ceil(f.long / 0.24);
    for (let i = 0; i <= count; i++) {
      const u = -r + f.long * i / count;
      s.bar(iron, f.at(u, h), f.at(u, h + 0.86), 0.036);
    }
  }
  for (const [a, b] of [[westPier[1], westPier[2]], [eastPier[0], eastPier[4]]]) {
    const f = sides([a, b])[0], r = f.long / 2;
    k.block(cap, f, -r, r, deck, deck + 0.54, -0.23, 0.23);
    rail(a, b, deck + 0.54);
  }
  for (const [x, y] of [[10.6, 1], [-11.7, 1.6]]) {
    k.turned(cap, x, y, [[1.38, deck], [1.32, deck + 0.35], [0.98, deck + 0.93]], 16);
    k.turned(iron, x, y, [[0.66, deck + 0.93], [0.48, deck + 1.65]]);
    s.bar(iron, point(x, y + 0.6, deck + 1.44), point(x, y - 2.44, deck + 2.38), 0.21);
  }
  for (const [x, y] of [[-10.37, 38.1], [12.45, 36.68]]) {
    k.square(cap, x, y, [[1.15, deck], [1.1, deck + 0.38]]);
    s.bar(iron, point(x, y, 8.76), point(x, y, 11.6), 0.17);
    s.bar(iron, point(x - 0.94, y, 10.96), point(x + 0.94, y, 10.96), 0.14);
    for (const sign of [-1, 1]) s.bar(iron, point(x, y, 8.85), point(x + sign * 1.09, y, 9.55), 0.21);
  }
  await save(k, "r14680797", "terrazza-del-marinaio", "Terrazza del Monumento al Marinaio",
    "Drawn by site/scripts/art/brindisi.mjs from the OpenStreetMap terrace and both 8 m retaining walls. The mapped stairs have 63 steps on each side and 17 behind. Levels are fitted to the scene. The returns, arcades, railings, anchors and naval pieces are simplified from photographs. See SOURCES.md.", true);
}

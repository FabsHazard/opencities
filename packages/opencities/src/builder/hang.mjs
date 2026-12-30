// Draws the towers and cables of a place's contributed bridges on the map it already has, so one more bridge doesn't need the whole place built again.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { roadHeights, shapeBridge } from "./bridges.mjs";
import { project } from "./geo.mjs";
import { fingerprint } from "../engine/road-facts.ts";

/** How far along a bridge, and how far to one side of it, a point in half meters is, both in meters, and how long the bridge is. */
const beside = (b, to) => {
  const [p, q] = b.ends.map(([lat, lon]) => to({ lat, lon })), long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, go = [(q[0] - p[0]) / long, (q[1] - p[1]) / long];
  return ([x, y]) => [((x - p[0]) * go[0] + (y - p[1]) * go[1]) / 2, ((x - p[0]) * go[1] - (y - p[1]) * go[0]) / 2, long / 2];
};
const pairs = (f, step = 2) => Array.from({ length: Math.floor(f.length / step) }, (_, i) => [f[i * step], f[i * step + 1]]);

/** Whether a point lies inside a ring. */
const holds = (ring, [x, y]) => ring.reduce((inside, [a, b], i) => { const [c, d] = ring.at(i - 1); return b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a ? !inside : inside; }, false);

/** A road that hangs this much lower than its bridge says, in meters, was only a guess. */
const LOW = 8;
/** Bridges count their heights from the map's lowest ground. After `npm run measure`, everything on a map counts from the sea, so this is how high its lowest ground is then, in meters. */
export function floorOf(hills) {
  if (hills?.low !== 0) return 0;
  let up = 0, least = Infinity;
  for (const step of hills.steps) { up += step; if (up < least) least = up; }
  return Math.max(0, least / 10);
}
/** The steepest that a road comes down from a bridge that was raised. */
const SLOPE = 0.04;
/** Lifts the roads of a bridge that a map without heights drew too low, as over a deep valley or a wide river. They come down again beyond both ends. */
export function liftRoads(scene, b, center) {
  const { to } = project(center), at = beside(b, to), [, , long] = at([0, 0]), mid = b.ends.map(([lat, lon]) => to({ lat, lon })).reduce((p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]);
  const high = b.deck + floorOf(scene.hills), road = roadHeights(scene.decks ?? [])(mid, b.width / 2 + 20);
  if (road === null) return 0;
  // Its own roads run along most of it. One that only crosses it doesn't.
  const own = scene.decks.flatMap((d) => {
    const points = Array.from({ length: (d.length - 1) / 3 }, (_, i) => at([d[1 + i * 3], d[2 + i * 3]]));
    let along = 0, half = null;
    points.slice(1).forEach(([s, m], i) => {
      const [r, k] = points[i], t = (long / 2 - r) / (s - r || 1);
      if (Math.max(Math.abs(m), Math.abs(k)) < b.width / 2 + 20) along += Math.max(0, Math.min(long, Math.max(r, s)) - Math.max(0, Math.min(r, s)));
      if (t >= 0 && t <= 1) half = { m: k + (m - k) * t, z: (d[3 + i * 3] + (d[6 + i * 3] - d[3 + i * 3]) * t) / 2 };
    });
    return d[0] >= 2 && along >= long / 2 ? [{ d, points, half }] : [];
  });
  // Beside a road at the right height, another one can still be too low. A lower deck, right under it, belongs there.
  const under = (o) => own.some((q) => q !== o && q.half && q.half.z > o.half.z && Math.abs(q.half.m - o.half.m) < (q.d[0] + o.d[0]) / 2 - 1);
  const low = own.filter((o) => road <= high - LOW || (o.half && Math.abs(o.half.m) < b.width / 2 && o.half.z <= high - LOW && !under(o)));
  for (const { d, points } of low) points.forEach(([s], i) => { const z = Math.round((high - Math.max(0, -s, s - long) * SLOPE) * 2); if (z > d[3 + i * 3]) d[3 + i * 3] = z; });
  return low.length;
}

/** The lines in `rails.json` are in whole decimeters, each spot counted from the one before it. */
const unpacked = (list) => { let x = 0, y = 0, up = 0; return Array.from({ length: list.length / 3 }, (_, i) => ({ x: (x += list[i * 3]) / 10, y: (y += list[i * 3 + 1]) / 10, up: (up += list[i * 3 + 2]) / 10 })); };
const packed = (line) => { let last = [0, 0, 0]; return line.flatMap((q) => { const now = [q.x, q.y, q.up].map((v) => Math.round(v * 10)), step = now.map((v, i) => v - last[i]); last = now; return step; }); };
/** The steepest that rails come down from such a bridge, and how far apart in height two spots can be and still belong to one track. */
const RAIL_SLOPE = 0.03, SAME = 3;
/** Lifts the rails that run through a bridge to the height its file gives in `rails`, as on the lower level of the Ponte 25 de Abril. The tracks, the trains' ways and the posts of the wires go up together, and come down again beyond both ends. */
export function liftRails(rails, b, center, floor = 0) {
  const { to } = project(center), at = beside(b, to), high = b.rails + floor, name = (q) => `${Math.round(q.x * 5)},${Math.round(q.y * 5)},${Math.round(q.up / SAME)}`;
  const tracks = rails.tracks.map((t) => unpacked(t.slice(1)).map((q) => ({ ...q, was: q.up }))), spots = new Map(), todo = [];
  const on = (q) => { const [s, m, long] = at([q.x * 2, q.y * 2]); return s >= 0 && s <= long && m < b.width / 2; };
  tracks.forEach((line, i) => { if (rails.tracks[i][0] < 2) return; line.forEach((q, k) => {
    const key = name(q); if (!spots.has(key)) spots.set(key, []);
    spots.get(key).push([i, k]);
    if (on(q) && q.up < high - 0.05) { q.up = high; todo.push([i, k]); }
  }); });
  if (!todo.length) return rails;
  // Beyond the bridge the rails go on down until they meet the height that they had.
  for (const [i, k] of todo) {
    const line = tracks[i], q = line[k], next = [k - 1, k + 1].filter((n) => line[n]).map((n) => [i, n, RAIL_SLOPE * Math.hypot(line[n].x - q.x, line[n].y - q.y)]);
    const joined = spots.get(name({ ...q, up: q.was })).map(([j, n]) => [j, n, 0]);
    for (const [j, n, down] of [...next, ...joined]) if (tracks[j][n].up < q.up - down - 0.05) { tracks[j][n].up = q.up - down; todo.push([j, n]); }
  }
  const mostly = (line) => { let here = 0, all = 0; line.slice(1).forEach((q, i) => { const long = Math.hypot(q.x - line[i].x, q.y - line[i].y); all += long; if (on({ x: (q.x + line[i].x) / 2, y: (q.y + line[i].y) / 2 })) here += long; }); return here > all / 2; };
  const pieces = tracks.flatMap((line) => line.slice(1).flatMap((q, i) => (q.up > q.was || line[i].up > line[i].was ? [[line[i], q]] : [])));
  /** How much the track at a spot has gone up. */
  const by = (q, off) => {
    let best = off, up = 0;
    for (const [c, d] of pieces) {
      const x = d.x - c.x, y = d.y - c.y, t = Math.max(0, Math.min(1, ((q.x - c.x) * x + (q.y - c.y) * y) / (x * x + y * y || 1))), far = Math.hypot(q.x - c.x - x * t, q.y - c.y - y * t);
      if (far < best && Math.abs(c.was + (d.was - c.was) * t - q.up) < SAME) { best = far; up = c.up - c.was + (d.up - d.was - c.up + c.was) * t; }
    }
    return up;
  };
  // A way can leave out a spot that its track has, so it takes every spot where the slope of the lifted track changes.
  const full = (line) => line.flatMap((q, i) => {
    if (!i) return [q];
    const c = line[i - 1], x = q.x - c.x, y = q.y - c.y, long = Math.hypot(x, y) || 1;
    const more = pieces.flat().flatMap((p) => { const t = ((p.x - c.x) * x + (p.y - c.y) * y) / long ** 2, up = c.up + (q.up - c.up) * t; return t * long > 0.5 && (1 - t) * long > 0.5 && Math.hypot(c.x + x * t - p.x, c.y + y * t - p.y) < 0.5 && Math.abs(up - p.was) < SAME ? [[t, { x: c.x + x * t, y: c.y + y * t, up }]] : []; }).sort((a, d) => a[0] - d[0]);
    return [...more.filter(([t], k) => !k || (t - more[k - 1][0]) * long > 0.5).map(([, p]) => p), q];
  });
  const posts = []; let last = [0, 0, 0], sum = [0, 0, 0];
  for (let i = 0; i < (rails.masts?.length ?? 0); i += 4) {
    sum = sum.map((v, k) => v + rails.masts[i + k]);
    const now = [sum[0], sum[1], sum[2] + Math.round(by({ x: sum[0] / 10, y: sum[1] / 10, up: sum[2] / 10 }, SAME) * 10)];
    posts.push(...now.map((v, k) => v - last[k]), rails.masts[i + 3]); last = now;
  }
  return {
    ...rails,
    // On the bridge itself no posts stand under the tracks, because it hangs from its cables.
    tracks: rails.tracks.map((t, i) => (tracks[i].some((q) => q.up > q.was) ? [(t[0] === 2 || t[0] === 3) && mostly(tracks[i]) ? t[0] + 2 : t[0], ...packed(tracks[i])] : t)),
    ...(rails.masts && { masts: posts }),
    ...(rails.routes && { routes: rails.routes.map((r) => { const line = unpacked(r.line); if (!line.some((q) => by(q, 2) > 0)) return r; return { ...r, line: packed(full(line).map((q) => ({ ...q, up: q.up + by(q, 2) }))) }; }) }),
  };
}

/** The scene with these bridges drawn on it. What stood there for them goes: their old cables and ropes, and the plain blocks of their towers. */
export function hang(scene, bridges, center) {
  for (const b of bridges) liftRoads(scene, b, center);
  const { to } = project(center), floor = floorOf(scene.hills), roads = roadHeights(scene.decks ?? []), heightAt = (q, within) => { const z = roads(q, within); return z === null ? null : z - floor; }, made = bridges.map((b) => shapeBridge(b, center, heightAt)), counts = { ropes: 0, blocks: 0 };
  const over = bridges.map((b) => { const at = beside(b, to), wide = Math.max(b.width, b.towerWidth ?? 0) / 2 + 8; return (q) => { const [s, m, long] = at(q); return s > -30 && s < long + 30 && Math.abs(m) < wide; }; });
  // One old cable can run over two bridges in a row, with an anchorage between them.
  const mine = (points) => points.filter((q) => over.some((on) => on(q))).length > points.length * 0.8;
  const colors = scene.deckColors ?? scene.decks.map(() => ""), keep = scene.decks.map((d) => d[0] >= 2 || !mine(pairs(d.slice(1), 3)));
  counts.kept = keep;
  // Other lists name a road by its place in this one, so they move with it.
  const moved = new Map();
  keep.forEach((k, i) => k && moved.set(i, moved.size));
  const again = (list) => list.filter((i) => moved.has(i)).map((i) => moved.get(i));
  if (scene.banks) scene.banks = again(scene.banks);
  if (scene.oneWay?.decks) scene.oneWay.decks = again(scene.oneWay.decks);
  if (scene.deckPaths) scene.deckPaths = Object.fromEntries(Object.entries(scene.deckPaths).flatMap(([i, kind]) => (moved.has(Number(i)) ? [[moved.get(Number(i)), kind]] : [])));
  scene.decks = scene.decks.filter((_, i) => keep[i]);
  scene.deckColors = colors.filter((_, i) => keep[i]);
  scene.beams = (scene.beams ?? []).filter((r) => !mine([[r[2], r[3]], [r[5], r[6]]]));
  // Small and right where a tower stands, so it is that tower.
  const towers = bridges.filter((b) => b.legs !== 0).flatMap((b) => b.towers.map((t) => ({ at: to({ lat: t.at[0], lon: t.at[1] }), top: t.top, wide: (b.towerWidth ?? b.width) + 16 })));
  const isTower = (ring) => towers.some(({ at, wide }) => ring.every(([x, y]) => Math.hypot(x - at[0], y - at[1]) < wide));
  if (scene.parts) { const before = scene.parts.length; scene.parts = scene.parts.filter((r) => !isTower(pairs(r.slice(10)))); counts.blocks = before - scene.parts.length; }
  // The map can also have a tower as a building of its own, about as high as the real one.
  const ids = new Set((scene.buildings ?? []).filter((r) => r[0] !== 0 && towers.some(({ at, top, wide }) => r[1] / 2 > top * 0.8 && r[1] / 2 < top * 1.2 && pairs(r.slice(2)).every(([x, y]) => Math.hypot(x - at[0], y - at[1]) < wide))).map((r) => r[0]));
  if (ids.size) { scene.buildings = scene.buildings.filter((r) => !ids.has(r[0])); if (scene.parts) scene.parts = scene.parts.filter((r) => !ids.has(r[9])); counts.blocks += ids.size; counts.ids = [...ids]; }
  // A laser scan can draw an anchorage as a tall block without a name, and the viewer gives it office windows.
  const spots = bridges.flatMap((b) => (b.clear ?? []).map(([lat, lon]) => to({ lat, lon })));
  if (spots.length) { const before = scene.buildings.length; scene.buildings = scene.buildings.filter((r) => r[0] !== 0 || !spots.some((q) => holds(pairs(r.slice(2)), q))); counts.blocks += before - scene.buildings.length; }
  // No longer plain roads.
  if (scene.unhung) scene.unhung = scene.unhung.filter(([, , lat, lon]) => !over.some((on) => on(to({ lat, lon }))));
  if (!scene.unhung?.length) delete scene.unhung;
  const raise = Math.round(floor * 20) / 10;
  made.forEach((m, i) => {
    for (const r of m.beams) { r[4] = Math.round((r[4] + raise) * 10) / 10; r[7] = Math.round((r[7] + raise) * 10) / 10; }
    for (const c of m.cables) for (let k = 3; k < c.length; k += 3) c[k] = Math.round(c[k] + raise);
    scene.beams.push(...m.beams);
    for (const c of m.cables) { scene.decks.push(c); scene.deckColors.push(bridges[i].color); }
    counts.ropes += m.beams.length;
  });
  return counts;
}

/** With `only`, the files to draw, every other bridge stays as it is. */
export function hangBridges(folder, say = () => {}, only = []) {
  const from = join(folder, "bridges");
  if (!existsSync(from)) throw new Error(`${folder} has no bridges folder. AGENTS.md says how to write one, under "Add a famous bridge".`);
  const read = (f) => JSON.parse(readFileSync(f, "utf8")), files = readdirSync(from).filter((f) => f.endsWith(".json")).sort(), named = only.map((f) => f.replace(/^.*\//, "").replace(/(\.json)?$/, ".json")), missing = named.find((f) => !files.includes(f));
  if (missing) throw new Error(`${from} has no ${missing}.`);
  const bridges = files.filter((f) => !named.length || named.includes(f)).map((f) => read(join(from, f)));
  const place = read(join(folder, "place.json")), file = join(folder, "scene.json"), scene = read(file), listed = join(folder, "road-facts.json"), about = existsSync(listed) ? read(listed) : null, fits = about?.fits === fingerprint(scene), counts = hang(scene, bridges, place.center);
  writeFileSync(file, JSON.stringify(scene));
  // The facts of each street are listed in the order of the roads. The cables have none.
  if (fits) {
    for (const k of ["name", "kind"]) { const old = about.decks[k].filter((_, i) => counts.kept[i]); about.decks[k] = scene.decks.map((_, i) => old[i] ?? 0); }
    writeFileSync(listed, `${JSON.stringify({ ...about, fits: fingerprint(scene) })}\n`);
  }
  // Trains that share a bridge go up with it.
  const lines = join(folder, "rails.json"), decked = bridges.filter((b) => b.rails !== undefined);
  if (decked.length && existsSync(lines)) { const old = read(lines), now = decked.reduce((r, b) => liftRails(r, b, place.center, floorOf(scene.hills)), old); if (now !== old) writeFileSync(lines, `${JSON.stringify(now)}\n`); }
  // Nothing on the map has these any more, so the search must not find them.
  const known = join(folder, "facts.json");
  if (counts.ids && existsSync(known)) { const facts = read(known); for (const id of counts.ids) delete facts[id]; writeFileSync(known, `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`); }
  say(`Bridges of ${folder}: ${bridges.length}, with ${counts.ropes} towers, ropes and bars. ${counts.blocks} plain blocks of their towers are gone.`);
}

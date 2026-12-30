import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { project } from "../src/builder/geo.mjs";
import { bridgesIn, decksAt, isWhole, opened, placeRoofs, readHeights, roofOf, touches, volumesIn } from "../src/builder/veneto.mjs";

const CENTER = [45.4385, 12.3375], p = project(CENTER), at = (x, y) => p.from([x * 2, y * 2]), lonlat = ([x, y]) => { const { lat, lon } = at(x, y); return [lon, lat]; };
const square = (x, y, w, h = w) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** A layer of made-up shapes with heights, as the two files that the region gives. */
function layer(rows, fields) {
  const shapes = rows.map(({ rings, up = 0 }, i) => {
    const points = rings.flat(), body = Buffer.alloc(44 + rings.length * 4 + points.length * 24 + 16), first = 44 + rings.length * 4, head = Buffer.alloc(8), xs = points.map((q) => q[0]), ys = points.map((q) => q[1]);
    body.writeInt32LE(15, 0); [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].forEach((v, k) => body.writeDoubleLE(v, 4 + k * 8)); body.writeInt32LE(rings.length, 36); body.writeInt32LE(points.length, 40);
    let n = 0; rings.forEach((r, k) => { body.writeInt32LE(n, 44 + k * 4); n += r.length; });
    points.forEach(([x, y], k) => { body.writeDoubleLE(x, first + k * 16); body.writeDoubleLE(y, first + 8 + k * 16); body.writeDoubleLE(up[k] ?? 0, first + points.length * 16 + 16 + k * 8); });
    head.writeInt32BE(i + 1, 0); head.writeInt32BE(body.length / 2, 4); return Buffer.concat([head, body]);
  });
  const shp = Buffer.concat([Buffer.alloc(100), ...shapes]); shp.writeInt32BE(shp.length / 2, 24);
  const names = Object.keys(fields), head = Buffer.alloc(32 + names.length * 32 + 1), wide = 10; head.writeUInt32LE(rows.length, 4); head.writeUInt16LE(head.length, 8); head.writeUInt16LE(1 + names.length * wide, 10); head[head.length - 1] = 13;
  names.forEach((n, k) => { head.write(n, 32 + k * 32, "latin1"); head[48 + k * 32] = wide; });
  return [shp, Buffer.concat([head, Buffer.from(rows.map((r) => ` ${names.map((n) => String(r[fields[n]] ?? "").padEnd(wide)).join("")}`).join(""), "latin1")])];
}
const FIELDS = { UN_VOL_POR: "kind", UN_VOL_QB: "foot", UN_VOL_QG: "gutter", UN_VOL_QE: "top" }, ringOf = (s) => [...s, s[0]].map(lonlat), BOX = [45.4, 12.2, 45.5, 12.4];

test("a layer or a zip that was cut short stops the build", () => {
  const [shp, dbf] = layer([{ rings: [ringOf(square(0, 0, 10))], kind: "01", foot: 1, gutter: 9, top: 11 }], FIELDS);
  assert.doesNotThrow(() => opened(shp, dbf));
  assert.throws(() => opened(shp.subarray(0, -40), dbf, "UN_VOL"), /UN_VOL was cut short/);
  assert.throws(() => opened(shp, dbf.subarray(0, -5)), /cut short/);
  const zip = Buffer.alloc(2e6); zip.writeUInt32LE(0x04034b50, 0);
  assert.equal(isWhole(zip), false);
  zip.writeUInt32LE(0x06054b50, zip.length - 22);
  assert.equal(isWhole(zip), true);
  assert.equal(isWhole(Buffer.from("<html>Log in</html>".padEnd(2e6))), false);
});

test("heights count from the street, also for rooms over a passage", () => {
  const [shp, dbf] = layer([
    { rings: [ringOf(square(0, 0, 10)), ringOf(square(4, 4, 2).toReversed())], kind: "01", foot: 1.2, gutter: 10.2, top: 12.4 },
    { rings: [ringOf(square(10, 0, 4))], kind: "04", foot: 4.2, gutter: 9.2, top: 10.2 },
    { rings: [ringOf(square(20, 0, 4))], kind: "08", foot: -3, gutter: 1.2, top: 1.2 },
  ], FIELDS), all = volumesIn(opened(shp, dbf), BOX);
  assert.deepEqual(all.map((q) => [q.m, q.top, q.holes.length]), [[9, 11.2, 1], [8, 9, 0]]);
  assert.deepEqual(volumesIn(opened(shp, dbf), [44, 12, 45, 12.1]), []);
});

test("the outline says which shape a measured roof has", () => {
  const roof = (ring, m, top, holes) => roofOf({ m, top, ring: ring.map(lonlat), holes }), circle = Array.from({ length: 24 }, (_, i) => [10 * Math.cos((i / 24) * 2 * Math.PI), 10 * Math.sin((i / 24) * 2 * Math.PI)]);
  assert.deepEqual(roof(square(0, 0, 8, 14), 9, 11.2), { shape: "gabled", rise: 2.2, top: 11.2 });
  assert.equal(roof(square(0, 0, 20, 30), 12, 16).shape, "hipped");
  assert.equal(roof(square(0, 0, 6), 40, 52).shape, "hipped");
  assert.equal(roof(circle, 30, 45).shape, "dome");
  assert.deepEqual(roof(square(0, 0, 8, 14), 9, 9.3), { shape: "flat", rise: 0, top: 9.3 });
  // An L has no simple ridge, so it gets a low rim of tiles and half of its height.
  assert.deepEqual(roof([[0, 0], [20, 0], [20, 6], [6, 6], [6, 20], [0, 20]], 9, 12), { shape: "mansard", rise: 1.3, top: 11.2 });
});

const way = (id, s, tags = {}) => ({ type: "way", id, tags: { building: "yes", ...tags }, geometry: [...s, s[0]].map(([x, y]) => at(x, y)) });
const volume = (s, m, top) => ({ m, top, kind: "01", ring: s.map(lonlat), holes: [] });
test("a row that the map draws as one house is drawn as the survey's houses", () => {
  const row = way(1, square(0, 0, 30, 10)), known = way(2, square(100, 0, 10), { height: "30" }), bare = way(3, square(200, 0, 10)), open = way(4, square(0, 0, 30, 10), { building: "roof" });
  const out = placeRoofs([row, known, bare, open], [volume(square(0, 0, 10), 9, 11), volume(square(10, 0, 10), 12, 14), volume(square(20, 0, 10), 6, 6.2), volume(square(100, 0, 10), 8, 10)], { center: CENTER, walls: ["#c98f6b", "#d8b48a"] });
  assert.deepEqual(out.sections.map((s) => [s.tags.height, s.tags["roof:height"]]), [["11", "2"], ["14", "2"], ["6.2", undefined]]);
  assert.ok(out.sections.every((s) => /^#/.test(s.tags["building:colour"])));
  assert.equal(row.tags.height, "14");
  // The map's own height stays, and one far from the survey is named. What the survey doesn't have stays without a height.
  assert.equal(known.tags.height, "30"); assert.equal(out.differ.length, 1); assert.match(out.differ[0], /w2 .*map 30 m, survey 10 m/);
  assert.equal(bare.tags.height, undefined); assert.equal(open.tags.height, undefined);
  assert.equal(out.added, 1);
});

test("sections that somebody drew on the map win over the survey's", () => {
  const house = way(1, square(0, 0, 30, 10)), part = { ...way(9, square(5, 2, 5)), tags: { "building:part": "yes", height: "12" } };
  const out = placeRoofs([house], [volume(square(0, 0, 10), 9, 11), volume(square(10, 0, 10), 12, 14), volume(square(20, 0, 10), 6, 8)], { center: CENTER, drawn: [part] });
  assert.deepEqual(out.sections, []); assert.equal(house.official, undefined); assert.equal(house.tags.height, "11");
});

const path = (id, nodes, points, tags) => ({ type: "way", id, nodes, geometry: points.map(([x, y]) => at(x, y)), tags });
const deck = (s, up) => ({ ring: s.map(lonlat), up: s.map(() => up) });
test("a bridge climbs its stairs to the measured deck, and both ends lie on the street", () => {
  const ways = [path(11, [1, 2], [[0, 0], [5, 0]], { highway: "steps", bridge: "yes" }), path(12, [2, 3], [[5, 0], [8, 0]], { highway: "footway", bridge: "yes", name: "Ponte" }), path(13, [4, 3], [[14, 0], [8, 0]], { highway: "steps" })];
  const area = { geometry: [...square(4, -2, 5, 4), [4, -2]].map(([x, y]) => at(x, y)) }, { lines, measured, bridges } = bridgesIn(ways, [area], [deck(square(4, -2, 5, 4), 3.2)], p);
  // The last flight has no bridge tag of its own.
  assert.deepEqual(Object.keys(lines), ["12"]); assert.equal(bridges, 1); assert.equal(measured, 1);
  assert.deepEqual(lines[12].line.map((q) => q[2]), [0, 2, 2, 0]);
  assert.equal(lines[12].name, undefined); assert.ok(Math.abs(lines[12].width - 4) < 0.3, String(lines[12].width));
});

test("a bridge without a survey, a name or stairs still gets a gentle arch", () => {
  const { lines, measured } = bridgesIn([path(21, [1, 2], [[0, 0], [20, 0]], { highway: "footway", bridge: "yes" })], [], [], p), [[id, one]] = Object.entries(lines), up = one.line.map((q) => q[2]);
  assert.equal(id, "900000000021"); assert.equal(one.name, "Footbridge"); assert.equal(measured, 0);
  assert.equal(up[0], 0); assert.equal(up.at(-1), 0); assert.equal(Math.max(...up), 1.6); assert.equal(up.length, 9);
});

test("landings on the way up lie between the street and the deck", () => {
  const xs = [0, 5, 7, 12, 16, 21, 23, 28], kinds = ["steps", "footway", "steps", "footway", "steps", "footway", "steps"], ways = kinds.map((highway, i) => path(31 + i, [i, i + 1], [[xs[i], 0], [xs[i + 1], 0]], { highway, bridge: "yes" }));
  const { lines, steepest } = bridgesIn(ways, [], [deck(square(-1, -3, 30, 6), 5.2)], p), up = Object.values(lines)[0].line.map((q) => q[2]);
  assert.ok(up[1] > 1.5 && up[1] < 2.3 && Math.abs(up[2] - up[1]) < 0.2, String(up)); assert.equal(up[3], 4); assert.equal(up[4], 4);
  assert.ok(steepest[0][0] < 0.56, String(steepest));
});

test("heights of corners are read beside their spots", () => {
  const ring = ringOf(square(0, 0, 10)), [shp] = layer([{ rings: [ring], up: [3, 3.1, 0, 0, 3] }], FIELDS), [[row, rings, up]] = [...readHeights(shp, () => true)];
  assert.equal(row, 0); assert.deepEqual(rings, [ring]); assert.deepEqual(up, [[3, 3.1, 0, 0, 3]]);
  assert.deepEqual([...readHeights(shp, () => false)], []);
});

test("a road bridge that starts outside the map still counts, at the height of its nearest corner", () => {
  const [shp] = layer([{ rings: [ringOf(square(-9000, 0, 9500, 20))], up: [3, 3.2, 3.2, 0, 3] }, { rings: [ringOf(square(20000, 0, 10))] }], FIELDS), found = [...readHeights(shp, touches(BOX))];
  assert.deepEqual(found.map(([row]) => row), [0]);
  const [[, [ring], [up]]] = found, deck = decksAt([{ ring: ring.slice(0, -1), up: up.slice(0, -1) }]), on = (x, y) => { const { lat, lon } = at(x, y); return deck(lat, lon); };
  assert.ok(Math.abs(on(480, 10) - 2) < 1e-9);
  // A corner that is written as 0 is no deck, so the next one counts.
  assert.ok(on(-8990, 19) > 1.7);
  assert.equal(on(480, 40), undefined);
});

test("every bridge in Venice's table starts low, stays over the street and can be walked", () => {
  const table = JSON.parse(readFileSync(new URL("../src/builder/cities/it-venice-bridges.json", import.meta.url), "utf8")), all = Object.entries(table);
  assert.ok(all.length > 600);
  for (const [id, { line, width }] of all) {
    assert.ok(line.length > 1 && line.every((q) => q.length === 3 && q.every(Number.isFinite) && q[2] >= 0 && q[2] < 9), id);
    assert.ok(width >= 1.4 && width <= 12, id);
  }
});

test("reading only the streets again keeps every measured footbridge in sight", async () => {
  const { readStreets } = await import("../src/builder/streets.mjs"), table = JSON.parse(readFileSync(new URL("../src/builder/cities/it-venice-bridges.json", import.meta.url), "utf8")), rialto = [450089490, 121674081, 450089491], lines = [...Object.entries(table), ...rialto.map((id) => [id, { line: [[45.438, 12.3359], [45.4381, 12.336]] }])];
  // The map answers with the bridges that have a name of their own. The table names the others.
  const mapped = lines.filter(([, v]) => !v.name).map(([id, { line }]) => ({ type: "way", id: +id, tags: { highway: "footway", bridge: "yes", name: "Ponte" }, geometry: line.map(([lat, lon]) => ({ lat, lon })) }));
  assert.ok(mapped.length < lines.length);
  const { found } = await readStreets("nowhere", { center: CENTER, reach: 3000 }, async () => mapped);
  assert.deepEqual(found.map((w) => w.id).sort(), lines.map(([id]) => +id).sort());
  for (const w of found) assert.equal(w.tags.surfaceKind, "walk", `${w.id} would be walked on, but not seen`);
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import kelowna, { LEVEL, leveled } from "../src/builder/cities/ca-kelowna.mjs";
import { photoKey } from "../src/builder/ground.mjs";
import { blueLakesIn } from "../src/builder/records.mjs";

test("Kelowna's own file covers its map", () => {
  const [s, w, n, e] = kelowna.box;
  for (const [lat, lon] of [[49.8421, -119.5647], [49.9319, -119.4253]]) assert.ok(lat > s && lat < n && lon > w && lon < e);
  assert.equal(kelowna.trees.every, true);
  assert.equal(blueLakesIn([(s + n) / 2, (w + e) / 2]), true);
});

test("only Kelowna gets its satellite photo", () => {
  assert.equal(photoKey("ca", [49.887, -119.495]), "kelowna");
  assert.notEqual(photoKey("ca", [49.28, -123.12]), "kelowna");
});

test("the holes in Kelowna's bare ground are filled, and only those", () => {
  const at = leveled(() => 330);
  for (const [lat, lon, , , up] of LEVEL) assert.equal(at(lat, lon), up);
  assert.equal(at(49.8853, -119.477432), 330);
});

test("the map's ground has none of those holes, and every outline read off the scan is on the map", () => {
  const { hills } = JSON.parse(readFileSync(new URL("../../../places/ca/kelowna/scene.json", import.meta.url), "utf8"));
  let up = 0, lowest = Infinity;
  for (const step of hills.steps) lowest = Math.min(lowest, (up += step) / 10);
  // The lake is about 12 m above the map's zero.
  assert.ok(lowest > 9, `the lowest ground is ${lowest} m`);
  assert.equal(JSON.parse(readFileSync(new URL("../src/builder/cities/ca-kelowna-scanned.json", import.meta.url), "utf8")).buildings.length, 73);
});

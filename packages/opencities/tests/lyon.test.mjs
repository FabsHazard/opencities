import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

// Made-up answers go in a folder of their own, so no later build reads them.
const cache = mkdtempSync(join(tmpdir(), "lyon-")), before = process.env.OPENCITIES_CACHE;
process.env.OPENCITIES_CACHE = cache;
const { default: lyon, others, standing, whole } = await import("../src/builder/cities/fr-lyon.mjs");
const { LIDAR } = await import("../src/builder/france.mjs"), { shapeOf } = await import("../src/builder/plants.mjs"), { groundCredit, needsCalm, wholeGround } = await import("../src/builder/records.mjs");
if (before === undefined) delete process.env.OPENCITIES_CACHE; else process.env.OPENCITIES_CACHE = before;
after(() => rmSync(cache, { recursive: true, force: true }));

const tree = (codegenre, essence, m, at = [4.835, 45.7578]) => ({ geometry: at && { type: "Point", coordinates: at }, properties: { codegenre, essence, hauteurtotale_m: m } });

test("Lyon stands on the laser scan's ground, with level rivers", () => {
  assert.equal(groundCredit([45.7578, 4.832]), LIDAR);
  assert.ok(wholeGround([45.7578, 4.832]));
  assert.ok(needsCalm([45.7578, 4.832]));
});

test("empty spots and stumps in Lyon's list are no trees", () => {
  const found = standing([tree(2, "Platanus x hispanica", 18), tree(0, "Emplacement libre", 0), tree(1, "Souche", 0), tree(2, "Tilia cordata", 0), tree(2, "Acer", 180), tree(2, "Celtis", 2), tree(2, "Celtis", 9, null)]);
  assert.deepEqual(found.map((t) => t.tall), [18, 6, 6, 3]);
  assert.equal(found[0].shape, shapeOf("Platanus"));
  assert.deepEqual([found[0].lat, found[0].lon], [45.7578, 4.835]);
});

test("a tree in the scan that the city lists already is drawn once", () => {
  const box = [45.75, 4.82, 45.77, 4.85], east = (m) => 4.835 + m / (111320 * Math.cos((45.76 * Math.PI) / 180)), at = (m, tall = 10) => ({ lat: 45.76, lon: east(m), tall });
  const plane = [{ ...at(0), shape: shapeOf("Platanus") }], lime = [{ ...at(0), shape: shapeOf("Tilia") }];
  // A plane tree's crown is wide, so the scan's top can be far from the trunk.
  assert.equal(others([at(9), at(14)], plane, box, 10).length, 1);
  assert.equal(others([at(3), at(9), at(14)], lime, box, 10).length, 2);
  // With little room, the middle of the map comes first, and then the tallest.
  assert.deepEqual(others([{ lat: 45.7501, lon: 4.8201, tall: 30 }, at(20, 5), at(40, 12)], [], box, 2).map((t) => t.tall), [12, 5]);
  assert.equal(others([at(20)], [], box, -5).length, 0);
});

test("Lyon's trees can be read without a box, as the command for tree shapes does", async (t) => {
  let answer; const asked = [];
  t.mock.method(globalThis, "fetch", async (url) => { asked.push(String(url)); return new Response(JSON.stringify(answer)); });
  answer = { numberMatched: 1, features: [tree(2, "Platanus", 18)] };
  const read = await lyon.trees.read();
  assert.deepEqual(read.map((q) => q.tall), [18]);
  assert.match(decodeURIComponent(asked[0]), /BBOX=45\.69,4\.75,45\.82,4\.93,/);
  // One request: the laser scan isn't read for shapes.
  assert.equal(asked.length, 1);
});

test("a list of trees that was cut off is not kept", () => {
  const said = (numberMatched) => Buffer.from(JSON.stringify({ numberMatched, features: [tree(2, "Platanus", 18)] }));
  assert.ok(whole(said(1)));
  assert.equal(whole(said(2)), false);
  assert.throws(() => whole(said(1).subarray(0, 40)));
});

test("a list of trees that was cut off is asked for again", async (t) => {
  rmSync(cache, { recursive: true, force: true });
  let asked = 0;
  t.mock.method(globalThis, "setTimeout", (go) => { go(); });
  t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({ numberMatched: 2, features: [tree(2, "Platanus", 18), tree(2, "Celtis", 9)].slice(0, ++asked) })));
  assert.equal((await lyon.trees.read()).length, 2);
  assert.equal(asked, 2);
});

test("hollow tiles are red, and barges are no plaster houses", () => {
  const houses = [{ id: 7, tags: { building: "yes" }, official: { roof: "canal", likely: "canal" } }, { id: 8, tags: { building: "yes" }, official: { roof: "slate" } }, { id: 9, tags: { building: "houseboat" } }, { id: 10, tags: { building: "boat", "building:colour": "red" } }];
  lyon.houseRoofs(houses);
  assert.deepEqual(houses[0].official, { roof: "terracotta", likely: "terracotta" });
  assert.deepEqual(houses[1].official, { roof: "slate" });
  assert.equal(houses[1].tags["building:colour"], undefined);
  assert.match(houses[2].tags["building:colour"], /^#/);
  assert.equal(houses[2].tags["roof:shape"], "flat");
  assert.equal(houses[3].tags["building:colour"], "red");
});

test("ruins that the ground already has are no blocks", () => {
  const ruins = [{ id: 1, tags: { building: "tier", layer: "-1" } }, { id: 2, tags: { building: "temple", ruins: "yes", layer: "-1" } }, { id: 3, tags: { building: "yes", surface: "grass" } }, { id: 4, tags: { building: "yes", ruins: "yes" } }, { id: 5, tags: { building: "temple" } }];
  lyon.houseRoofs(ruins);
  assert.deepEqual(ruins.map((b) => b.tags.building), ["no", "no", "no", "yes", "temple"]);
});

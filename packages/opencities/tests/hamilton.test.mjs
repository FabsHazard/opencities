import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

// Before anything is imported, because the folder for downloads is chosen then.
const folder = mkdtempSync(join(tmpdir(), "hamilton-"));
process.env.OPENCITIES_CACHE = folder;
after(() => rmSync(folder, { recursive: true, force: true }));

test("a tile of a survey that was cut off is asked for again and never kept", async () => {
  const { nztm, openSurvey } = await import("../src/builder/newzealand.mjs"), real = globalThis.fetch, wait = globalThis.setTimeout, spot = [-37.8263, 175.2249], [east, north] = nztm(...spot);
  // A survey file of one tile, 512 pixels wide, whose tile is 100 bytes long and lies past the first 64 KB.
  const head = Buffer.alloc(65536), tags = [[256, 3, 1, 512], [257, 3, 1, 512], [259, 3, 1, 34887], [322, 3, 1, 512], [324, 4, 1, 70000], [325, 4, 1, 100], [33550, 12, 3, 1000], [33922, 12, 6, 1100]];
  head.write("II"); head.writeUInt16LE(42, 2); head.writeUInt32LE(8, 4); head.writeUInt16LE(tags.length, 8);
  tags.forEach(([tag, kind, many, value], i) => { const p = 10 + i * 12; head.writeUInt16LE(tag, p); head.writeUInt16LE(kind, p + 2); head.writeUInt32LE(many, p + 4); if (kind === 3) head.writeUInt16LE(value, p + 8); else head.writeUInt32LE(value, p + 8); });
  [1, 1, 0].forEach((v, i) => head.writeDoubleLE(v, 1000 + i * 8)); [0, 0, 0, east - 256, north + 256, 0].forEach((v, i) => head.writeDoubleLE(v, 1100 + i * 8));
  const asked = [], sizes = () => readdirSync(folder).map((f) => statSync(join(folder, f)).size);
  globalThis.setTimeout = (f) => wait(f, 0);
  globalThis.fetch = async (_, { headers: { Range } }) => { if (/bytes=0-/.test(Range)) return new Response(head, { status: 206 }); asked.push([Range, sizes()]); return new Response(Buffer.alloc(asked.length === 1 ? 40 : 100, 7), { status: 206 }); };
  try {
    // The made-up tile holds no heights, so opening it fails in the end. What counts is what was asked for, and what stayed.
    await openSurvey("hamilton-ground", [spot[0] - 0.0001, spot[1] - 0.0001, spot[0] + 0.0001, spot[1] + 0.0001], 1).catch(() => {});
    assert.deepEqual(asked.map(([range]) => range), ["bytes=70000-70099", "bytes=70000-70099"]);
    assert.ok(!asked[1][1].includes(40), "the piece that was cut off isn't kept");
    assert.ok(sizes().includes(100), "the whole one is");
  } finally { globalThis.fetch = real; globalThis.setTimeout = wait; }
});

test("only Hamilton uses Hamilton's photos", async () => {
  const { photoKey, photosAt } = await import("../src/builder/ground.mjs");
  assert.equal(photoKey("nz", [-37.807, 175.262]), "hamilton");
  assert.match(photosAt("nz", [-37.807, 175.262]).source.url, /hamilton_2025_0\.05m/);
  assert.equal(photoKey("nz", [-44.67, 167.92]), "nz", "Milford Sound");
  assert.equal(photosAt("nz", [-36.85, 174.76]), null, "Auckland");
});

test("each survey has an address of its own, and roofs and trees share one credit", async () => {
  const { GROUND, HAMILTON_PHOTO, SURFACE } = await import("../src/builder/hamilton.mjs"), { default: hamilton } = await import("../src/builder/cities/nz-hamilton.mjs");
  assert.equal(new Set([GROUND, SURFACE, HAMILTON_PHOTO.source].map((s) => s.url)).size, 3);
  assert.deepEqual(hamilton.source, hamilton.trees.source);
  assert.equal(hamilton.trees.positionsOnly, true, "species come from OpenStreetMap");
});

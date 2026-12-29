import assert from "node:assert/strict";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import leon, { googleHouses } from "../src/builder/cities/mx-leon.mjs";

const row = (lat, lon, score, d = 0.0001) => `${lat},${lon},120.5,${score},"POLYGON((${lon} ${lat}, ${lon + d} ${lat}, ${lon + d} ${lat + d}, ${lon} ${lat + d}, ${lon} ${lat}))",76F2XXXX+XX`;

test("León reads the outlines inside its box from Google's file, without the repeated corner", async () => {
  const rows = [row(21.12, -101.68, 0.71), row(21.9, -101.68, 0.95), row(21.13, -101.67, 0.9), "", "broken,row"].join("\n");
  const found = await googleHouses([21.1, -101.7, 21.2, -101.6], async () => gzipSync(rows));
  assert.equal(found.length, 2);
  assert.deepEqual(found[0].ring, [[-101.68, 21.12], [-101.68 + 0.0001, 21.12], [-101.68 + 0.0001, 21.12 + 0.0001], [-101.68, 21.12 + 0.0001]]);
  assert.deepEqual([found[0].found, found[0].main, found[0].confidence], ["Google", true, 0.71]);
});

test("León's box holds its map", () => {
  const [s, w, n, e] = leon.box;
  assert.ok(s < 21.1225 - 0.057 && n > 21.1225 + 0.057 && w < -101.6828 - 0.061 && e > -101.6828 + 0.061);
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { drawsFalls, groundStep } from "../src/builder/records.mjs";

test("Squamish draws its waterfalls, and Vancouver has none", () => {
  assert.ok(drawsFalls([49.715, -123.145]));
  assert.equal(drawsFalls([49.28, -123.12]), false);
});

test("Squamish's ground is light enough not to freeze the page, and finer at its bridges", () => {
  const { hills } = JSON.parse(readFileSync(new URL("../../../places/ca/squamish/scene.json", import.meta.url), "utf8")), squares = hills.fine.squares.length;
  // Three corners of 4 bytes for each of a square's two triangles. A square that is cut finer has 64 times as many. Lists over about 10 MB froze the page.
  assert.ok(((hills.across - 1) ** 2 + squares * 63) * 24 < 10_300_000);
  assert.ok(squares > 100);
  assert.equal(groundStep([49.715, -123.145]), 20);
});

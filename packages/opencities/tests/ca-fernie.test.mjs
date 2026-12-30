import assert from "node:assert/strict";
import { test } from "node:test";
import { drawsFalls } from "../src/builder/records.mjs";

test("Fernie draws its waterfalls, and Vancouver has none", () => {
  assert.ok(drawsFalls([49.49, -115.07]));
  assert.equal(drawsFalls([49.28, -123.12]), false);
});

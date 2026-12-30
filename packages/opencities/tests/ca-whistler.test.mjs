import assert from "node:assert/strict";
import { test } from "node:test";
import { stays } from "../src/builder/cities/ca-whistler.mjs";
import { drawsFalls } from "../src/builder/records.mjs";

test("Whistler draws its waterfalls, and Vancouver has none", () => {
  assert.ok(drawsFalls([50.1, -122.95]));
  assert.equal(drawsFalls([49.28, -123.12]), false);
});

test("the open tank of the wastewater plant is no house, and its neighbors stay", () => {
  const house = (lat, lon) => ({ ring: [[lon - 0.0001, lat - 0.0001], [lon + 0.0001, lat - 0.0001], [lon + 0.0001, lat + 0.0001], [lon - 0.0001, lat + 0.0001]] });
  assert.equal(stays(house(50.084648, -123.03898)), false);
  assert.equal(stays(house(50.084648 + 0.0003, -123.03898)), true);
  assert.equal(stays(house(50.084648, -123.03898 + 0.0004)), true);
});

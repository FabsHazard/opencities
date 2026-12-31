import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { districtsIn, inTurn, mapRead, mayAddPlace, withMap } from "../scripts/map-read.mjs";

const ADDS = [{ filename: "places/us/boise/place.json", status: "added" }], ANSWER = { verdict: "pass", summary: "Fine", findings: [{ file: "a", problem: "b", change: "c" }] };
const fault = (severity, i = 0) => ({ kind: "landmark", severity, id: `w${i}`, name: `Tower ${i}`, at: [43.6, -116.2], text: "is wholly under the ground" });
const read = (places, files = ADDS, all = true) => mapRead(7, "abc", files, all, async () => ({ places }));
const place = (findings, more) => ({ place: "places/us/boise", new: true, findings, problem: null, ...more });

test("only a pull request that may add a place is looked at", async () => {
  assert.equal(mayAddPlace(ADDS, true), true);
  assert.equal(mayAddPlace([{ ...ADDS[0], status: "modified" }], true), false);
  assert.equal(mayAddPlace([{ filename: "places/us/boise/scene.json", status: "added" }], false), true, "the list may lack the file that says so");
  const never = () => assert.fail("nothing to look at");
  assert.deepEqual(await mapRead(7, "abc", [{ filename: "site/a.ts", status: "added" }], true, never), { faults: [], notes: [] });
});

test("a likely fault stops a new place, and a warning is only for the reviewer", async () => {
  const odd = await read([place([fault("warning"), fault("info", 1)])]);
  assert.deepEqual([odd.faults.length, odd.notes.length], [0, 1]);
  assert.match(odd.notes[0], /Tower 0 at 43\.6, -116\.2/);
  assert.doesNotMatch(odd.notes[0], /Tower 1/);
  assert.equal(withMap(ANSWER, odd), ANSWER);
  const wrong = await read([place(Array.from({ length: 10 }, (_, i) => fault("error", i)))]), answer = withMap(ANSWER, wrong);
  assert.equal(answer.verdict, "stop");
  assert.equal(answer.findings.length, 2);
  assert.match(answer.findings[0].problem, /Tower 7.*and 2 more/);
});

test("a place that is live already says nothing", async () => {
  assert.deepEqual(await read([place([fault("error")], { new: false })]), { faults: [], notes: [] });
});

test("a check that breaks leaves the look to a person and never stops anybody", async () => {
  const broken = await mapRead(7, "abc", ADDS, true, async () => { throw new Error("no git"); });
  assert.deepEqual([broken.faults.length, broken.notes.length], [0, 1]);
  assert.match((await read([place([], { problem: "it has no scene.json" })])).notes[0], /couldn't read places\/us\/boise/);
});

test("the job installs the same three as the project, which the map's ground needs", () => {
  const { version } = JSON.parse(readFileSync(new URL("../../package-lock.json", import.meta.url), "utf8")).packages["node_modules/three"];
  assert.ok(readFileSync(new URL("../../.github/workflows/claude-review.yml", import.meta.url), "utf8").includes(` three@${version} `));
});

test("maps are looked at one after the other, and one that fails doesn't stop the next", async () => {
  let now = 0, most = 0;
  const look = inTurn(async (n) => { most = Math.max(most, ++now); await new Promise((r) => setTimeout(r, 2)); now--; if (n === 2) throw new Error("no"); return n; });
  assert.deepEqual((await Promise.allSettled([1, 2, 3].map((n) => look(n)))).map((r) => r.value ?? r.reason.message), [1, "no", 3]);
  assert.equal(most, 1);
});

test("a new town that is a whole district on the map goes back to its author", async () => {
  const entries = new Map([["relation/1", { addresstype: "county", address: { country_code: "np" } }], ["node/2", { addresstype: "town" }], ["relation/3", { addresstype: "county", address: { country_code: "gb" } }], ["relation/4", { addresstype: "province", extratags: { linked_place: "city" } }]]);
  const towns = [...entries.keys(), "way/5"].map((osm, i) => place([], { place: `places/np/t${i}`, osm })), look = async () => ({ places: towns });
  const { faults } = await mapRead(7, "abc", ADDS, true, look, (l) => districtsIn(l, async () => entries));
  assert.deepEqual(faults.map((f) => f.file), ["places/np/t0/place.json"]); assert.match(faults[0].problem, /relation\/1, which is a whole district/);
  assert.equal(withMap(ANSWER, { faults }).verdict, "stop");
  assert.deepEqual(await districtsIn(towns, async () => { throw new Error("busy"); }), [], "a map that doesn't answer stops nobody");
  assert.deepEqual(await districtsIn([place([])], () => assert.fail("nothing to ask")), []);
});

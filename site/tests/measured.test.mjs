import assert from "node:assert/strict";
import test from "node:test";
import { linesOf, PLACES, RUNS } from "../scripts/round.mjs";
import { timedOf } from "../src/lib/dashboard.ts";
import { join } from "../src/lib/measured.ts";

const about = { machine: "mini", date: "2026-12-31", commit: "c" }, machines = { mini: { name: "Mac mini", system: null, browser: null, graphics: null, limits: true } };
const rows = PLACES.flatMap((place, k) => Array.from({ length: RUNS }, (_, i) => ({ place, "opens ms": 600 + k * 100 + i, "longest freeze ms": 80 + i })));
const results = PLACES.map((place) => ({ place, visits: Array.from({ length: RUNS }, (_, i) => ({ parts: { turn: { p95: 10 }, low: { p95: 20.04 + i }, across: { p95: 5 } } })) }));

test("a round has a line for each place and metric, with the middle of its visits", () => {
  const lines = linesOf(rows, results, about);
  assert.equal(lines.length, PLACES.length * 3);
  assert.deepEqual(lines[0], { place: PLACES[0], metric: "open", value: 604, ...about, runs: 9, each: [600, 601, 602, 603, 604, 605, 606, 607, 608] });
  assert.equal(lines.find((l) => l.metric === "frame").value, 24, "the worst movement counts");
  assert.throws(() => linesOf(rows.slice(1), results, about), /8 good visits/);
  assert.throws(() => linesOf(rows, results.slice(1), about), /0 good visits/);
});

test("newer rounds join those of the build, and what isn't whole is left out", () => {
  const lines = linesOf(rows, results, about), old = lines.map((l) => ({ ...l, date: "2026-12-30" })), snapshot = (date, score) => ({ date, judge: "j", method: "", note: "", landmarks: [{ place: "a/b", id: "w1", name: "X", score, commit: "c" }] });
  const all = join({ timings: old, machines }, [snapshot("2026-12-29", 70)], { timings: [...lines, { ...lines[0], value: "fast" }, null, { ...lines[0], date: "today" }] }, { snapshots: [snapshot("2026-12-31", 72), snapshot("2026-12-30", 700), snapshot("2026-12-29", 71)] });
  assert.equal(all.timings.length, 18);
  assert.deepEqual(timedOf(all.timings, "open", all.machines)[0].slowest.map((p) => p.day), ["2026-12-30", "2026-12-31"]);
  assert.deepEqual(all.snapshots.map((s) => [s.date, s.landmarks[0].score]), [["2026-12-29", 71], ["2026-12-31", 72]]);
  for (const nothing of [null, undefined, "<html>", { timings: 1, snapshots: {} }]) assert.deepEqual(join({ timings: old, machines }, [], nothing, nothing), { timings: old, machines, snapshots: [] });
});

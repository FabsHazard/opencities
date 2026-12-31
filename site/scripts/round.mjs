// The daily round of load time and smoothness for /dev/metrics, on the computer whose earlier rounds it is compared with.
//   MACHINE=mac-mini OUT=round.json node site/scripts/round.mjs
// It needs the site running with the newest main, as speed.mjs does, and a computer that does nothing else meanwhile. It always times the same places,
// because the page compares only days on which all of them were timed. The lines it writes go into `timings`, see src/data/timings.json.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const PLACES = ["pl/warsaw", "fr/paris", "gb/london"], RUNS = 9;
const middle = (list) => { const s = [...list].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const tenth = (n) => Math.round(n * 10) / 10;

/** A round as lines of timings.json. `rows` are from speed.mjs, one for each visit, and `results` from frames.mjs. Throws when a visit is missing, so half a round never counts. */
export function linesOf(rows, results, { machine, date, commit }) {
  const line = (place, metric, each) => {
    if (each.length !== RUNS || !each.every((n) => Number.isFinite(n) && n >= 0)) throw new Error(`${place} ${metric}: ${each.length} good visits, not ${RUNS}`);
    const kept = each.map(tenth);
    return { place, metric, value: tenth(middle(kept)), machine, date, commit, runs: RUNS, each: kept };
  };
  return PLACES.flatMap((place) => {
    const mine = rows.filter((r) => r.place === place), visits = results.find((r) => r.place === place)?.visits ?? [];
    return [
      line(place, "open", mine.map((r) => r["opens ms"])),
      line(place, "freeze", mine.map((r) => r["longest freeze ms"])),
      // What 1 frame in 20 goes over, on the worst of the three movements.
      line(place, "frame", visits.map((v) => Math.max(...Object.values(v.parts).map((p) => p.p95)))),
    ];
  });
}

function main() {
  const { MACHINE: machine, OUT: out } = process.env;
  if (!machine || !out) throw new Error("Say which computer this is and where the round goes: MACHINE=mac-mini OUT=round.json");
  const root = fileURLToPath(new URL("../..", import.meta.url)), git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  if (git("status", "--porcelain", "--untracked-files=no")) throw new Error("This checkout has changes of its own, so its times wouldn't be those of main");
  const folder = mkdtempSync(join(tmpdir(), "round-")), date = new Date().toISOString().slice(0, 10), commit = git("rev-parse", "HEAD");
  // Without what would make this round another kind of test than the ones before.
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !["SLOW", "DESKTOP", "FIRST", "TOUR", "WALK", "SIZES", "A", "B", "PHONE", "NIGHT", "RAF", "COUNTS", "STEPS", "ANGLE"].includes(k)));
  const run = (name, places, more) => {
    const file = join(folder, `${name}.json`), { signal } = spawnSync(process.execPath, [join(root, "site/scripts", `${name}.mjs`), ...places], { cwd: root, stdio: "inherit", env: { ...env, ...more, OUT: file } });
    // speed.mjs also ends with an error when a place is over a limit, and those times count like any others.
    if (signal || !existsSync(file)) throw new Error(`${name}.mjs didn't finish`);
    return JSON.parse(readFileSync(file, "utf8"));
  };
  try {
    // The places take turns, so a computer that warms up doesn't slow only the last one.
    const speed = run("speed", Array.from({ length: RUNS }, () => PLACES).flat()), frames = run("frames", PLACES, { RUNS: String(RUNS) });
    writeFileSync(out, `${JSON.stringify({ about: speed.about, timings: linesOf(speed.rows, frames.results, { machine, date, commit }) }, null, 1)}\n`);
    console.log(`Wrote ${out}`);
  } finally { rmSync(folder, { recursive: true, force: true }); }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();

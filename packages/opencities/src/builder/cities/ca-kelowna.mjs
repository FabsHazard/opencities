import { readFileSync } from "node:fs";
import { LIDARBC } from "../lidarbc.mjs";
import { OVERTURE } from "../valley.mjs";
import { leafy } from "../leafy.mjs";
import { METERS } from "../geo.mjs";
import { CONE, ROUND } from "../../engine/tree-shapes.mjs";

// Kelowna, British Columbia, on both shores of Okanagan Lake, under Knox Mountain. LidarBC flew it in 2024 and 2025.
// `moved` was measured on the walls of 21,019 buildings, which lie within a quarter of a meter of the same roofs in the scan nearly everywhere.
// UBC Okanagan's downtown tower is still under construction, and the map already draws it at full height.
// Buildings that neither OpenStreetMap nor Microsoft's outlines have. Their corners are read off the province's scan.
const seen = JSON.parse(readFileSync(new URL("./ca-kelowna-scanned.json", import.meta.url), "utf8")).buildings;
const scan = leafy({ seen, zone: 11, moved: [0, 0], since: 2024, unfinished: [1515572451] });
/** Spots where the scan's bare ground is wrong or out of date, as [latitude, longitude, meters east and west, meters north and south, meters above the sea]. The first four are holes of up to 20 m, each at a single spot. The last is the building pit of UBC Okanagan's tower, whose foundation was poured in April 2025. Buildings beside a hole would sink into it. */
export const LEVEL = [
  [49.884988, -119.477432, 8, 8, 350.3], [49.879454, -119.44015, 8, 8, 367.1], [49.879203, -119.443859, 8, 8, 364.9], [49.876562, -119.476456, 8, 8, 349.4],
  [49.88945, -119.49147, 27, 48, 344.2],
];
/** The ground from `read`, with those spots at their own height. */
export const leveled = (read) => (lat, lon, world) => { const spot = LEVEL.find(([y, x, wide, high]) => Math.abs(lat - y) * METERS < high && Math.abs(lon - x) * METERS * Math.cos((y * Math.PI) / 180) < wide); return spot ? spot[4] : read(lat, lon, world); };
const roll = (n) => { const x = Math.sin((n % 100003) * 12.9898) * 43758.5453; return x - Math.floor(x); };

export default {
  box: [49.82, -119.6, 49.955, -119.39], mostTrees: 60000, ground: async (...asked) => leveled(await scan.ground(...asked)), mountains: true, peaks: true, step: 14, hilly: true, blueLakes: true, joins: true, roofs: scan.roofs, bridges: scan.bridges,
  groundSource: { ...LIDARBC, used: "Bare ground, bridges, and heights and shapes of roofs, from the surveys of 2024 and 2025" },
  source: OVERTURE,
  // Ponderosa pine and Douglas fir cover the hills, and broad leaves are common in town and in the orchards. These shares are a guess.
  trees: { source: { ...LIDARBC, used: "Positions and heights of trees" }, read: async (box) => (await scan.trees({ most: 60000 })(box)).map((t, k) => ({ ...t, shape: roll(k * 7 + 3) < (t.tall < 10 ? 0.15 : t.tall < 18 ? 0.4 : 0.65) ? CONE : ROUND })), every: true },
};

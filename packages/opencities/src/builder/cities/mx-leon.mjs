import { Readable } from "node:stream";
import { createGunzip } from "node:zlib";
import { GEDTM, townGround } from "../gedtm.mjs";
import { getBytes } from "../net.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** The ground around the Arco de la Calzada. From above, the arch looks like a house. */
const ARCO = [[-101.67223, 21.11876], [-101.67188, 21.11876], [-101.67188, 21.11903], [-101.67223, 21.11903]];
const GOOGLE = "https://storage.googleapis.com/open-buildings-data/v3/polygons_s2_level_6_gzip_no_header/842b_buildings.csv.gz";

/** Every outline of Google's Open Buildings v3 inside a box of [south, west, north, east]. Overture passes on only some of them, and left whole blocks of the center empty. The file covers S2 cell 842b, which holds all of León, and has no header. */
export async function googleHouses([s, w, n, e], read = getBytes) {
  const out = [], take = (row) => {
    const [lat, lon, , confidence] = row.split(",", 4).map(Number);
    if (!(lat >= s && lat <= n && lon >= w && lon <= e)) return;
    const ring = row.match(/POLYGON\s*\(+([^)]+)\)/)?.[1].split(",").map((q) => q.trim().split(/\s+/).map(Number));
    if (ring?.length > 3) out.push({ ring: ring.slice(0, -1), main: true, found: "Google", confidence });
  };
  let rest = "";
  for await (const part of Readable.from([await read(GOOGLE, { timeout: 900_000 })]).pipe(createGunzip())) {
    const rows = (rest + part.toString("latin1")).split("\n");
    rest = rows.pop();
    rows.forEach(take);
  }
  if (rest) take(rest);
  return out;
}

/** Houses that the map lacks, and Google's satellite heights of 2023 for every building without a height or floors on the map. */
async function roofs(buildings, box, { say }) {
  const taken = [...buildings.map(lineOf).filter((l) => l.length > 3), ARCO];
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "85_EPSG_32614_2023_06_30.json", zone: 14 }, box);
  // Google's outlines follow single houses. Few of them reach the score for 80% precision here, so the heights decide: where the satellites saw nothing standing in 2023, there is no house.
  const google = withTops(unmapped(await googleHouses(box), taken), at).filter((q) => q.m);
  const others = (await overturePieces(box, say)).filter((q) => q.found === "Microsoft");
  const more = withTops(unmapped(others, [...taken, ...google.map((q) => q.ring)]), at);
  say(`Google's own files have ${google.length} houses here that the map lacks, and Microsoft adds ${more.length}.`);
  // The builder keeps the outlines nearest the center as single houses, and joins the rest into blocks.
  return { added: addTops(buildings, at), houses: [...google, ...more].map((q) => ({ ...q, own: true })) };
}

// León lies in the wide valley of the Río de los Gómez, and its houses climb the hills in the north.
export default {
  box: [21.0, -101.85, 21.26, -101.52], roofs, joins: true, hilly: true, groundSource: GEDTM,
  // The city lies at about 1,800 m, far above the usual ceiling for taking false hills out. Without this, the Teatro del Bicentenario stood on a hill of 19 m that isn't there.
  ground: (box, say, ways) => townGround(box, say, ways, { near: 75, ceiling: 1950 }),
  // Gardens, street trees and groves that nobody has mapped. October 20, 2026 had no clouds, at the end of the rainy season. By spring the grass is dry and brown.
  greenery: { day: "S2C_MSIL2A_20261020T171331_R112_T14QKJ_20261020T201708", cover: "ESA_WorldCover_10m_2021_v200_N21W102",
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, how close trees stand, and where there is farmland" } },
  source: { name: "Google Open Buildings v3, with heights from Google Open Buildings 2.5D Temporal (2023), and Microsoft Global ML Building Footprints from the Overture Maps Foundation", short: "Google Open Buildings, Microsoft, Overture", license: "CC BY 4.0, also offered under ODbL-1.0 (Google); ODbL-1.0 (Microsoft)", url: "https://sites.research.google/gr/open-buildings/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};

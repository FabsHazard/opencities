import { GEDTM, townGround } from "../gedtm.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** Houses that the map lacks, and Google's satellite heights of 2023 for every building without a height or floors on the map. */
async function roofs(buildings, box, { say }) {
  const pieces = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "95_EPSG_32721_2023_06_30.json", zone: 21, south: true }, box);
  return { added: addTops(buildings, at), houses: withTops(pieces, at) };
}

/** The middle of the football stadium, by OpenStreetMap's way 119937010, and how far its false hill reaches, in meters. */
const STADIUM = [-34.9138575, -57.989049], FLAT = 145, EDGE = 210;

/** Lays the stadium level with the land around it. The world's heights took its roof for ground, which put a false hill of over 30 m on the pitch. Its new height is the middle one of 16 spots just past that hill. */
export function leveled(ground) {
  const [lat0, lon0] = STADIUM, ky = 111320, kx = ky * Math.cos((lat0 * Math.PI) / 180);
  const around = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8).map((a) => ground(lat0 + (EDGE * Math.sin(a)) / ky, lon0 + (EDGE * Math.cos(a)) / kx)).filter((z) => z !== null).sort((a, b) => a - b);
  if (!around.length) return ground;
  const level = around[around.length >> 1];
  return (lat, lon) => {
    const z = ground(lat, lon), far = Math.hypot((lat - lat0) * ky, (lon - lon0) * kx);
    if (z === null || far >= EDGE) return z;
    const t = Math.min(1, (EDGE - far) / (EDGE - FLAT));
    return z + (level - z) * t * t * (3 - 2 * t);
  };
}

// La Plata lies on flat land between the Río de la Plata and farmland, 50 km from Buenos Aires. No open laser scan covers it.
export default {
  box: [-35.04, -58.095, -34.8, -57.81], roofs, lighter: { stray: 6, least: 40 }, step: 50,
  ground: async (box, say, ways, options) => leveled(await townGround(box, say, ways, options)), groundSource: { ...GEDTM, used: "Ground heights, with the football stadium laid level with the land around it" },
  // Street trees, gardens and groves that nobody has mapped. November 25, 2026 had no clouds, late in spring.
  // The size of the plots is typical, not measured.
  greenery: { plot: [150, 90], tile: 15, day: "S2B_MSIL2A_20261125T133839_R124_T21HVB_20261125T184549", cover: "ESA_WorldCover_10m_2021_v200_S36W060",
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, how close trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};

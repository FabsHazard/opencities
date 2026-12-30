import { PALM, SLENDER } from "../../engine/tree-shapes.mjs";
import { middle } from "../geo.mjs";
import { overpass } from "../net.mjs";
import { shapeFrom } from "../plants.mjs";
import { heightOf, LOCAL, solemn } from "../sections.mjs";

// Typical numbers of floors from the mapped examples on the two sides of the harbour.
// Keep some of the builder's variation. Only the drawn roof changes, never the recorded height.
function typicalRoof(b, projection) {
  if (b.how || b.t.historic || solemn(b.t) || b.t.min_height || b.t["building:min_level"]) return;
  const kind = b.t.building;
  let floors;
  if (kind === "apartments") {
    const { lat, lon } = projection.from(middle(b.ring));
    // Few blocks have a floor count in the old town, where the sea fronts are lower.
    if (lat > 40.636 && lat < 40.643 && lon > 17.936 && lon < 17.952) return;
    const north = lat >= 40.643;
    floors = north ? (b.size < 250 ? 2 : 3) : (b.size < 450 ? 4 : 5);
  } else if (kind === "detached" || kind === "retail" || (b.size < 250 && /^(shed|garage|garages)$/.test(kind))) {
    floors = 1;
  } else return;
  const [typical] = heightOf({ building: kind, "building:levels": String(floors) }, 0, LOCAL.it.home);
  b.height = typical + Math.max(-1, Math.min(1, (b.height - typical) / 5));
}

// The short row on Via Conserva and the scattered trees along Via Porta Lecce.
// These are the mapped trees, not a count of the ones that survive.
const small = new Set([4312788581, 4312788582, 4312788583, 4312788584, 4312788585, 4312788586, 4312788587, 4312788588,
  7360055044, 7360055045, 7370712307, 7370712329]);

// A local contributor's estimate for street trees. Leave the woods and
// the holm oaks in Piazza Cairoli alone.
function streetTree({ lat, lon, tags, id }, tall) {
  const shape = shapeFrom(tags);
  if (shape || tags.species || tags.genus || tags.taxon) return { lat, lon, tall, shape };
  if (small.has(id)) return { lat, lon, tall: tags.height ? tall : tall * 0.55, shape: SLENDER };
  const cairoli = lat > 40.6352 && lat < 40.636 && lon > 17.9419 && lon < 17.94305;
  const centre = lat > 40.632 && lat < 40.643 && lon > 17.936 && lon < 17.952;
  const casale = lat >= 40.643 && lat < 40.652 && lon > 17.932 && lon < 17.953;
  return { lat, lon, tall, shape: !cairoli && (centre || casale) ? PALM : shape };
}

// Around the monument most trees are generated inside green areas. Estimate
// a mixed canopy here too, stopping short of the wood east of the monument.
const palms = (lat, lon) => lat > 40.644 && lat < 40.646 && lon > 17.945 && lon < 17.9482 ? 0.7 : 0;

async function read(box) {
  const { treeHeight } = await import("../scene.mjs");
  const bounds = box.map((v) => v.toFixed(5)).join(",");
  const trees = await overpass(`[out:json][timeout:60];node["natural"="tree"](${bounds});out body;`);
  return trees.map((tree) => streetTree(tree, treeHeight(tree)));
}

const source = { name: "OpenStreetMap contributors", license: "ODbL-1.0", url: "https://www.openstreetmap.org/copyright", used: "Tree positions and known species" };
export default { box: [40.60, 17.90, 40.68, 18.00], typicalRoof, palms, trees: { read, source } };

import { METERS } from "../geo.mjs";
import { valley } from "../valley.mjs";

// Whistler, British Columbia, between Whistler and Blackcomb mountains. The national mosaic has a survey of 2016 here, of the valley floor alone. The slopes above it come from the world's heights.
// `moved` was measured on the walls of 3,686 buildings, which lie within half a meter of the same roofs in the scan nearly everywhere.
// About a fifth of the buildings, on the slopes, are outside the scan. Their heights are estimates.
const town = valley({
  box: [50.0, -123.1, 50.21, -122.8], moved: [0, 0], since: 420_000_000, tallest: 48, flown: "from the survey of 2016",
  streets: [[50.115, -122.955, 1300], [50.095, -122.99, 1100], [50.13, -122.96, 1200], [50.075, -123.03, 900], [50.15, -122.94, 1200], [50.09, -122.955, 900]],
  day: ["S2C_MSIL2A_20250822T190931_R056_T10UDA_20250822T235612", "S2C_MSIL2A_20250822T190931_R056_T10UEA_20250822T235612"], conifers: [0.75, 0.95],
});

/** The open tank of the wastewater plant, as [latitude, longitude, meters around]. The outlines from aerial photos have a building there, and the map has the water. */
const TANK = [50.084648, -123.03898, 16];
/** Whether a house stays on the map: the tank is water, not a building. */
export const stays = ({ ring }) => {
  const n = ring.length, x = ring.reduce((s, q) => s + q[0], 0) / n, y = ring.reduce((s, q) => s + q[1], 0) / n;
  return Math.hypot((x - TANK[1]) * Math.cos((y * Math.PI) / 180), y - TANK[0]) * METERS > TANK[2];
};

export default { ...town, roofs: async (...a) => { const r = await town.roofs(...a); return { ...r, houses: r.houses.filter(stays) }; } };

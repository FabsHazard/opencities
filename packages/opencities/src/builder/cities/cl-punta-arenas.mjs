import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Most residential blocks outside the historic center have streets but no mapped houses.
export default {
  box: [-53.20, -70.99, -53.11, -70.84],
  outlines: overturePieces,
  houses: unmapped,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};

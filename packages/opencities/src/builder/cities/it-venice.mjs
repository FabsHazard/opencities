import { readFileSync } from "node:fs";
import { DBGT, venetoDecks, venetoRoofs } from "../veneto.mjs";

// Venice. Its lagoon city has no street for cars, so `paths` draws the bridges for people on foot instead.
const LOT = "LOTTO COMUNE DI VENEZIA";
/** The faded plaster and brick of a row of houses that the map draws as one building. They are typical of the city, not recorded. */
const WALLS = ["#c98f6b", "#d8b48a", "#b8735a", "#e0c8a4", "#cfa07c", "#d9c3b0", "#c27f66", "#e3d6c0"];
/** Old clay tiles, as they look in openly licensed photos. */
const TILES = ["#a9684a", "#9d5d43", "#b67757", "#93593f", "#ad7354"];
// Every path over a footbridge, by map id, as [latitude, longitude, meters above the street]. site/scripts/art/venice-bridges.mjs makes the file from the map's stairs and the survey's decks.
const PATHS = JSON.parse(readFileSync(new URL("./it-venice-bridges.json", import.meta.url), "utf8")), footbridges = Object.fromEntries(Object.entries(PATHS).map(([id, { line, ...about }]) => [id, Object.assign(line, about)]));
// The three stairs of the Rialto Bridge, which stays out of that file because it has a model. People walk on them, and only the model's steps are drawn.
const RIALTO = {
  450089490: Object.assign([[45.43791, 12.336175, 0], [45.438032, 12.335969, 6.75], [45.438075, 12.335894, 6.75], [45.438197, 12.335686, 0]], { width: 4.6, model: true }),
  121674081: Object.assign([[45.437843, 12.336097, 0], [45.437963, 12.33589, 6.75], [45.438007, 12.335815, 6.75], [45.438128, 12.335605, 0]], { width: 3, model: true }),
  450089491: Object.assign([[45.43798, 12.336258, 0], [45.438101, 12.336049, 6.75], [45.438145, 12.335974, 6.75], [45.438265, 12.335766, 0]], { width: 3, model: true }),
};
export default {
  box: [45.405, 12.28, 45.475, 12.395],
  roofs: venetoRoofs(LOT, { walls: WALLS, tiles: TILES }), source: { ...DBGT, used: "Heights and shapes of roofs, and heights of bridges" },
  flat: true, lagoon: true, paths: true, footbridges: { ...footbridges, ...RIALTO }, bridges: venetoDecks(LOT),
};

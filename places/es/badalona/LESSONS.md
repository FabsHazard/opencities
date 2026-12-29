# What Badalona taught us

- **Catalonia's laser scan can be read after all.** The ICGC's server refused every connection while Barcelona was built. On December 28, 2026 it answered, and gave 22,197 of the 23,722 buildings a measured height. `builder/catalonia.mjs` reads it for any Catalan town: copy `builder/cities/es-badalona.mjs`, and set `area` to the map's center and its reach times 1.05, plus 40 m. With a smaller area, every square is downloaded a second time.
- **The points are already sorted, and have colors.** Roofs, plants, water and bridges are marked, so trees need no guessing, and each roof gets the color that the plane saw. Marks 8 and 9 are ground and water. A pier counts as a roof: the deck of the Pont del Petroli reads 6.3 m above the sea.
- **It is a lot of data.** 72 squares of about 250 MB took half an hour with five downloads at once. Only the grids are kept, 660 MB in `.cache/`.
- **A short bridge can catch the road above it.** Taken as certain, the scan left steps of up to 5 m where bridges meet the next piece of road, and lifted parts of the C-31 5 m too high. `decks()` now says `doubt` and `every`, like the reader for England. `doubt` alone isn't enough: ramps that cross no other road were no longer measured, and one dropped 7 m.
- **Three footpaths still have a steep end,** 3 to 5 m within 11 m: two beside the bridge at 41.4650, 2.2384 and one at 41.4256, 2.2091.
- **The cadastre still didn't answer,** so nothing here depends on it.
- **A hall can be missing its roof on the map.** OpenStreetMap calls the Palau Olímpic a stadium, so it came out as an open bowl until it was listed under `roofed`.
- **The name can be on the wall and not on the building.** "Fàbrica d'Anís del Mono" is the name of the walled grounds on OpenStreetMap. The factory itself, r12359909, has none, so `npm run new` drops it from `facts.json`, and `npm run ready` puts it back.
- **After `npm run new`, run `node site/scripts/art/badalona-pont-del-petroli.mjs places/es/badalona` again.** It puts back the floor that people walk on. `badalona-buildings.mjs` is only needed when a shape changes.
- **The Three Chimneys stand in Sant Adrià de Besòs,** just past the border, so they are on the map but not on the tour.

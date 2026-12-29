# León

To rebuild, run

    npm run new -- "León, Guanajuato" --at="21.1225,-101.6828" --reach 6000 --most 44200 --extract .cache/mexico.osm.pbf

- **OpenStreetMap has few of its buildings:** about 1,100 within 6 km.
- **Overture leaves out many of Google's outlines.** Beside the cathedral it had 2 outlines where Google's own file has 31, so whole blocks of the center were empty. `builder/cities/mx-leon.mjs` reads Google Open Buildings v3 itself, and Microsoft's outlines only fill what is left.
- **Google's score is too strict here.** Most houses of León stay below the score for 80% precision, because they share walls. The satellite heights of 2023 decide instead: an outline where they see nothing standing is dropped.
- **Google's satellite heights cover the city** with the list `85_EPSG_32614_2023_06_30.json`, zone 14. They read a little low. Against INEGI's surface model of 2018, the middle of 10,000 houses of 5 to 9 m is 1.4 m lower, and of 1,500 buildings of 9 to 15 m it is 3.3 m lower.
- **False hills stay in a high city.** `townGround` takes them out only below 80 m above the sea, unless `ceiling` says otherwise. León lies at 1,800 m, and the Teatro del Bicentenario stood on a hill of 19 m until `ceiling: 1950`. INEGI's open terrain model shows flat ground all around it.
- **The center keeps its houses apart.** The outlines are marked as `own`, so the builder draws the ones nearest the center one by one. Joined, the narrow colonial blocks became single slabs as large as a street block.
- **Roofs are flat, and many are brick red** from waterproofing paint, so `style.json` has no `tiles`. With them, half of the low houses got pitched clay roofs, which are rare in León.
- **It is green only after the rains.** The satellite picture is from October 20, 2026. By spring the same ground is dry and brown.
- **Put the stadium in again after every build.** `npm run new` draws a plain bowl over the model of the Estadio León, and `npm run landmark` with the same model takes the bowl away.
- **The landmarks were models already.** They come from the author's own map, León 3D. `npm run landmark` made them lighter. Lettering on the walls was taken out first, because names don't belong on buildings here.
- **Recent landmarks stay simple.** Mexico's exception for works in public places names pictures, not 3D models. The theater, the stadium and the lion on the arch are plain shapes for that reason. See `SOURCES.md`.
- **No published height was found for the Templo Expiatorio, the Arco de la Calzada or the stadium.** The last two were measured in INEGI's open surface model with 1.5 m squares. It flattens thin towers, so the temple's are estimated from photos.

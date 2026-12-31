# What we learned building Lyon

- **Both hills come straight from the laser scan.** The map's low point is the river, 162 m above the sea. Fourvière rises to 295 m and the Croix-Rousse to 254 m. A height every 16 m keeps the quays level with the ends of the bridges, and `calm` keeps both rivers flat.
- **The city's list of trees has holes in it.** `codegenre` 2 is a standing tree, 1 a stump and 0 an empty spot. The list only has the trees that the city looks after, so parks, gardens and the wooded slopes come from the laser scan. A plane tree's crown is so wide that the scan's top can be 12 m from the trunk on the list.
- **Barges are buildings on the map.** 98 of them lie along the two rivers. Without colors of their own they got plaster walls and a clay roof, so `houseRoofs` in `builder/cities/fr-lyon.mjs` paints them.
- **Ruins can stand on top of themselves.** The seats of the Odeon and the walls of the temple on Fourvière are part of the scan's bare ground, and the map calls them buildings too. As blocks they stood well above the slope, so `houseRoofs` leaves them out.
- **Heights agree with the scan.** We compared these with the laser scan's surface, over the ground beside them:

  | Building | On the map | Scan | Published |
  | --- | --- | --- | --- |
  | Tour Part-Dieu, edge of the roof | 138 m | 138 m | |
  | Tour Part-Dieu, top | 165 m | 161 m | [165 m](https://www.skyscrapercenter.com/building/tour-part-dieu/3023) |
  | Tour Incity | 170 m | 170 m | |
  | Tour panoramique, La Duchère | 91 m | 87 m | |
  | Opéra | 42 m | 45 m | |

  Tour To-Lyon is newer than the scan, which shows 81 m of its 170 m, so its height is OpenStreetMap's.
- **A flat block hides a church.** BD TOPO gives a church one height, often that of its low aisles: 6 m for Saint-Martin d'Ainay, whose tower is 31 m tall. `site/scripts/art/lyon-churches.mjs` finds the aisles, the nave's roof, a transept and the towers of 17 churches in the laser scan and writes plain shapes. It didn't work for Saint-Bonaventure, Saint-Pothin and the Immaculée Conception, whose roofs are too uneven, so those are still blocks.
- **The scan leaves out what is thin or stands alone.** The Tour métallique, the statue on Place Bellecour and the towers of the two old cable footbridges are missing from it. The tower is drawn from the building at its foot, one photo and its [published height of 85.9 m](https://www.pss-archi.eu/immeubles/FR-69123-568.html).
- **Several buildings at Notre-Dame de Fourvière are one landmark.** The old chapel with the gilded statue and the four towers have map ids of their own, so the basilica's model replaces them all.
- **The Hôtel de Ville is `w10063012`,** a building without a name on the map. The one that is named belongs to another town, southwest of the center.
- **After `npm run new`, run `node site/scripts/art/lyon.mjs FOLDER` and `npm run bridges -- places/fr/lyon` again.** The build takes the models off the map.
- **Recent work stays plain:** the Opéra's glass vault, the Musée des Confluences, the towers of Part-Dieu and the great dome of the Grand Hôtel-Dieu, which has only its measured outline because we couldn't tell how old today's dome is. `BUILDING.md` says what we found about architects' rights in France.
- **Still rough:** about 20 short pieces of bridge are steeper than one in four. Most are ramps of the Perrache interchange, where several roads lie on top of each other. None of the large bridges over the rivers is among them. The towers of the Passerelle du Collège and the Passerelle Masaryk are two legs and a top, not stone arches, and their height is estimated from photos.

What each landmark was drawn from is in [SOURCES.md](SOURCES.md).

# Venice

To rebuild, download the [north-east extract](https://download.geofabrik.de/europe/italy/nord-est.html) of the map and run

    npm run new -- "Venice, Veneto, Italy" --name Venice --at "45.4385, 12.3375" --reach 3000 --extract nord-est.osm.pbf
    node site/scripts/art/venice.mjs FOLDER
    npm run roads -- places/it/venice --extract nord-est.osm.pbf

`npm run new` takes the models off the map, and the second line puts them back. The roads come last, because the Rialto Bridge brings its own path. After an update of the map's bridges, first run `node site/scripts/art/venice-bridges.mjs nord-est.osm.pbf`.

## Water and bridges

- **The ground is flat on purpose.** Satellite heights are 30 m wide, and most canals are 5 m wide, so they would lie under slopes. The squares really are only about 1 m above the water. Water and streets share one level here.
- **People walk over the bridges, so each one has its own line.** The map says which pieces are stairs, and the region's survey says how high the deck is. A bridge without a surveyed deck gets the usual 1.6 m.
- **Two short stairs are steeper than real ones.** The map leaves only about 2 m for them: w436921457 climbs 1 m for each meter, and w446658085 climbs 0.76 m. The others stay under 0.65.
- **The survey's long road bridge starts outside the map.** Its height was missed at first, and the bridge to the mainland stood 34 m high, as if for ships. It is 2 m above the street.
- **Cars stay around Piazzale Roma, Tronchetto, the port beside them and the Lido.** The other islands have no street for them.
- **Three bridges over the Grand Canal stay plain.** The Scalzi and Accademia bridges are by Eugenio Miozzi, who died in 1979, and the Constitution Bridge is by Santiago Calatrava. Italy protects a work for 70 years after that, and has no exception for public places. So they are only paths at the surveyed height. This is our careful reading, not legal advice.

## Heights

- **The survey was flown in 2010.** We compared it with an older survey of 1994 and with published heights.
- **Santo Stefano's tower keeps the survey's 57 m.** Pages say 61 or 66 m, but both surveys agree with each other to about 1 m.
- **The Frari's tower keeps the survey's 62 m.** Pages say 70 m. An engineering paper gives its top terrace at 56.6 m, which is a level that the survey has too, so 70 m doesn't fit.
- **The angel explains the last 5 m of St Mark's Campanile.** The survey stops at 93.5 m, and the [basilica's page](https://www.basilicasanmarco.it/en/campanile) says 98.6 m. In the photo from the tower of San Giorgio, the stone spire ends where the survey does. The bronze base and the angel above it are about 5 m high. No page gives the angel's own height.
- **Heights that people typed on the map win over the survey, also where they differ.** These are far apart, as map and survey in meters: w138800825 (20, 7.7), w138800503 (16, 4.9), w138802857 (16, 4.9), w138800896 (16, 5.2), r2086521 (20, 11.4), w138843156 (5, 13.2), w138802539 (16, 8.2), w333247284 (11.9, 19.4), w138842098 (12.2, 19.5), w138841923 (15.4, 8.2), w138842118 (12.3, 19.1), w138841140 (7.5, 14.1), w447052562 (16, 9.5), w447536395 (11, 17.5), r2375821 (13.1, 6.7) and w818555831 (8, 14.1). The map has no source for them. Somebody who can go there should look.
- **About 790 buildings aren't in the survey.** Most are boat stops, roofs, huts and pavilions. They have the map's own height or an estimate, and anything built after 2010 is among them. The map gives no year for any of these.

## Landmarks

- **The Campanile may be drawn.** It fell in 1902 and was rebuilt in its old form until 1912. The architects of that work, Luca Beltrami and Gaetano Moretti, died in [1933](https://it.wikipedia.org/wiki/Luca_Beltrami) and [1938](https://it.wikipedia.org/wiki/Gaetano_Moretti). The reliefs below its spire are left out.
- **The Rialto's arch looks lower than published.** Its 7.5 m count from the water, which this map draws level with the street.
- **The pavilions of the Biennale are only plain shapes.** Many of their architects died less than 70 years ago.

## Look

- **There is no ground photo.** The region's own air photos may only be looked at in its viewer, so nothing here was taken or traced from them. Satellite photos with an open license are too coarse for alleys of 2 m.
- **Row houses have several faded plaster colors.** They are typical of the city, not recorded for each house.
- **Four homes stay unnamed.** The map names them after people, so `private` keeps those names away.

## Photos

Shapes and colors were compared with these photos. None is part of the map.

- Campanile and roofs: [from the Campanile to San Giorgio](https://commons.wikimedia.org/wiki/File:Venezia,_san_giorgio_maggiore,_vista_dal_campanile_10_san_marco.jpg) (CC BY 3.0), [from San Giorgio](https://commons.wikimedia.org/wiki/File:Venezia_-_2021-11-10_16-45-23_-_From_San_Giorgio_Maggiore_-_4863.jpg) (CC BY 4.0), [from the air](https://commons.wikimedia.org/wiki/File:Markusplatz_Aug_2020_13.jpg) (CC BY-SA 4.0)
- Salute: [from the sky](https://commons.wikimedia.org/wiki/File:Santa_Maria_della_Salute_seen_from_the_sky.jpg) (CC0), [from the canal](https://commons.wikimedia.org/wiki/File:Santa_Maria_della_Salute_in_Venice_001.jpg) (CC BY-SA 3.0), [from the side](https://commons.wikimedia.org/wiki/File:Exterior_of_Santa_Maria_della_Salute_(Venice)_14.jpg) (CC0)
- Rialto Bridge: [from above](https://commons.wikimedia.org/wiki/File:Ponte_di_Rialto_Aug_2020_1.jpg) (CC BY-SA 4.0), [from the bank](https://commons.wikimedia.org/wiki/File:2010-08-09_Venice_Rialto.jpg) (CC BY-SA 3.0), [the view from it](https://commons.wikimedia.org/wiki/File:Ponte_di_Rialto,_Grand_Canal_-_panoramio.jpg) (CC BY 3.0)

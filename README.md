# Wessex Neolithic Dates

An open catalogue and interactive browser of 1,554 published scientific dates (1,512 radiocarbon and 42 luminescence), 154 sites (147 mapped with published Ordnance Survey grid references), 777 published chronological claims, 4,230 date-claim assessments, and 556 bibliographic sources (321 read in full text).

Compiled using AI-assisted workflows under the direction of Tim Daw (https://www.sarsen.org). Not peer reviewed.

Live viewer: https://timdaw37.github.io/wessex-neolithic-dates/

Version 4 of the assessments. A second AI-assisted reading, made without sight of the first verdicts, covered 607 of the 4,230 date-claim assessments. It was not done by a human specialist. In the later of its two rounds, weighted to the whole set, the two readings agreed on about 79% of verdicts, so some verdicts among the 3,623 assessments that were not in the check would probably be judged differently by a second reader. The line between Sound and Usable with a caveat is the least certain. Not every assessment has been independently verified.

Each assessment also says whether the claim relies on a statistical model (yes, no or not known). This is recorded separately and does not change the verdict.

## Opening locally

Double-click index.html in any modern browser, or serve the folder over HTTP. All data files (data/*.csv, data/*.json) are plain text and ready for independent analysis.

## Maps

The viewer opens on Map, a place-name map drawn with [OpenFreeMap](https://openfreemap.org) (© [OpenMapTiles](https://www.openmaptiles.org/), data from [OpenStreetMap](https://www.openstreetmap.org/copyright)). Relief, Hillshade and Geology use GB Relief (https://timdaw37.github.io/gb-relief/, Tim Daw 2026, CC BY 4.0) from Environment Agency, Welsh Government and Scottish Government LiDAR (OGL v3.0), GEM-15 (Google, CC BY 4.0), EMODnet Digital Bathymetry DTM 2024 (CC BY 4.0, not for navigation), OS Open Zoomstack (Crown copyright 2026), and BGS Geology 625k (UKRI, OGL v3.0). A schematic map is built in and works without a network connection.
If the place-name map cannot be drawn, the viewer falls back to Relief, and then to Schematic.

## Licence

- **Viewer code** (`index.html`, `assets/css/` and `assets/js/`): [MIT Licence](LICENSE).
- **Data and documentation** (`data/`, `README.md`, `METHOD.md` and `CITATION.cff`): [Creative Commons Attribution 4.0 International](LICENSE-DATA). Please credit Tim Daw (https://www.sarsen.org). This licence covers this compilation and its original text; it doesn't claim rights over the cited publications.
- Leaflet, MapLibre GL JS, the MapLibre GL Leaflet bridge, the fonts and the map tiles keep their own licences: see [Leaflet licence](assets/vendor/leaflet/LICENSE), [MapLibre GL JS licence](assets/vendor/maplibre/LICENSE.txt), [MapLibre GL Leaflet licence](assets/vendor/maplibre-gl-leaflet/LICENSE), [font licence](assets/fonts/OFL-1.1-LICENSE.txt) and the map credits above.

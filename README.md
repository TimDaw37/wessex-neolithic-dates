# Wessex Neolithic Dates

An open catalogue and interactive browser of 1,554 published scientific dates (1,512 radiocarbon and 42 luminescence). The dates come from 127 sites; the catalogue lists 154 sites in all, and the other 27 have a published claim but no date in the catalogue. 147 sites have a published Ordnance Survey grid reference, but the map draws only the 124 of those that have dates. There are 777 published chronological claims, of which 64 have no date assessed against them, 4,230 date-claim assessments, and 556 bibliographic source records (321 read in full text). 215 of those source records are linked to a date, claim or assessment, and some works are listed more than once under different codes.

Compiled using AI-assisted workflows under the direction of Tim Daw (https://www.sarsen.org). Not peer reviewed.

Live viewer: https://timdaw37.github.io/wessex-neolithic-dates/

Version 4.1 of the assessments. A second AI-assisted reading, made without sight of the first verdicts, covered 607 of the 4,230 date-claim assessments. It was not done by a human specialist. In the later of its two rounds, weighted to the whole set, the two readings agreed on about 79% of verdicts, so some verdicts among the 3,623 assessments that were not in the check would probably be judged differently by a second reader. The line between Sound and Usable with a caveat is the least certain. Not every assessment has been independently verified.

Each assessment also says whether the claim relies on a statistical model (yes, no or not known). This is recorded separately and does not change the verdict.

## Opening locally

Double-click index.html in any modern browser, or serve the folder over HTTP. All data files (data/*.csv, data/*.json) are plain text and ready for independent analysis.

## Maps

The viewer opens on Map, a place-name map drawn with [OpenFreeMap](https://openfreemap.org) (© [OpenMapTiles](https://www.openmaptiles.org/), data from [OpenStreetMap](https://www.openstreetmap.org/copyright)). Relief, Hillshade and Geology use GB Relief (https://timdaw37.github.io/gb-relief/, Tim Daw 2026, CC BY 4.0) from Environment Agency, Welsh Government and Scottish Government LiDAR (OGL v3.0), GEM-15 (Google, CC BY 4.0), EMODnet Digital Bathymetry DTM 2024 (CC BY 4.0, not for navigation), OS Open Zoomstack (Crown copyright 2026), and BGS Geology 625k (UKRI, OGL v3.0). A schematic map is built in and works without a network connection.
If the place-name map cannot be drawn, the viewer falls back to Relief, and then to Schematic.

## Licence

- **Viewer code** (`index.html`, `assets/css/` and `assets/js/`): [MIT Licence](LICENSE).
- **Data and documentation** (`data/`, `README.md`, `METHOD.md` and `CITATION.cff`): [Creative Commons Attribution 4.0 International](LICENSE-DATA). Please credit Tim Daw (https://www.sarsen.org). This licence covers this compilation and its original text; it doesn't claim rights over the cited publications.
- **Exception for the CBA Radiocarbon Index** (see also [scope of the data licence](LICENSE-DATA-SCOPE.md)):

  Entries taken from the CBA Radiocarbon Index are under its own terms, not CC BY 4.0. The Archaeology Data Service (ADS) record for the [CBA Radiocarbon Index](https://doi.org/10.5284/1017767) states that its data copyright belongs to the Council for British Archaeology and English Heritage, unless otherwise stated, and that the work is licensed under the [ADS Terms of Use and Access](https://archaeologydataservice.ac.uk/about/policies/use-access-to-data/ads-terms-of-use-and-access/). Those ADS terms are for research, learning and teaching; they require acknowledgement, require contributions made by adapting the material to be distributed in the public domain, and do not allow the material to be sold to a third party.

  In data/dates.csv, 36 dates have the CBA Radiocarbon Index as their first source: filter first_source_id for CBA2012. The same source code is the source_id of 7 claims in data/claims.csv and 50 assessments in data/pairings.csv.

  Other records also take or quote details from the index, or mention it only for comparison. For example, NPL-239 and NPL-240 take their radiocarbon ages from it but name another first source. To find all records that mention the index, search the downloaded files for "CBA": this finds 223 dates (the 36 above and 187 others), 35 sites, 7 claims and 64 assessments.

- Leaflet, MapLibre GL JS, the MapLibre GL Leaflet bridge, the fonts and the map tiles keep their own licences: see [Leaflet licence](assets/vendor/leaflet/LICENSE), [MapLibre GL JS licence](assets/vendor/maplibre/LICENSE.txt), [MapLibre GL Leaflet licence](assets/vendor/maplibre-gl-leaflet/LICENSE), [font licence](assets/fonts/OFL-1.1-LICENSE.txt) and the map credits above.

## Exception for 15 Bulford assessments

Normally, a date known only second-hand cannot support an assessment rated Sound. Fifteen assessments of Bulford dates are kept as Sound as a deliberate exception by the compiler: BU-A004, BU-A005, BU-A007, BU-A008, BU-A009, BU-A010, BU-A011, BU-A012, BU-A014, BU-A016, BU-A017, BU-A018, BU-A019, BU-A020 and BU-A021. The measurements were read in the full text of Greaney's 2022 thesis, which lists them from the unpublished Wessex Archaeology 2019 report, which has not been obtained. Each of these assessments, and each date record, carries a note saying so.

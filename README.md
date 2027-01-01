# Wessex Neolithic Dates

An open catalogue and interactive browser of 1,712 published scientific dates (1,660 radiocarbon and 52 luminescence). The dates come from 136 sites; the catalogue lists 166 site entries in all (160 in Wessex and 6 Preseli bluestone sources outside Wessex), and the other 30 have no date in the catalogue (27 have a published claim and 3 have no claim of their own). 165 entries have a published Ordnance Survey grid reference and 1 does not. The map initially draws the 136 entries that have dates; the other 29 located entries can be shown with "Show sites without dates". There are 797 published chronological claims, of which 64 have no date assessed against them, 4,404 date-claim assessments, and 566 bibliographic source records (329 read in full text). 220 of those source records are linked to a date, claim or assessment, and some works are listed more than once under different codes.

Compiled using AI-assisted workflows under the direction of Tim Daw (https://www.sarsen.org). Not peer reviewed.

Live viewer: https://chronology.sarsen.org/

Version 4.3 of the catalogue. Changes since version 4.2: Added six sites in the Preseli Hills, Pembrokeshire, with 158 dates, 20 claims and 174 assessments, and added Stanton Drew in Somerset as a site without dates. The Preseli sites are included because they are the sources of Stonehenge’s bluestones, and they are kept separate from the Wessex county totals.

Changes in version 4.2 since version 4.1: Nine assessments of interpretations in Marshall et al. 2012, Table 5, were changed from Usable with a caveat to Sound: STO-C129, STO-C130, STO-C131, STO-C132, STO-C133, STO-C134, STO-C135, STO-C138 and STO-C139. Each concerns a sample that the report identifies as later or older material in the feature. These assessments are Sound only for that finding, not as evidence for the date of the monument. None of the nine was in the independent check. The explanations for 14 other assessments were also corrected. A second AI-assisted reading, made without sight of the first verdicts, covered 607 of the 4,404 date-claim assessments. It was not done by a human specialist. In the later of its two rounds, weighted to the whole set, the two readings agreed on about 79% of verdicts, so some verdicts among the 3,797 assessments that were not in the check would probably be judged differently by a second reader. The line between Sound and Usable with a caveat is the least certain. Not every assessment has been independently verified.

Each assessment also says whether the claim relies on a statistical model (yes, no or not known). This is recorded separately and does not change the verdict.

## Opening locally

Double-click index.html in any modern browser, or serve the folder over HTTP. All data files (data/*.csv, data/*.json) are plain text and ready for independent analysis.

## Documentation

- [Method and limits](METHOD.md): scope, calibration, certainty labels, the independent check and site summaries.
- [Assessment rules and decisions](docs/RULES.md): the rules D1–D9 used to assess whether a date supports a published claim, and the 21 decisions made by the compiler.
- [Data dictionary](docs/DATA_DICTIONARY.md): every column in the five CSV tables.

## Locations

The published grid reference, its source and its precision are recorded for each located site in data/sites.csv (os_grid_ref, coord_source, coord_url and coord_precision). A ten-figure reference normally identifies a 1 m square, an eight-figure reference a 10 m square, a six-figure reference a 100 m square and a four-figure reference a 1,000 m square. The plotted point is the centre of the square. Where a reference describes an excavation area, or where sources disagree, the precision and notes say so.

The field related_site_ids links entries created by splitting Wilsford Down / Fargo Wood and the Barton Stacey pipeline. The combined Wilsford Down / Fargo Wood entry is retained for the claim that covers both places and has no single grid reference.

## Sources and code

242 of the 566 source records have no web link and 324 do. Many sources are books, older journal articles, unpublished reports or theses for which no DOI or stable online address was recorded. A record without a link still gives the bibliographic reference, and the absence of a link does not mean the source was not read.

Project repository: [https://github.com/TimDaw37/wessex-neolithic-dates](https://github.com/TimDaw37/wessex-neolithic-dates).

## Maps

The viewer opens on Map, a place-name map drawn with [OpenFreeMap](https://openfreemap.org) (© [OpenMapTiles](https://www.openmaptiles.org/), data from [OpenStreetMap](https://www.openstreetmap.org/copyright)). Relief, Hillshade and Geology use GB Relief (https://timdaw37.github.io/gb-relief/, Tim Daw 2026, CC BY 4.0) from Environment Agency, Welsh Government and Scottish Government LiDAR (OGL v3.0), GEM-15 (Google, CC BY 4.0), EMODnet Digital Bathymetry DTM 2024 (CC BY 4.0, not for navigation), OS Open Zoomstack (Crown copyright 2026), and BGS Geology 625k (UKRI, OGL v3.0). A schematic map is built in and works without a network connection.
If the place-name map cannot be drawn, the viewer falls back to Relief, and then to Schematic.

## Licence

- **Viewer code** (`index.html`, `assets/css/` and `assets/js/`): [MIT Licence](licences.html#mit).
- **Data and documentation** (`data/`, `docs/`, `README.md`, `METHOD.md` and `CITATION.cff`): [Creative Commons Attribution 4.0 International](licences.html#cc-by). Please credit Tim Daw (https://www.sarsen.org). This licence covers this compilation and its original text; it doesn't claim rights over the cited publications.
- **Exception for the CBA Radiocarbon Index** (see also [scope of the data licence](LICENSE-DATA-SCOPE.md)):

  Entries taken from the CBA Radiocarbon Index are under its own terms, not CC BY 4.0. The Archaeology Data Service (ADS) record for the [CBA Radiocarbon Index](https://doi.org/10.5284/1017767) states that its data copyright belongs to the Council for British Archaeology and English Heritage, unless otherwise stated, and that the work is licensed under the [ADS Terms of Use and Access](https://archaeologydataservice.ac.uk/about/policies/use-access-to-data/ads-terms-of-use-and-access/). Those ADS terms are for research, learning and teaching; they require acknowledgement, require contributions made by adapting the material to be distributed in the public domain, and do not allow the material to be sold to a third party.

  In data/dates.csv, 36 dates have the CBA Radiocarbon Index as their first source: filter first_source_id for CBA2012. The same source code is the source_id of 7 claims in data/claims.csv and 50 assessments in data/pairings.csv.

  Other records also take or quote details from the index, or mention it only for comparison. For example, NPL-239 and NPL-240 take their radiocarbon ages from it but name another first source. To find all records that mention the index, search the downloaded files for "CBA": this finds 223 dates (the 36 above and 187 others), 35 sites, 7 claims and 64 assessments.

- Leaflet, MapLibre GL JS, the MapLibre GL Leaflet bridge, the fonts and the map tiles keep their own licences: see [Leaflet licence](assets/vendor/leaflet/LICENSE), [MapLibre GL JS licence](assets/vendor/maplibre/LICENSE.txt), [MapLibre GL Leaflet licence](assets/vendor/maplibre-gl-leaflet/LICENSE), [font licence](assets/fonts/OFL-1.1-LICENSE.txt) and the map credits above.

## Exception for 15 Bulford assessments

Normally, a date known only second-hand cannot support an assessment rated Sound. Fifteen assessments of Bulford dates are kept as Sound as a deliberate exception by the compiler: BU-A004, BU-A005, BU-A007, BU-A008, BU-A009, BU-A010, BU-A011, BU-A012, BU-A014, BU-A016, BU-A017, BU-A018, BU-A019, BU-A020 and BU-A021. The measurements were read in the full text of Greaney's 2022 thesis, which lists them from the unpublished Wessex Archaeology 2019 report, which has not been obtained. Each of these assessments, and each date record, carries a note saying so.

- **Preseli bluestone sources (outside Wessex):** Six sites in north Pembrokeshire (Craig Rhos-y-felin, Carn Goedog, Waun Mawn, Carn Menyn, Castell Mawr and Bayvil Farm) are included in v4.3 because they are the geological sources and related sites of Stonehenge's bluestones; they are labelled separately and kept out of Wessex county totals. Stanton Drew (Somerset) is also added as an undated Wessex site.

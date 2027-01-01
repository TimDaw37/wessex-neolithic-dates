# Data Dictionary

This dictionary describes every column in the five CSV tables of Wessex Neolithic Dates, version 4.3. The same tables are also provided as JSON files (`data/*.json`) with the same field names. All CSV files are UTF-8, comma-separated, with a header row. Where a value is not available, the tables usually say "Not reported"; an empty cell means that the field does not apply or was not recorded.

The tables are linked by identifiers:

- `site_id` links dates, claims and assessments to [data/sites.csv](../data/sites.csv).
- `lab_code` identifies a date in [data/dates.csv](../data/dates.csv) and links assessments to dates.
- `claim_id` identifies a claim in [data/claims.csv](../data/claims.csv) and links assessments to claims.
- `source_id` identifies a source in [data/sources.csv](../data/sources.csv).

## data/sites.csv

One row per site entry (166 rows).

| Column | Description |
|---|---|
| site_id | Unique identifier of the site entry. |
| site_name | Name of the site. |
| county | County of the site, with notes where older sources use a different county name. |
| site_type | Type of site or monument, as described in the sources. |
| other_names | Other names and spellings used for the site. |
| nhle_number | National Heritage List for England entry number, where recorded. |
| her_number | Historic Environment Record number, where recorded. |
| os_grid_ref | Published Ordnance Survey grid reference. "not reported" for the combined Wilsford Down / Fargo Wood entry. |
| lat | Latitude of the centre of the grid square, in decimal degrees. |
| lon | Longitude of the centre of the grid square, in decimal degrees. |
| easting | Ordnance Survey easting of the plotted point, in metres. |
| northing | Ordnance Survey northing of the plotted point, in metres. |
| coord_source | Source of the grid reference. |
| coord_url | Web address of the source of the grid reference, where available. |
| notes | Notes on the site entry, including the source of the grid reference and any disagreement between sources. |
| date_count | Number of dates recorded for the site. |
| claim_count | Number of claims recorded for the site. |
| pairing_count | Number of date–claim assessments recorded for the site. |
| min_year | Earliest start of the calibrated ranges of the site's dates, as a year (negative for BC). |
| max_year | Latest end of the calibrated ranges of the site's dates, as a year (negative for BC). |
| coord_precision | Precision of the grid reference, usually the size of the grid square (for example 1 m, 10 m, 100 m), with notes where sources disagree. |
| related_site_ids | Identifiers of related site entries, such as entries created by splitting a combined entry, or the Preseli bluestone sources linked to Stonehenge. |
| region | "Wessex" or "Preseli bluestone sources (outside Wessex)". |

## data/dates.csv

One row per date (1,712 rows).

| Column | Description |
|---|---|
| lab_code | Laboratory code of the measurement, used as its identifier. |
| site_id | Identifier of the site entry. |
| site_name | Name of the site. |
| county | County of the site. |
| dating_method | "Radiocarbon" or "Luminescence (OSL)". |
| uncal_age_bp | Uncalibrated radiocarbon age in years BP. "not reported" for luminescence dates; "Failed", ">47000" or "Modern" where the laboratory result was not a finite age. |
| uncal_error | One-standard-deviation error of the radiocarbon age, in years. |
| cal_95_range | Calibrated range at 95% probability on IntCal20, with the probability of each part. |
| cal_68_range | Calibrated range at 68% probability on IntCal20, with the probability of each part. |
| cal_median | Median of the calibrated distribution on IntCal20. |
| median_year | Midpoint used for charts and summaries, as a year (negative for BC). For radiocarbon dates this is the calibrated median; for luminescence dates it is the published age. |
| start_year | Older end of the calibrated 95% range, or of the published luminescence range, as a year. |
| end_year | Younger end of the calibrated 95% range, or of the published luminescence range, as a year. |
| period | Period of the date's midpoint: Pre-Neolithic (before 4000 BC); Early Neolithic (4000–3400 BC); Middle Neolithic (3400–2900 BC); Late Neolithic (2900–2450 BC); Chalcolithic / Beaker (2450–2200 BC); Bronze Age (2200–800 BC); Iron Age or later (after 800 BC); or Undated / open-ended. |
| material | Material of the sample, as described in the source. |
| material_group | Material group: Antler; Animal bone; Human bone; Bone (species not reported); Charcoal; Plant / charred seed; Wood & plant; Shell; Soil, peat & sediment (radiocarbon); Sediment (OSL); Other; or Not reported. |
| species | Species of the sample, where reported. |
| sample_fraction | Fraction of the sample dated, where reported. |
| pretreatment | Laboratory pretreatment, where reported. |
| delta13c | δ13C value, where reported. |
| delta15n | δ15N value, where reported. |
| cn_ratio | C:N ratio, where reported. |
| context_description | Description of the context of the sample. |
| context_id | Context identifier used by the source. |
| sample_relation | Label for out-of-place or withdrawn samples: "Later material that got into an older feature (doesn't date the feature)"; "Older material found in a later feature"; "Genuine later activity"; or "Withdrawn measurement". Added from the source or an existing assessment, never inferred from the date alone. |
| sample_relation_source | Source of the sample_relation label. |
| published_cal_range | Calibrated range as published by the source. |
| published_curve | Calibration curve and program named by the publication, where reported. |
| first_source_id | Identifier of the first source of the date. |
| first_source_citation | Short citation of the first source. |
| first_source_page | Page, table or section in the first source. |
| measurement_certainty | How securely the printed age and error were read: "Read in full-text source"; "Known second-hand or compilation only"; "Misprint resolved"; "Published values conflict"; or "Incomplete or open-ended". |
| discrepancy_note | Explanation of a conflict between published values or a resolved misprint, stating the value used and its source. |
| minor_print_differences | Notes on minor differences in print, or on agreement between sources. |
| calibration_note | Notes on calibration, such as cremated bone or shell offsets, dates outside the 4000–2200 cal BC window kept as part of a site sequence, outward rounding, or why a date was not calibrated. |
| notes | Other notes on the date. |
| pairing_count | Number of assessments of this date. |
| verdicts | The distinct verdicts of the assessments of this date, separated by semicolons. |
| check_statuses | The distinct independent-check statuses of the assessments of this date. |
| model_labels | The distinct statistical-model labels of the claims assessed against this date. |
| independent_checks | Same content as check_statuses. |
| region | "Wessex" or "Preseli bluestone sources (outside Wessex)". |

## data/claims.csv

One row per published chronological claim (797 rows).

| Column | Description |
|---|---|
| claim_id | Unique identifier of the claim. |
| site_id | Identifier of the site entry under which the claim is recorded. |
| site_name | Name of the site. |
| claim_type | Type of claim, recorded for the 20 claims at the Preseli sites (for example construction, quarrying, later activity). Empty for other claims. |
| claim_text | The claim, as recorded from the source. |
| claimed_range | Date or range stated by the claim, where given. |
| source_id | Identifier of the source of the claim. |
| source_citation | Short citation of the source. |
| source_page | Page, table or section in the source. |

## data/pairings.csv

One row per date–claim assessment (4,404 rows).

| Column | Description |
|---|---|
| pairing_id | Unique identifier of the assessment. |
| lab_code | Laboratory code of the date assessed. |
| claim_id | Identifier of the claim assessed. |
| site_id | Identifier of the site entry under which the assessment is recorded. |
| final_verdict | Verdict: "Sound"; "Usable with a caveat"; "Not reliable for this claim"; or "Cannot tell". See [RULES.md](RULES.md). |
| check_status | Independent-check status: "Checked and agreed"; "Checkers differed, changed"; "Checkers differed, kept"; or "Not in the check". |
| claim_relies_on_model | Whether the claim relies on a statistical model: "Yes", "No" or "Not known". This label does not change the verdict. |
| independent_check | Same content as check_status. |
| reasoning | Written reason for the verdict. |
| detailed_notes | Further notes. Used for the 15 Bulford assessments kept as Sound as an exception. |
| source_id | Identifier of the source used for the assessment. |
| source_citation | Short citation of that source. |

## data/sources.csv

One row per source record (566 rows). Some works are listed more than once under different codes.

| Column | Description |
|---|---|
| source_id | Unique identifier of the source record. |
| short_citation | Short citation, as used in the other tables. |
| authors | Authors. |
| year | Year of publication. |
| title | Title. |
| venue | Journal, publisher or series. |
| full_reference | Full bibliographic reference. |
| doi_or_url | DOI or web address, where recorded. |
| access_level | How the source was accessed, in more detail (for example full_text, second_hand, unavailable_paywalled, not_obtained, abstract_only). |
| access_label | Access group: "Read in full"; "Second-hand / compilation"; "Abstract / preview only"; or "Abstract / metadata only". |

## Other data files

- `data/meta.json` gives the build date, version, counts and label totals for version 4.3.
- `data/*.js` and `data/meta.js` are copies of the JSON files used by the viewer.

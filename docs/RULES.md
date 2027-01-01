# Assessment Rules and Decisions

This note sets out the rules used to assess whether each date in Wessex Neolithic Dates supports each published chronological claim it is paired with, and the 21 decisions made by the compiler on individual assessments. The rules (D1–D9) and the decision on claims that rely on a statistical model were approved by Tim Daw on 29 December 2026. Each rule is given first in Tim Daw's approved wording, followed by the rule as applied. The wording is reproduced as approved; nothing in it has been changed.

Each assessment in [data/pairings.csv](../data/pairings.csv) gives one of four verdicts: **Sound**, **Usable with a caveat**, **Not reliable for this claim**, or **Cannot tell**. See [METHOD.md](../METHOD.md) for the other method notes and [DATA_DICTIONARY.md](DATA_DICTIONARY.md) for the columns.

## Claims relying on a statistical model

**Decision (29 December 2026):** "On its own merits, with a separate model label."

- Every assessment carries a separate label, `claim_relies_on_model`, with the values Yes, No or Not known. The label never affects the verdict.
- The mere fact that a claim uses a Bayesian or other statistical model is not a reason for a caveat.
- A real weakness in the date or its link to the event still requires Usable with a caveat (or Not reliable for this claim, or Cannot tell): imprecision relative to how narrow the claim is, a sample not securely tied to the event, possible residual or curated material, a dietary or reservoir offset unchecked where plausible (uncremated human bone especially), a pyre-fuel offset on calcined or cremated bone, bulk or old-wood samples, disagreeing replicates or poor model agreement, or not read in full text.
- **Direct bearing is required for Sound.** Sound requires the date to bear directly on the event claimed. A date that only informs an event indirectly through other dates, such as an end-of-use boundary, a duration or span, an interval between phases, or relative ordering (for example "last construction" or "earlier than"), is not Sound merely because it is a good measurement; it is Usable with a caveat naming that indirectness.
- **No fixed error cut-off.** There is no fixed ± threshold. Imprecision is judged against how narrow the claim is.
- **Specific caveats.** Every Usable with a caveat verdict must name its specific problem.

## Full-text requirement for Sound

- Only full text can support a Sound verdict.
- A pairing read only from a second-hand citation, Google Books snippet, abstract, compilation or database record cannot be rated Sound, regardless of how strong the underlying sample appears. It is rated Usable with a caveat (if attribution and context are clear) or Cannot tell (if the link to the claim is unknown).
- Normally, a date known only second-hand cannot support an assessment rated Sound. The exception for 15 Bulford assessments is described in [METHOD.md](../METHOD.md).

## Rules D1–D9

### Rule D1 — Direct, primary samples: Sound vs Usable with a caveat

Approved wording: "Sound, if the sample is the thing being dated or comes from a secure primary context and no specific problem is recorded. Keep Usable with a caveat where there is a named problem (diet offset unchecked, model assumptions, imprecise date)."

Model reliance is now shown in the separate `claim_relies_on_model` label and is no longer a reason for a caveat.

Rule as applied:
- **Use Sound** when the sample is short-lived or directly represents the dated event (for example an articulated skeleton with terrestrial diet verified, a worn antler pick on a primary ditch floor, or a single short-lived plant macrofossil or charred grain in a primary context), bears directly on the event claimed, was read in full text, has adequate precision for how narrow the claim is (not an OxA-X small-sample measurement and not in the British Museum 1980–84 fault window), and no specific physical, contextual, dietary or methodological problem is recorded.
- **Keep Usable with a caveat** (naming the specific problem) whenever any real weakness exists: imprecision relative to how narrow the claim is; indirect bearing (end-of-use boundary, duration or span, interval, relative ordering, or terminus post quem or ante quem only); secondary, upper, slumped or ambiguous fill; curated, weathered, disarticulated or possibly residual material; bulk, multi-fragment or old-wood sample; dietary or reservoir offset unchecked where plausible (especially uncremated human bone without δ15N, C:N or a dietary check); pyre-fuel offset on calcined or cremated bone; disagreeing replicates or poor model agreement; or inferred linkage from a source that omits lab codes.

### Rule D2 — Second-hand or compilation-only records: Cannot tell vs Usable with a caveat

Approved wording: "Usable with a caveat ('second-hand source') when the age, site and attribution agree across sources; keep Cannot tell only when the sample's link to the claim is unknown."

Rule as applied: Use Usable with a caveat ("second-hand source") when the date is known only from a compilation or secondary source, provided the age, site, attribution and context agree across sources and link to the claim. Keep Cannot tell when the sample's context or link to the claimed event is unknown.

### Rule D3 — Unstable or unobtained models

Approved wording: "Judge the date on its own merits, and record the claim as not usable (West Kennet alternative model) or not checked (Wor Barrow) in the claim notes, rather than marking each date Cannot tell."

Rule as applied: Judge each individual date on its own archaeological and laboratory merits rather than marking every date Cannot tell, and record the claim-level model status (for example an unstable alternative model or an unobtained model) in `claims.notes`.

Note (1 January 2027): `claims.notes` is an internal column and is not in the public `data/claims.csv`. The public files still carry the information. For the West Kennet alternative model, `data/claims.csv` claim WKL-C06 says the model is unstable, and the assessment reasons in `data/pairings.csv` say that the model instability belongs in the claim notes. For Wor Barrow, the assessment reasons in `data/pairings.csv` say that the construction model in Allen et al. 2016 was not obtained or not read.

### Rule D4 — Charcoal, bulk samples and carbonised pottery residues

Approved wording: "Usable with a caveat as a terminus post quem when the charcoal is in a relevant context; Not reliable for the construction claim when it is clearly residual, reworked or excluded by the authors."

Rule as applied: Use Usable with a caveat as a terminus post quem (naming the sample type) when oak, unidentified or bulk charcoal, bulk soil or peat, multi-fragment bulk plant material, or carbonised pottery residue comes from a relevant context. Use Not reliable for this claim when the sample is clearly residual, reworked, intrusive, or excluded by the authors for the construction claim.

### Rule D5 — Later, residual, intrusive, disturbed or excluded samples, and disagreeing replicates

Approved wording: "Not reliable for the construction claim when the sample is later, residual, intrusive or excluded by the authors; it may still be usable for a claim about later activity. Where replicates disagree, Usable with a caveat unless the authors reject one."

Rule as applied: Use Not reliable for this claim for a construction claim when the sample is later, residual, intrusive, disturbed, or excluded by the authors (it may still be Usable with a caveat for a claim about duration, end of use, or later activity). Where the source only says a sample may be residual or redeposited and the authors did not exclude it, use Usable with a caveat. Where replicate measurements disagree, use Usable with a caveat unless the authors explicitly reject one measurement.

### Rule D6 — Durrington pit circle OSL samples

Approved wording: "Not reliable for the basal construction estimate; they date later infilling."

Rule as applied: OSL samples from later infills (chemozone 1 or 2, or Iron Age or Roman fills) are Not reliable for this claim for the basal construction estimate (2480 ± 130 BC). Basal chemozone 3/4 OSL samples remain Usable with a caveat (wide OSL error and terminus ante quem).

### Rule D7 — Silbury Hill superseded 2007 Model 1

Approved wording: "Not reliable: model 1 is superseded by the 2013 results."

Rule as applied: Silbury Hill 2007 Model 1 (BAY2007) is superseded by the Marshall et al. 2013 (MAR2013) Model B chronology: pairings supporting Model 1 are Not reliable for this claim.

### Rule D8 — Single unmodelled date vs modelled construction claim, or pre-monument material

Approved wording: "Usable with a caveat when the sample is in a relevant context (it contributes to the model); Not reliable when the material predates the monument or is from a later deposit."

As modified by the decision on statistical models: Do not keep a caveat solely because an individual date is unmodelled against a modelled construction claim. Keep Usable with a caveat only where the single date is genuinely weak evidence for the event (for example disarticulated or possibly residual bone, mixed bone scraps, a post-primary silting context, disagreeing replicates, unchecked human diet, or imprecision relative to a narrow claim), and name that specific weakness. Keep Not reliable for this claim when the material clearly predates the monument or comes from a later deposit.

### Rule D9 — Claims that a measurement is wrong, rejected or contaminated

Approved wording: "Judge whether the date supports the claim being made. If the claim is that the measurement was rejected or is too young, a rejected measurement can support it."

Rule as applied: Judge whether the date supports the claim actually being made. When the published claim is specifically that a measurement was rejected, contaminated, anomalous, intrusive, or too old or young, that measurement supports the claim (Sound if read in full text and directly proving the claim, or Usable with a caveat if qualified).

## Clarifications applied with the rules

These clarifications apply the rules above consistently. They do not introduce new rules or numeric cut-offs.

1. **Database and compilation sources.** Reading a database compilation (CBA2012, XRO2025, P3K2022) in full does not satisfy the primary-source full-text requirement for Sound when the primary publication was not obtained (full-text requirement and Rule D2). Both the date source and the claim source must be read in full text for Sound.
2. **Scope of superseded chronologies (Rule D7).** Not reliable for this claim applies wherever a later publication explicitly replaces and contradicts an earlier chronology or model, including Silbury Hill BAY2007 Models 1 and 2 and WHI1997 3500/3000 BC (SIL-C04, SIL-C07 to SIL-C13), Stonehenge CLE1995 Sarsen Trilithons (STO-C17), Mount Pleasant MTP-WAI1979 and MTP-NHLE (MTP-C21, MTP-C32), and West Kennet Palisades WKP-HEA2016 (WKP-C03). A date's own soundness remains distinct from a replaced claim; preliminary models that closely overlap the final published estimate (for example GHY-C02, FLG-C05, FLG-C06) are judged on sample and model merits rather than marked Not reliable.
3. **Sub-bank buried soils and single-fragment oak sapwood.** Samples from buried soil or old-land-surface loam beneath a bank (for example Marden Henge Layer 9) provide a sub-bank terminus post quem (Usable with a caveat under Rule D1). Single fragments of oak (*Quercus*) sapwood charcoal carry a smaller intrinsic age offset than oak heartwood but remain a terminus post quem when bark edge is absent (Usable with a caveat under Rule D4).
4. **Newer AMS dates paired with earlier claims.** When a later AMS measurement is paired with an earlier publication's summary claim (for example 2024 AMS dates paired with Whittle 1997's six-date span at Greyhound Yard), the pairing is rated Usable with a caveat naming the anachronistic pairing and indirectness, rather than Not reliable, provided the date is archaeologically consistent with the monument.

## The 21 decisions

On 29 December 2026 Tim Daw decided 21 assessments on which the readings differed. The decisions are listed below with the assessment identifier used in version 4.3 of [data/pairings.csv](../data/pairings.csv). All 21 verdicts in version 4.3 are the same as these decisions.

| Decision | Assessment | Site | Lab code | Claim | Claim text | Decision | Reason recorded in the catalogue |
|---|---|---|---|---|---|---|---|
| DEC-0051 | EP-A008 | King Barrow Ridge pits | OxA-1397 | KBR-C02 | Rubbish deposit in pit 440, King Barrow Ridge. | Not reliable for this claim | This does not apply: the claim about the rubbish deposit in pit 440 is a pit-fill dating claim, not a claim that a measurement was rejected. |
| DEC-0109 | STO-A002 | Stonehenge | BM-1164 | STO-C02 | Avenue construction in two periods. | Not reliable for this claim | BM-1164 (0.5 m above ditch bottom, probably recut) does not establish two-period Avenue construction, which rested on unreliable BM-1079 and I-3216. |
| DEC-0110 | STO-A005 | Stonehenge | HAR-2013 | STO-C02 | Avenue construction in two periods. | Not reliable for this claim | HAR-2013 (ambiguous primary/recut junction) does not establish two-period Avenue construction, which rested on unreliable BM-1079 and I-3216. |
| DEC-0111 | STO-A090 | Stonehenge | OxA-4838 | STO-C33 | Start of sarsen construction. | Not reliable for this claim | OxA-4838 antler from Stonehole E (stone no longer in situ) cannot by itself date the start of sarsen construction. |
| DEC-0112 | STO-A245 | Stonehenge | OxA-4878 | STO-C93 | Bluestone Circle construction. | Not reliable for this claim | Bayliss et al. 2015 quotes Cleal et al. 1995's Bluestone Horseshoe range (2270–1930 cal BC) for the Bluestone Circle; OxA-4878 is a single canid bone with no δ15N. |
| DEC-0154 | WDH-A156 | Woodhenge | BM-677 | WDH-C08 | Woodhenge ditch digging (older estimate) | Not reliable for this claim | BM-677 is statistically inconsistent with the new Woodhenge ditch antler series (HE 94/2024: T'=31.8) and superseded by the 2024 model. |
| DEC-0155 | WDH-A158 | Woodhenge | BM-677 | WDH-C09 | Woodhenge henge dated by single determination. | Not reliable for this claim | BM-677 alone is inconsistent with the new HE 94/2024 ditch antler series (T'=31.8) and superseded by the 2024 model. |
| DEC-0156 | WDH-A159 | Woodhenge | BM-677 | WDH-C10 | Woodhenge timber circle and henge. | Not reliable for this claim | BM-677 alone does not reliably date both timber circle and henge; superseded by HE 94/2024 (T'=31.8). |
| DEC-0157 | WDH-A160 | Woodhenge | BM-677 | WDH-C11 | Woodhenge ditch dug. | Not reliable for this claim | BM-677 is inconsistent with the new HE 94/2024 ditch antler series (T'=31.8) and superseded by the 2024 model. |
| DEC-0158 | WDH-A157 | Woodhenge | BM-678 | WDH-C08 | Woodhenge ditch digging (older estimate) | Not reliable for this claim | BM-678 (small animal bone collection) is superseded by HE 94/2024, which treats it only as a TPQ for secondary infilling. |
| DEC-0172 | SL-A003 | The Sanctuary, Overton Hill | SUERC-26186 | SAN-C03 | Construction of the Sanctuary. | Not reliable for this claim | SUERC-26186 appears only in p3k14c/XRONOS with no context or species; English Heritage's c. 2500 BC date rests on finds, not this measurement. |
| DEC-0182 | FLG-A019 | Flagstones | ETH-95257 | FLG-C01 | Construction (completion) of the Flagstones circular enclosure. | Cannot tell | ETH-95257 is printed as 4529±23 BP in Greaney 2022 and 4622±59 BP in Greaney et al. 2025; until checked against the ETH lab report, keep Cannot tell. |
| DEC-0183 | FLG-A066 | Flagstones | ETH-95257 | FLG-C05 | Preliminary thesis estimate for construction of the Flagstones enclosure. | Cannot tell | ETH-95257 age/error conflict between Greaney 2022 (4529±23) and Greaney et al. 2025 (4622±59) must be resolved against lab report first. |
| DEC-0207 | SDR-A001 | Rowden, Winterbourne Steepleton | HAR-5245 | ROW-C01 | Digging of pit 327 (the modelled start of pit digging) | Cannot tell | HAR-5245 is printed as 4690±70 BP in Harwell lists vs 4970±45 BP in Barclay et al. 2018 Table 1; which value entered the model is unresolved. |
| DEC-0208 | SDR-A012 | Rowden, Winterbourne Steepleton | HAR-5245 | ROW-C02 | Final infilling of pit 327 (the modelled end of infilling) | Cannot tell | HAR-5245 age discrepancy (4690±70 vs 4970±45 BP) and bulk charcoal TPQ from cutting post-pipe 287 make its model role unresolved. |
| DEC-0209 | SDR-A023 | Rowden, Winterbourne Steepleton | HAR-5245 | ROW-C03 | Early Neolithic date of pit 327 and its classic Carinated Bowl assemblage. | Cannot tell | HAR-5245 age discrepancy (4690±70 vs 4970±45 BP) unresolved; also from later post-pipe, not pit 327 itself. |
| DEC-0350 | MTP-A271 | Mount Pleasant | BM-645 | MTP-C19 | Duration of infilling of the ditch at the northern terminal of the western entrance, from charcoal in Layer 3. | Not reliable for this claim | BM-645 is excluded by Greaney et al. 2020 as anomalous/too young; moreover the printed 68% duration (635–9040 yr) is uninformative. |
| DEC-0351 | MTP-A272 | Mount Pleasant | BM-646 | MTP-C19 | Duration of infilling of the ditch at the northern terminal of the western entrance, from charcoal in Layer 3. | Not reliable for this claim | BM-646 is excluded by Greaney et al. 2020 as anomalous/too young; moreover the printed 68% duration (635–9040 yr) is uninformative. |
| DEC-0384 | FLG-A031 | Flagstones | ETH-95257 | FLG-C02 | Start of funerary activity at Flagstones. | Cannot tell | ETH-95257 age/error conflict between Greaney 2022 (4529±23) and Greaney et al. 2025 (4622±59) must be resolved against lab report first. |
| DEC-0385 | FLG-A043 | Flagstones | ETH-95257 | FLG-C03 | End of funerary activity at Flagstones. | Cannot tell | ETH-95257 age/error conflict between Greaney 2022 (4529±23) and Greaney et al. 2025 (4622±59) must be resolved against lab report first. |
| DEC-0410 | SDR-A034 | Rowden, Winterbourne Steepleton | HAR-5245 | ROW-C04 | Early Neolithic date of the large post pit associated with HAR-5245, HAR-5247 and HAR-5248. | Cannot tell | HAR-5245 comes from post-pipe 287 of post pit 282, but the 4690±70 vs 4970±45 BP printing conflict needs resolution. |

The decision identifiers are those used when the decisions were recorded. The reason column gives the explanation recorded for each assessment in version 4.3.

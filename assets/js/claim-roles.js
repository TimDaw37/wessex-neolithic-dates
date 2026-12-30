/* Reviewed lookup of claims that have at least one Sound assessment.
   Each entry was read and sorted by hand into a role:
     event       - dates an event (construction, burial, deposit, activity)
     duration    - dates how long something lasted
     alternative - an alternative, preliminary or superseded model or estimate
     rejected    - a claim that a measurement is rejected, anomalous, intrusive or residual
     other       - a comparison, or the date of a sample that does not date an event
   Only "event" and "duration" claims are shown as best supported.
   group: claims about the same event share a group and are shown on one line.
   label / estimate: plain wording and the published estimate, checked against the claim.
   preferred: for an alternative model, the authors' preferred estimate in the catalogue.
   about: the monument the claim concerns, when it is not the site entry it is recorded under.
   The generator refuses to show a Sound claim that is missing here, and a build check fails. */
(function (root) {
  "use strict";
  var L = {
    "SIL-C02": { role: "rejected", reason: "The claim is that I-2795 is unexpectedly late; 999-807 BC is the date of that measurement, not of construction." },
    "STO-C12": { role: "event", group: "stonehenge-ditch", label: "Digging of the ditch", estimate: "3020–2910 BC", reason: "Construction of the Phase 1 ditch." },
    "STO-C27": { role: "event", group: "stonehenge-ditch", label: "Digging of the ditch", estimate: "3015–2935 BC", reason: "Digging of the ditch." },
    "STO-C65": { role: "event", group: "stonehenge-ditch", label: "Digging of the ditch", estimate: "2990–2755 BC", reason: "Digging of the ditch." },
    "STO-C103": { role: "event", group: "stonehenge-ditch", label: "Digging of the ditch", estimate: "2995–2900 BC", reason: "Digging of the ditch." },
    "STO-C46": { role: "event", group: "stonehenge-medieval-burial", label: "The early medieval burial", estimate: "AD 660–890", reason: "Date of the early medieval execution burial." },
    "STO-C100": { role: "event", group: "stonehenge-medieval-burial", label: "The early medieval burial", estimate: "AD 660–880", reason: "Date of the early medieval burial; same burial as STO-C46." },
    "STO-C119": { role: "other", reason: "Gives the date of one cattle mandible from the ditch bottom, not an estimate for an event." },
    "STO-C122": { role: "rejected", reason: "Marshall et al. 2012 interpret I-2445 as technically unreliable; the claim is that rejection." },
    "STO-C123": { role: "rejected", reason: "Marshall et al. 2012 interpret I-2384 as technically unreliable; the claim is that rejection." },
    "STO-C124": { role: "rejected", reason: "Marshall et al. 2012 reject HAR-4878 on technical grounds; the claim is that rejection." },
    "STO-C125": { role: "rejected", reason: "Marshall et al. 2012 interpret OxA-V-2232-48 as intrusive material." },
    "STO-C137": { role: "rejected", reason: "Marshall et al. 2012 interpret OxA-18660 as intrusive material." },
    "STO-C129": { role: "rejected", reason: "Marshall et al. 2012 interpret OxA-18650 as intrusive material." },
    "STO-C130": { role: "rejected", reason: "Marshall et al. 2012 interpret OxA-18652 as intrusive material." },
    "STO-C131": { role: "rejected", reason: "Marshall et al. 2012 interpret OxA-18653 as intrusive material." },
    "STO-C132": { role: "rejected", reason: "Marshall et al. 2012 interpret OxA-18654 as intrusive material." },
    "STO-C133": { role: "rejected", reason: "Marshall et al. 2012 interpret OxA-18655 as residual material." },
    "STO-C134": { role: "rejected", reason: "Marshall et al. 2012 interpret OxA-18656 as intrusive material." },
    "STO-C135": { role: "rejected", reason: "Marshall et al. 2012 interpret OxA-18657 as intrusive material." },
    "STO-C138": { role: "rejected", reason: "Marshall et al. 2012 interpret OxA-18661 as intrusive material." },
    "STO-C139": { role: "rejected", reason: "Marshall et al. 2012 interpret OxA-18651 as residual material." },
    "AVE-C11": { role: "event", group: "longstones-construction", label: "Digging of the Longstones enclosure ditch", estimate: "2660–2460 BC", about: "the Longstones enclosure", reason: "Construction of the Longstones enclosure ditch, recorded under Avebury; same claim as LSE-C01." },
    "AVE-C15": { role: "rejected", reason: "HAR-9694 is too old and rejected." },
    "WKL-C06": { role: "alternative", preferred: "WKL-C01", reason: "Alternative model, which its own text says is unstable." },
    "DUR-C27": { role: "rejected", reason: "The cereals are intrusive and not late Neolithic; not a date for the monument." },
    "MRD-C02": { role: "rejected", reason: "BM-558 and BM-559 are much later than expected, probably contaminated." },
    "MRD-C08": { role: "rejected", reason: "SUERC-38851 is clearly residual." },
    "MRD-C11": { role: "other", reason: "Says sediment in a core is medieval, not prehistoric; not a date for the monument." },
    "MRD-C15": { role: "rejected", reason: "About contamination of the earlier British Museum measurements on antler ID 23." },
    "MRD-C18": { role: "other", reason: "Dates sediments that pre-date the henge and are earlier than the Neolithic; not a date for the henge." },
    "MTP-C03": { role: "event", group: "mount-pleasant-henge-ditch", label: "Digging of the henge ditch", estimate: "2610–2495 BC", reason: "Preferred model for digging the henge ditch." },
    "MTP-C05": { role: "event", group: "mount-pleasant-site-iv", label: "Completion of the ditch around Site IV", estimate: "2555–2400 BC", reason: "Preferred model for completion of the Site IV ditch." },
    "MTP-C06": { role: "event", group: "mount-pleasant-palisade", label: "Building of the palisaded enclosure", estimate: "2560–2440 BC", reason: "Preferred model for the palisaded enclosure." },
    "MTP-C13": { role: "rejected", reason: "BM-645 and BM-646 appear inaccurate and are excluded." },
    "MTP-C14": { role: "rejected", reason: "BM-662 appears anomalous and is excluded." },
    "FLG-C01": { role: "event", group: "flagstones-construction", label: "Building of the circular enclosure", estimate: "3315–3130 BC", reason: "Construction (completion) of the Flagstones enclosure, 2025 publication." },
    "FLG-C02": { role: "event", group: "flagstones-funerary-start", label: "The start of funerary activity", estimate: "3265–3105 BC", reason: "Start of funerary activity." },
    "FLG-C05": { role: "alternative", preferred: "FLG-C01", group: "flagstones-construction", reason: "Preliminary thesis estimate, replaced by the 2025 publication (FLG-C01)." },
    "FLG-C12": { role: "rejected", reason: "Grape pips from the ditch fills are modern." },
    "FLG-C13": { role: "rejected", reason: "Grain from pit 00221 is intrusive and post-medieval." },
    "MMR-C01": { role: "alternative", preferred: "MMR-C02", group: "maumbury-construction", reason: "Preliminary thesis model, followed by the 2024 report (MMR-C02)." },
    "MMR-C02": { role: "event", group: "maumbury-construction", label: "Building of the henge", estimate: "2470–2405 BC", reason: "Construction of Maumbury Rings, Historic England report 2/2024." },
    "HMB-C01": { role: "event", group: "hambledon-main-enclosure", label: "Building of the main causewayed enclosure", estimate: "3680–3630 BC", reason: "Construction of the main causewayed enclosure." },
    "HMB-C02": { role: "event", group: "hambledon-southern-barrow", label: "Building of the southern long barrow", estimate: "3680–3640 BC", reason: "Construction of the southern long barrow." },
    "HMB-C04": { role: "event", group: "hambledon-stepleton-inner", label: "Building of the Stepleton inner outwork", estimate: "3630–3500 BC", reason: "Construction of the Stepleton inner outwork." },
    "HMB-C05": { role: "event", group: "hambledon-stepleton", label: "The Stepleton enclosure and its outworks", estimate: "", reason: "Date of the Stepleton enclosure and its outworks; no single range reported." },
    "HMB-C08": { role: "event", group: "hambledon-later-activity", label: "Later prehistoric activity on the hill", estimate: "", reason: "Middle Bronze Age and Iron Age activity; no single range reported." },
    "MDC-C06": { role: "event", group: "maiden-castle-bank-barrow", label: "Building of the Bank Barrow", estimate: "by about 3350 BC", reason: "Construction of the Bank Barrow as dated by Sharples." },
    "MDC-C10": { role: "other", reason: "Reidentifies a skeleton as an intrusive Dark Age burial; not a date for the Neolithic monument." },
    "WSM-C01": { role: "event", group: "wayland-i-first-burials", label: "The first burials in the mortuary structure of Wayland's Smithy I", estimate: "3610–3550 or 3545–3525 BC", reason: "Start of Wayland's Smithy I." },
    "WSM-C04": { role: "event", group: "wayland-i-mound", label: "The mound of Wayland's Smithy I", estimate: "3530–3435 BC", reason: "Mound thrown up over the mortuary structure." },
    "WSM-C12": { role: "event", group: "wayland-i-mound", label: "The mound of Wayland's Smithy I", estimate: "the mid-36th to the mid-35th century BC", reason: "Date of the Wayland's Smithy I barrow, preferred model; same event as WSM-C04." },
    "WSM-C07": { role: "event", group: "wayland-ii-construction", label: "Building of Wayland's Smithy II", estimate: "3490–3390 BC", reason: "Unitary construction of Wayland's Smithy II." },
    "WSM-C14": { role: "event", group: "wayland-ii-construction", label: "Building of Wayland's Smithy II", estimate: "probably the second half of the 35th century BC", reason: "Wayland's Smithy II built; same event as WSM-C07." },
    "WSM-C17": { role: "alternative", preferred: "WSM-C07", reason: "Rejected variant model for Wayland's Smithy II." },
    "FSL-C08": { role: "event", group: "fussells-lodge-construction", label: "Building of the barrow", estimate: "the second half of the 37th century BC", reason: "Construction of the Fussell's Lodge barrow; all three models agree." },
    "WMH-C16": { role: "rejected", reason: "Three residue dates judged inaccurate because of younger contamination." },
    "WMH-C17": { role: "rejected", reason: "GrA-25391 considered inaccurate and excluded." },
    "AVA-C02": { role: "rejected", reason: "HAR-9694 is too old and must be rejected." },
    "WSH-C05": { role: "rejected", reason: "BM-2783 is far too early for its association and probably residual." },
    "CNB-C01": { role: "event", group: "coneybury-anomaly-pit", label: "Digging of the Coneybury Anomaly pit", estimate: "3815–3655 BC", reason: "Digging of the pit." },
    "CNB-C10": { role: "other", reason: "Dates a barley deposit in the henge ditch to the early Bronze Age and says it is not related to the late Neolithic henge." },
    "STC-C01": { role: "event", group: "cursus-construction", label: "Building of the Greater Stonehenge Cursus", estimate: "3630–3370 BC", reason: "Construction dated by the antler pick from the western terminal ditch." },
    "PP2-C16": { role: "event", group: "cursus-construction", label: "Building of the Greater Stonehenge Cursus", estimate: "3630–3370 BC", reason: "Weighted mean of the same Greater Cursus antler pick dates." },
    "STC-C02": { role: "rejected", reason: "OxA-1403 does not date construction of the Cursus." },
    "AM42-C01": { role: "event", group: "amesbury-42-construction", label: "Building of the long barrow", estimate: "3520–3350 BC", reason: "Construction dated by the antler beam in the primary ditch fill." },
    "AM42-C05": { role: "other", reason: "Date of a redeposited femur; dates the bone, not an event at the barrow." },
    "AM42-C07": { role: "other", reason: "Date of a humerus from topsoil, noted as residual; dates the bone." },
    "GHY-C07": { role: "alternative", preferred: "GHY-C01", reason: "Construction estimate from the antler tools alone; the authors' preferred estimate uses all the evidence (GHY-C01)." },
    "LSE-C01": { role: "event", group: "longstones-construction", label: "Digging of the Longstones enclosure ditch", estimate: "2660–2460 BC", reason: "Construction of the Longstones enclosure ditch." },
    "LSE-C02": { role: "event", group: "longstones-construction", label: "Digging of the Longstones enclosure ditch", estimate: "2870–2460 BC", reason: "Construction of the Longstones enclosure." },
    "LSE-C05": { role: "event", group: "longstones-construction", label: "Digging of the Longstones enclosure ditch", estimate: "the first half of the 3rd millennium BC", reason: "Date of the Longstones enclosure." },
    "BU-C01": { role: "event", group: "bulford-pit-burial", label: "The early Neolithic pit burial", estimate: "3530–3360 BC", reason: "Early Neolithic pit burial at Bulford." },
    "BU-C03": { role: "event", group: "bulford-grooved-ware-pits", label: "The late Neolithic Grooved Ware pits", estimate: "centred on about 2950 BC", reason: "Late Neolithic Woodlands Grooved Ware pits." },
    "BU-C04": { role: "event", group: "bulford-double-henge", label: "Building of the double henge", estimate: "2515–2460 BC (68% probability)", reason: "Construction of the Bulford double henge; only a 68% range is recorded." },
    "BU-C07": { role: "event", group: "bulford-eastern-pits", label: "The later Neolithic pits east of the henges", estimate: "2570–2370 BC", reason: "Later Neolithic pits east of the Bulford henges; modelled dates run from 2570 to 2370 BC." },
    "KQ-C01": { role: "event", group: "kingsmead-house-1", label: "The start of use of House 1", estimate: "3940–3660 BC (68% probability)", reason: "House 1 started being used; only a 68% range is recorded." },
    "KQ-C10": { role: "event", group: "kingsmead-grooved-ware-pits", label: "The late Neolithic Grooved Ware pits", estimate: "2860–2480 BC", reason: "Late Neolithic Grooved Ware pits dated by pits 3370 and 1770; the two pit dates are 2850–2490 and 2860–2480 BC." },
    "KQ-C13": { role: "event", group: "kingsmead-later-sequence", label: "The later, middle Bronze Age activity", estimate: "", reason: "Later sequence; no single range." },
    "KBR-C04": { role: "other", reason: "Age of one antler pick from pit 440; dates the object, not stated as a date for an event." },
    "TNS-C01": { role: "event", group: "tilshead-nursery-pit", label: "Filling of the Peterborough Ware pit", estimate: "", reason: "Infilling of pit 002; no calibrated range printed." },
    "CSK-C01": { role: "event", group: "cuckoo-stone-pit", label: "Filling of the pit", estimate: "2940–2750 BC", reason: "Date of the pit fill at the Cuckoo Stone." },
    "WH-C01": { role: "event", group: "wilsford-henge-construction", label: "Building of the henge", estimate: "2600–2470 BC", reason: "Construction of Wilsford Henge." },
    "WH-C03": { role: "event", group: "wilsford-henge-grave-4075", label: "The middle Bronze Age burial cut into the henge ditch", estimate: "1545–1420 BC", reason: "Middle Bronze Age inhumation in grave 4075; main range 1545–1420 BC (94% probability)." },
    "SIL-C48": { role: "event", group: "silbury-lower-organic-mound", label: "Building of the Lower Organic Mound", estimate: "2460–2395 BC", reason: "Construction of the Lower Organic Mound, preferred Model B." },
    "PRE-CR-C04": { role: "event", group: "craig-rhos-mesolithic-hearths", label: "Early Mesolithic hearth activity beside the outcrop", estimate: "c. 8500–7790 BC", reason: "Eight short-lived hazel roundwood and hazelnut-shell dates directly from in-situ Early Mesolithic hearths (contexts 100, 102, 106, 111)." }
  };

  /* Reviewed fallback: where no claim qualifies as best supported, the strongest
     usable-with-care claim, chosen only where one claim is clearly the main
     published estimate for the site. Sites not listed show no fallback. */
  var F = {
    "WMH-WINDMILL_HILL": { claim: "WMH-C01", label: "The start of work on the enclosure", estimate: "3700–3640 BC", reason: "Main modelled estimate for the enclosure; most widely assessed construction claim." },
    "WSH-WHITESHEET_HILL": { claim: "WSH-C01", label: "Building of the causewayed enclosure", estimate: "3655–3630 or 3610–3535 BC", reason: "Construction claim with the most usable assessments." },
    "AVE-AVEBURY": { claim: "AVE-C01", label: "Digging of the ditch of the Avebury henge", estimate: "2580–2470 BC", reason: "Construction of the present Avebury earthwork." },
    "WDH-WOODHENGE": { claim: "WDH-C01", label: "Building of the timber monument", estimate: "2635–2575 BC", reason: "Unitary construction of rings A to C." },
    "WBR-WOR_BARROW": { claim: "WBR-C01", label: "Building of the mortuary enclosure", estimate: "probably the last part of the 38th or the first half of the 37th century BC", reason: "Construction of the mortuary enclosure." },
    "KNH-KNAP_HILL": { claim: "KNH-C01", label: "Building of the enclosure", estimate: "3530–3375 BC", reason: "Construction of the Knap Hill enclosure." },
    "MLB-MILLBARROW": { claim: "MLB-C05", label: "Building of the long barrow", estimate: "3500–3135 BC", reason: "Most recent modelled construction estimate." },
    "ROW-ROWDEN": { claim: "ROW-C01", label: "Digging of pit 327", estimate: "4005–3770 BC", reason: "Modelled start of pit digging." },
    "RHB-ROBIN_HOODS_BALL": { claim: "RHB-C02", label: "Building of the causewayed enclosure", estimate: "3640–3500 BC", reason: "Construction estimate." },
    "AA-AMESBURY_ARCHER": { claim: "AA-C01", label: "The burial of the Amesbury Archer", estimate: "2380–2290 BC", reason: "Modelled burial date." },
    "SD-SNAIL_DOWN": { claim: "SD-C01", label: "The span of the Bronze Age barrow cemetery", estimate: "", duration: true, reason: "Span of the cemetery." },
    "WKP-WEST_KENNET_PALISADES": { claim: "WKP-C06", label: "Building of both enclosures in a single episode", estimate: "3325–3215 BC", reason: "Single episode of construction of both enclosures." },
    "MRD-MARDEN_HENGE": { claim: "MRD-C14", label: "Building of the henge bank", estimate: "the 26th or 25th century BC", reason: "Construction of the Marden henge bank." },
    "DUR-DURRINGTON-WALLS": { claim: "DUR-C13", label: "Digging of the main enclosure ditch", estimate: "", reason: "Construction of bank and ditch; the published figures are uncalibrated, so no range is shown." }
  };

  var api = { claims: L, fallback: F };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.WessexClaimRoles = api;
})(typeof window !== "undefined" ? window : globalThis);

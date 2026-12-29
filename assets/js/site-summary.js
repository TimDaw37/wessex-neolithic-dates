/* Shared site-summary generator (version 4.2, revised).
   Used by the site pages and by the export script.
   Produces four short labelled lines (When / How reliable / Best-supported claims / Watch for),
   or one friendly line for sites with no dates. Claim roles come from the reviewed lookup
   assets/js/claim-roles.js; a Sound claim missing from it is reported in missing_roles. */
(function (root) {
  "use strict";

  var VERDICT_RANK = { "Sound": 4, "Usable with a caveat": 3, "Cannot tell": 2, "Not reliable for this claim": 1 };
  var VERDICT_CLASS = { "Sound": "sound", "Usable with a caveat": "caveat", "Cannot tell": "unknown", "Not reliable for this claim": "unreliable", "Not assessed": "unassessed" };
  var REL_LATER = "Later material that got into an older feature (doesn't date the feature)";
  var REL_OLDER = "Older material found in a later feature";
  var REL_ACTIVITY = "Genuine later activity";
  var REL_WITHDRAWN = "Withdrawn measurement";

  function rolesApi() {
    if (root.WessexClaimRoles) return root.WessexClaimRoles;
    if (typeof require === "function") { try { return require("./claim-roles.js"); } catch (e) { return null; } }
    return null;
  }

  function num(v) {
    if (v === "" || v === null || v === undefined) return null;
    var n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }
  function isAre(n) { return n === 1 ? "is" : "are"; }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function words(text) { return String(text || "").trim().split(/\s+/).filter(Boolean).length; }

  function yearPhrase(y, approx) {
    if (y === null || y === undefined) return "";
    var v = approx ? Math.round(y / 10) * 10 : y;
    if (v === 0) v = y < 0 ? -1 : 1;
    if (v < 0) return Math.abs(v) + " BC";
    return "AD " + v;
  }
  /* Range written with "to"; "about" is placed before each year when the two fall in different eras. */
  function rangePhrase(a, b, approx) {
    var ra = approx ? Math.round(a / 10) * 10 : a, rb = approx ? Math.round(b / 10) * 10 : b;
    if (ra === rb) return (approx ? "about " : "") + yearPhrase(a, approx);
    if ((ra < 0) !== (rb < 0)) return (approx ? "about " : "") + yearPhrase(a, approx) + " to " + (approx ? "about " : "") + yearPhrase(b, approx);
    var A = yearPhrase(a, approx), B = yearPhrase(b, approx);
    if (ra > 0) { B = B.replace("AD ", ""); } else { A = A.replace(" BC", ""); }
    return (approx ? "about " : "") + A + " to " + B;
  }

  function numberWord(n) {
    var ones = ["zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen"];
    var tens = ["","","twenty","thirty","forty","fifty","sixty","seventy","eighty","ninety"];
    if (!Number.isInteger(n) || n < 0 || n > 999) return String(n);
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? "-" + tensPart(n) : "");
    function tensPart(v) { return ones[v % 10]; }
    return ones[Math.floor(n / 100)] + " hundred" + (n % 100 ? " and " + numberWord(n % 100) : "");
  }

  function plainProse(t) {
    t = String(t);
    t = t.replace(/\bAD\s+(\d+)\s*[–—-]\s*(?:AD\s*)?(\d+)\b/g, "AD $1 to $2")
      .replace(/\b(\d+)(?:\s+(?:cal\.?\s*)?BC)?\s*[–—-]\s*(\d+)(\s+(?:cal\.?\s*)?BC|\s+or\s+\d+)/g,
        function (all, a, b, end) { return a + " to " + b + end; })
      .replace(/\b(\d+)\s+BC\s+(?=or\b)/g, "$1 ");
    /* Only counts at the start of a sentence; leave citation years and recorded identifiers alone. */
    t = t.replace(/(^|[.!?]\s+)(\d+)(?=\s+([a-z]|of\b))/g, function (all, pre, digits, next, offset, whole) {
      var before = whole.slice(0, offset + pre.length);
      if (/\b(?:al|est|ca|c|cf|fig|no|approx|vs)\.\s+$/i.test(before)) return all;
      if (/^(?:BC|AD|cal)\b/.test(whole.slice(offset + all.length))) return all;
      return pre + cap(numberWord(Number(digits)));
    });
    return t;
  }

  function betweenPhrase(a, b) {
    var ra = Math.round(a / 10) * 10, rb = Math.round(b / 10) * 10;
    if (ra === rb) return "around " + yearPhrase(a, true);
    if ((ra < 0) !== (rb < 0)) return "between about " + yearPhrase(a, true) + " and about " + yearPhrase(b, true);
    var A = yearPhrase(a, true), B = yearPhrase(b, true);
    if (ra < 0) A = A.replace(" BC", ""); else B = B.replace("AD ", "");
    return "between about " + A + " and " + B;
  }

  function sourceYear(src) {
    if (!src) return null;
    var m = String(src.year || "").match(/\d{4}/);
    return m ? Number(m[0]) : null;
  }

  function densestHalf(values) {
    var ms = values.slice().sort(function (a, b) { return a - b; });
    var n = ms.length, k = Math.ceil(n / 2), best = null;
    for (var i = 0; i + k <= n; i++) {
      var w = ms[i + k - 1] - ms[i];
      if (!best || w < best.width) best = { width: w, start: ms[i], end: ms[i + k - 1], count: k };
    }
    return best;
  }

  function buildIndex(data) {
    var datesBySite = {}, claimsBySite = {}, pairingsByLab = {}, pairingsByClaim = {};
    var dateByLab = {}, claimById = {}, sourceById = {};
    data.dates.forEach(function (d) {
      dateByLab[d.lab_code] = d;
      (datesBySite[d.site_id] = datesBySite[d.site_id] || []).push(d);
    });
    data.claims.forEach(function (c) {
      claimById[c.claim_id] = c;
      (claimsBySite[c.site_id] = claimsBySite[c.site_id] || []).push(c);
    });
    data.pairings.forEach(function (p) {
      (pairingsByLab[p.lab_code] = pairingsByLab[p.lab_code] || []).push(p);
      (pairingsByClaim[p.claim_id] = pairingsByClaim[p.claim_id] || []).push(p);
    });
    data.sources.forEach(function (s) { sourceById[s.source_id] = s; });
    return { datesBySite: datesBySite, claimsBySite: claimsBySite, pairingsByLab: pairingsByLab, pairingsByClaim: pairingsByClaim,
      dateByLab: dateByLab, claimById: claimById, sourceById: sourceById, sites: data.sites || [] };
  }

  function siteClaims(site, ix) {
    var list = (ix.claimsBySite[site.site_id] || []).slice();
    var seen = {};
    list.forEach(function (c) { seen[c.claim_id] = true; });
    (ix.datesBySite[site.site_id] || []).forEach(function (d) {
      (ix.pairingsByLab[d.lab_code] || []).forEach(function (p) {
        var c = ix.claimById[p.claim_id];
        if (c && !seen[c.claim_id]) { seen[c.claim_id] = true; list.push(c); }
      });
    });
    if (site.site_id === "WFD-WILSFORD_DOWN_W31" || site.site_id === "WFD-FARGO_WOOD_W32") {
      (ix.claimsBySite["WFD-WILSFORD_DOWN_FARGO"] || []).forEach(function (c) {
        if (!seen[c.claim_id]) { seen[c.claim_id] = true; list.push(c); }
      });
    }
    return list;
  }

  function relation(d) { return d.sample_relation || ""; }
  function setAside(d) { var r = relation(d); return r === REL_LATER || r === REL_WITHDRAWN; }

  /* Best assessment of a date for the monument: Sound counts only when the Sound assessment
     is for a claim that dates an event or a duration. */
  function classifyDate(d, ix, roles, missing) {
    var ps = ix.pairingsByLab[d.lab_code] || [];
    if (!ps.length) return "Not assessed";
    var soundEvent = false, caveat = false, cannot = false, allUnreliable = true;
    ps.forEach(function (p) {
      var v = p.final_verdict;
      if (v === "Sound") {
        var r = roles && roles.claims[p.claim_id];
        if (!r) { if (missing && missing.indexOf(p.claim_id) < 0) missing.push(p.claim_id); }
        else if (r.role === "event" || r.role === "duration") soundEvent = true;
        else caveat = true; /* Sound only for a claim that is not about dating an event: not sound evidence about the monument */
      }
      if (v === "Usable with a caveat") caveat = true;
      if (v === "Cannot tell") cannot = true;
      if (v !== "Not reliable for this claim") allUnreliable = false;
    });
    if (soundEvent) return "Sound";
    if (caveat) return "Usable with a caveat";
    if (cannot) return "Cannot tell";
    if (allUnreliable) return "Not reliable for this claim";
    return "Cannot tell";
  }

  var LIMITED_LABEL = "sound for the report's finding, but doesn't date the monument";
  var LIMITED_PLURAL = "sound for the report's finding, but don't date the monument";

  /* A displaced sample can soundly support the report's finding about that sample,
     without dating the monument. This changes only its description, not its classification. */
  function limitedFinding(d, ix, roles) {
    var rel = relation(d);
    if (rel !== REL_LATER && rel !== REL_OLDER) return false;
    if (classifyDate(d, ix, roles, null) !== "Usable with a caveat") return false;
    return (ix.pairingsByLab[d.lab_code] || []).some(function (p) {
      var r = roles && roles.claims[p.claim_id];
      return p.final_verdict === "Sound" && r && (r.role === "rejected" || r.role === "other");
    });
  }

  /* Caveat grouping rules, identical to the tested rules in the working notes. */
  var CAVEAT_RULES = [
    ["moved", /reburial|original context is unknown|displaced|ex situ|redeposit|not in situ|no longer in situ|later insertion|intrusive|uncertain original position|moved/],
    ["older", /residual|curated|old wood|old-wood|heartwood|older than|ancestral|may include older|could be older|can be older|predate burial|age-at-death|already old|old when buried|older ancestral/],
    ["disagree", /inconsistent|disagree/],
    ["quality", /reservoir|contamination|15n|c:n|dietary|diet|wide error|large error|imprecise|fault period|bulk|granule|precision/],
    ["indirect", /terminus|termini|earliest possible|latest possible|dates deposition|dates the sample|dates the death|dates the sampled material|not the construction|rather than (directly )?dating|does not date|brackets rather than dates|at or after|only indirectly|constrains|close to (construction|digging|felling)|not the cutting event|deposited (during|after)|secondary/],
    ["context", /disputed|uncertain|not clear|read differently|debated|indirect|not reported|context/],
    ["model", /model/]
  ];
  var CAVEAT_PHRASE = {
    moved: "the sample may have moved from where it was found",
    older: "the dated material may be older than the event",
    indirect: "the date is of the sample, or only a limit, not of the event itself",
    disagree: "measurements on the same material disagree",
    quality: "the measurement is imprecise or its quality is hard to check",
    model: "the estimate depends on a statistical model",
    context: "the sample's link to the feature is uncertain"
  };
  function caveatCategory(reason) {
    var t = String(reason || "").toLowerCase().replace(/\u2019/g, "'");
    for (var i = 0; i < CAVEAT_RULES.length; i++) if (CAVEAT_RULES[i][1].test(t)) return CAVEAT_RULES[i][0];
    return "other";
  }

  function citationOf(c, ix) {
    var src = ix.sourceById[c.source_id];
    return c.source_citation || (src && src.short_citation) || "";
  }
  function yearOf(c, ix) { return sourceYear(ix.sourceById[c.source_id]); }

  function supportOf(claimId, ix) {
    var ps = ix.pairingsByClaim[claimId] || [];
    var best = null, rank = 0;
    ps.forEach(function (p) { var r = VERDICT_RANK[p.final_verdict] || 0; if (r > rank) { rank = r; best = p.final_verdict; } });
    return { best: best, n: ps.length, assessed: ps.length > 0 };
  }
  function supportWords(s) {
    if (!s.assessed) return "not assessed against a date in the catalogue";
    if (s.best === "Sound") return "rated sound";
    if (s.best === "Usable with a caveat") return "rated usable with care";
    if (s.best === "Cannot tell") return "not settled by the evidence recorded";
    return "rated not reliable";
  }

  function claimOnlyLine(site, claims, ix) {
    var name = site.site_name;
    if (!claims.length) return "No scientific date and no published statement about its date are recorded for this site.";
    var combined = (site.site_id === "WFD-WILSFORD_DOWN_W31" || site.site_id === "WFD-FARGO_WOOD_W32");
    var parts = claims.map(function (c) {
      var cite = citationOf(c, ix) || "An unattributed record";
      var t = c.claim_text || "", r = String(c.claimed_range || "");
      if (/dagger typologically dated/i.test(t)) return cite + " dates the primary grave by its dagger, on the style of the dagger, to the Early Bronze Age, in or close to the seventeenth century BC";
      if (/no radiocarbon date|undated|not dated|no radiocarbon dates/i.test(t + " " + r)) return cite + " records that no radiocarbon date has been found for it";
      return cite + " records a published statement about it: " + t.replace(/\.$/, "");
    });
    var uniq = [];
    parts.forEach(function (p) { if (uniq.indexOf(p) < 0) uniq.push(p); });
    var line = uniq.join("; ") + ". ";
    line += claims.length === 1 && /no radiocarbon|undated/i.test((claims[0].claim_text || "") + " " + (claims[0].claimed_range || ""))
      ? "No date in the catalogue tests this site."
      : "No date in the catalogue tests " + (claims.length === 1 ? "this" : "these") + ".";
    if (combined) line = line.replace("for it", "for the Wilsford Down / Fargo Wood pits, which this entry is part of");
    if (!site.lat) line += " It has no published grid reference, so it is not shown on the map.";
    return line;
  }

  function summariseSite(site, data, ix) {
    ix = ix || buildIndex(data);
    var RA = rolesApi();
    var roles = RA || { claims: {}, fallback: {} };
    var missing = [];
    var allDates = (ix.datesBySite[site.site_id] || []).slice();
    var claims = siteClaims(site, ix);
    var lines = [];
    var later = allDates.filter(function (d) { return relation(d) === REL_LATER; });
    var withdrawn = allDates.filter(function (d) { return relation(d) === REL_WITHDRAWN; });
    var dates = allDates.filter(function (d) { return !setAside(d); });

    var buckets = { Sound: 0, "Usable with a caveat": 0, "Cannot tell": 0, "Not reliable for this claim": 0, "Not assessed": 0 };
    var coloured = [];
    allDates.forEach(function (d) {
      var b = classifyDate(d, ix, RA, missing);
      if (!setAside(d)) buckets[b]++;
      var point = { lab: d.lab_code, median: num(d.median_year), start: num(d.start_year), end: num(d.end_year), bucket: b, relation: relation(d), aside: setAside(d) };
      if (limitedFinding(d, ix, RA)) point.limitedFinding = true;
      coloured.push(point);
    });

    var finite = dates.filter(function (d) { return num(d.median_year) !== null; });
    var noCalendar = dates.length - finite.length;
    var osl = dates.filter(function (d) { return /luminesc|osl/i.test(d.dating_method || ""); }).length;
    var stats = { half: null, caveat: null, estimates: [] };

    if (!allDates.length) {
      lines.push({ label: "", text: claimOnlyLine(site, claims, ix) });
    } else {
      /* When */
      var when = "";
      var n = dates.length;
      var aside = "";
      if (later.length) {
        aside += " " + cap(plural(later.length, "more date is", "more dates are")).replace(/^(\d+) more date is/, "$1 more date is") +
          " from later material that got into older holes, so " + (later.length === 1 ? "it doesn't" : "they don't") + " date the monument.";
        if (!n) aside = " " + cap(plural(later.length, "date is", "dates are")) + " from later material that got into older holes, so " + (later.length === 1 ? "it doesn't" : "they don't") + " date the monument.";
      }
      if (withdrawn.length) {
        aside += " " + cap(plural(withdrawn.length, "withdrawn measurement is", "withdrawn measurements are")) + " left out.";
      }
      if (!n) {
        when = aside.trim();
      } else if (n === 1) {
        var d0 = dates[0];
        when = "One date is recorded for this site";
        if (allDates.length > 1) when = "One date here can bear on the monument";
        if (num(d0.median_year) !== null) when += ", with a calibrated range of " + rangePhrase(num(d0.start_year), num(d0.end_year), true);
        else when += ", and it has no usable calendar date";
        when += ". One date does not by itself date building or use.";
      } else if (finite.length < 4) {
        var st = finite.map(function (d) { return num(d.start_year); }), en = finite.map(function (d) { return num(d.end_year); });
        when = plural(n, "date is", "dates are") + " recorded for this site";
        if (finite.length) when += ". Their calibrated ranges together run from " + rangePhrase(Math.min.apply(null, st), Math.max.apply(null, en), true);
        when += ". These date the samples, not building or use.";
      } else {
        var meds = finite.map(function (d) { return num(d.median_year); });
        var half = densestHalf(meds);
        var grp = finite.filter(function (d) { return num(d.median_year) >= half.start && num(d.median_year) <= half.end; });
        var gA = Math.min.apply(null, grp.map(function (d) { return num(d.start_year); }));
        var gB = Math.max.apply(null, grp.map(function (d) { return num(d.end_year); }));
        var earlier = meds.filter(function (m) { return m < half.start; }).length;
        var laterN = meds.filter(function (m) { return m > half.end; }).length;
        stats.half = { count: half.count, start: half.start, end: half.end, group_start: gA, group_end: gB, earlier: earlier, later: laterN, finite: finite.length };
        var ra = Math.round(half.start / 10) * 10, rb = Math.round(half.end / 10) * 10;
        when = "Half of the " + finite.length + " dates" + (finite.length !== n ? " with a calendar date" : "") + " have midpoints ";
        when += betweenPhrase(half.start, half.end);
        var wide = (half.end - half.start) <= 150 && (gB - gA) - (half.end - half.start) >= 100;
        if (wide) when += "; their calibrated ranges together span " + rangePhrase(gA, gB, true);
        when += ".";
        if (earlier || laterN) {
          var bits = [];
          if (earlier) bits.push(earlier + (earlier === 1 ? " is" : " are") + " earlier");
          if (laterN) bits.push(laterN + (laterN === 1 ? " is" : " are") + " later");
          if (earlier === 1 || (!earlier && laterN === 1)) when += " " + bits.join(" and ") + ".";
          else when += " Another " + bits.join(" and ") + ".";
        }
        when += " These date the samples, not building or use.";
      }
      if (n && osl) when += " " + cap(plural(osl, "of them is a luminescence date", "of them are luminescence dates")) + ".";
      if (n && noCalendar) when += " " + cap(plural(noCalendar, "date has", "dates have")) + " no usable calendar date.";
      if (n) when += aside;
      lines.push({ label: "When", text: when.trim() });

      /* How reliable */
      var rel = "";
      if (!n) rel = "No date here can be assessed as evidence about the monument.";
      else {
        var parts = [];
        var S = buckets.Sound, U = buckets["Usable with a caveat"], N = buckets["Not reliable for this claim"], K = buckets["Cannot tell"], X = buckets["Not assessed"];
        if (n === 1) {
          if (S) rel = "It is sound evidence for at least one published claim.";
          else if (U) rel = "It is usable with care.";
          else if (N) rel = "It is not reliable for any claim it was tested against.";
          else if (K) rel = "The evidence recorded doesn't settle whether it supports the claim it was tested against.";
          else rel = "It has not been assessed against a published claim.";
        } else {
          if (X === n) rel = "None of the " + n + " dates has been assessed against a published claim.";
          else {
            if (S) parts.push(S + " of the " + n + " dates " + isAre(S) + " sound evidence for a published claim");
            else parts.push("none of the " + n + " dates is sound evidence for a published claim");
            if (U) parts.push(U + (U === 1 ? " is" : " are") + " usable with care");
            if (N) parts.push(N + (N === 1 ? " is" : " are") + " not reliable for any claim tested");
            if (K) parts.push(K + (K === 1 ? " is" : " are") + " unsettled by the evidence recorded");
            if (X) parts.push(X + (X === 1 ? " has" : " have") + " not been assessed");
            if (parts.length === 1) rel = cap(parts[0]) + ".";
            else rel = cap(parts.slice(0, -1).join(", ") + ", and " + parts[parts.length - 1]) + ".";
          }
        }
      }
      lines.push({ label: "How reliable", text: rel });

      /* Best-supported claims */
      lines.push({ label: "Best-supported claims", text: bestSupported(site, claims, ix, roles, RA, missing, stats) });

      /* Watch for */
      var watch = watchFor(site, dates, allDates, claims, ix, stats, coloured);
      if (watch) lines.push({ label: "Watch for", text: watch });
    }

    function joined(ls) { return ls.map(function (l) { return (l.label ? l.label + ": " : "") + l.text; }).join(" "); }
    lines.forEach(function (l) { l.text = plainProse(l.text); });
    var text = joined(lines);
    var text = joined(lines);
    var result = {
      site_id: site.site_id, site_name: site.site_name, lines: lines, text: text, words: words(text),
      dates: allDates.length, dates_counted: dates.length, later_intrusive: later.length, withdrawn: withdrawn.length,
      claims: claims.length, finite: finite.length, no_calendar: noCalendar, osl: osl,
      sound: buckets.Sound, caveat: buckets["Usable with a caveat"], cannot_tell: buckets["Cannot tell"],
      not_reliable: buckets["Not reliable for this claim"], unassessed: buckets["Not assessed"],
      half: stats.half, missing_roles: missing, chart: coloured,
      caveat_common: stats.caveat, estimates: stats.estimates, watch_counts: stats.watch_counts || null
    };
    if (result.dates && result.words > 110) {
      simplifySummary(result);
    }
    if (stats.alternative_only && !result.sound) {
      result.lines.forEach(function (l) {
        if (l.label === "How reliable") {
          l.text = l.text.replace(/is sound evidence for a published claim/, "is sound evidence for the authors' main dating claims");
          if (result.dates_counted === 1 && l.text.indexOf("The evidence recorded") !== 0 && l.text.indexOf("main dating claims") < 0)
            l.text += " It is not sound evidence for the authors' main dating claims.";
        } else if (l.label === "Best-supported claims") {
          l.text = l.text.replace(/^The only soundly supported claim here is /, "Sound evidence supports only ")
            .replace("The authors' preferred estimate, for building of the ", "The authors' preferred estimate, for building the ");
        }
      });
    }
    var limited = coloured.filter(function (p) { return !p.aside && p.limitedFinding; }).length;
    if (limited) {
      var remaining = result.caveat - limited;
      result.lines.forEach(function (l) {
        if (l.label === "How reliable") {
          if (result.dates_counted === 1) {
            l.text = "It is " + LIMITED_LABEL + ".";
            return;
          }
          var separate = limited + (limited === 1 ? " older date is " + LIMITED_LABEL : " older dates are " + LIMITED_PLURAL) + ".";
          var all = l.text.match(/^All (\d+) dates are usable with care\./);
          var match = limitedMatch(l.text);
          function limitedMatch(text) {
            var candidates = [String(result.caveat), numberWord(result.caveat), cap(numberWord(result.caveat))];
            if (result.caveat === 1) candidates.push("one", "One");
            for (var i = 0; i < candidates.length; i++) {
              var c = candidates[i] + (result.caveat === 1 ? " is usable with care" : " are usable with care");
              var at = text.indexOf(c);
              if (at >= 0 && (at === 0 || !/[\w-]/.test(text.charAt(at - 1)))) return [c];
            }
            return null;
          }
          if (remaining && !all && match) {
            var atStart = /^[A-Z]/.test(match[0]) && remaining < 100;
            var count = atStart ? cap(numberWord(remaining)) :
              (remaining === 1 && match[0].indexOf("one ") === 0 ? "one" : String(remaining));
            var next = count + " " + (remaining === 1 ? "is" : "are") + " usable with care";
            l.text = l.text.replace(match[0], next) + " " + plainProse(separate);
          } else {
            var first = result.sound ?
              result.sound + " of the " + result.dates_counted + " dates " + isAre(result.sound) + " sound evidence for a published claim." :
              "None of the " + result.dates_counted + " dates is sound evidence for a published claim.";
            if (stats.alternative_only && !result.sound && l.text.indexOf("authors' main dating claims") >= 0)
              first = first.replace("a published claim", "the authors' main dating claims");
            var rest = [];
            function add(k, one, many) { if (k) rest.push(k + " " + (k === 1 ? one : many)); }
            add(remaining, "is usable with care", "are usable with care");
            add(result.not_reliable, "isn't reliable for any claim tested", "aren't reliable for any claim tested");
            add(result.cannot_tell, "is unsettled by the evidence recorded", "are unsettled by the evidence recorded");
            add(result.unassessed, "has not been assessed", "have not been assessed");
            l.text = plainProse(first + " " + (rest.length ? cap(joinList(rest)) + ". " : "") + separate);
          }
        } else if (l.label === "Watch for" && result.caveat_common) {
          var cc = result.caveat_common;
          var excluded = {};
          coloured.forEach(function (p) { if (!p.aside && p.limitedFinding) excluded[p.lab] = true; });
          var k = cc.labs.filter(function (lab) { return !excluded[lab]; }).length;
          var before = "Common caveat (" + cc.count + " of " + cc.total + " usable with care): ";
          var after = remaining ?
            "Common caveat (" + k + " of " + remaining + " usable with care): " :
            "Common caveat (" + cc.count + " of " + cc.total + " older dates): ";
          l.text = l.text.replace(before, after);
        }
      });
    }
    result.text = joined(result.lines);
    result.words = words(result.text);
    result.consistency_errors = checkSummary(result);
    return result;
  }

  function shortCitation(c) {
    return String(c || "").replace(/\s+et al\.?(?=\s+\d{4})/g, "");
  }

  var NUMBER_VALUES = (function () {
    var v = {};
    for (var i = 0; i < 1000; i++) v[numberWord(i)] = i;
    return v;
  })();
  function numericValue(v) {
    if (/^\d+$/.test(String(v))) return Number(v);
    var k = String(v).toLowerCase();
    return Object.prototype.hasOwnProperty.call(NUMBER_VALUES, k) ? NUMBER_VALUES[k] : null;
  }

  function simplifySummary(r) {
    function find(label) { return r.lines.filter(function (l) { return l.label === label; })[0]; }
    function size() { return words(r.lines.map(function (l) { return l.label + ": " + l.text; }).join(" ")); }
    var when = find("When"), rel = find("How reliable"), best = find("Best-supported claims"), watch = find("Watch for");

    /* Leave out minor details rather than dropping verbs from the sentences. */
    if (watch) {
      watch.text = watch.text.replace(/\s*Some assessments link dates and claims recorded under different sites\./, "").trim();
      if (!watch.text) r.lines = r.lines.filter(function (l) { return l !== watch; });
    }
    if (when && r.osl) {
      var osc = plural(r.osl, "of them is a luminescence date.", "of them are luminescence dates.");
      when.text = when.text.replace(cap(numberWord(r.osl)) + osc.slice(String(r.osl).length), "").replace(osc, "").replace(/\s+/g, " ").trim();
    }

    if (rel && r.dates_counted > 1 && r.unassessed !== r.dates_counted) {
      var n = r.dates_counted;
      if (r.caveat === n) {
        rel.text = "All " + n + " dates are usable with care. None is sound evidence for a published claim.";
      } else {
        var first = r.sound ? r.sound + " of the " + n + " dates " + isAre(r.sound) + " sound evidence for a published claim." :
          "None of the " + n + " dates is sound evidence for a published claim.";
        var rest = [];
        function add(k, one, many) {
          if (!k) return;
          var start = (rest.length === 0 && k > 1 && r.sound ? "Another " + k : String(k));
          if (k === 1) start = "one";
          rest.push(start + " " + (k === 1 ? one : many));
        }
        add(r.caveat, "is usable with care", "are usable with care");
        add(r.not_reliable, "isn't reliable for any claim tested", "aren't reliable for any claim tested");
        add(r.cannot_tell, "is unsettled by the evidence recorded", "are unsettled by the evidence recorded");
        add(r.unassessed, "has not been assessed", "have not been assessed");
        rel.text = first + (rest.length ? " " + joinList(rest) + "." : "");
      }
      rel.text = plainProse(rel.text);
    }

    if (best) {
      best.text = best.text.replace(/^The only soundly supported claim here is an alternative model, which its own authors describe as unstable \((.+?)\)\. The authors' preferred estimate, for (.+?), is (.+), rated usable with care\.$/,
        function (all, cite, lab, est) {
          if (/\([^()]+\d{4}\)$/.test(est)) return all;
          return "The only soundly supported claim here is an alternative model that its authors describe as unstable (" + cite + "). They prefer " + est + " for " + lab.replace(/^building of the /, "building the ") + ", although that estimate is only usable with care.";
        });
    }

    if (when && size() > 110 && r.half) {
      var h = r.half;
      /* The wider calibrated span is kept only when it greatly extends a narrow group of midpoints. */
      if ((h.group_end - h.group_start) < 800 || size() > 135)
        when.text = when.text.replace(/; their calibrated ranges together span (.+?)\./, ".");
    }

    if (when && r.later_intrusive && r.withdrawn) {
      when.text = when.text.replace(/(?:\d+|[A-Z][\w-]*(?: [a-z-]+)?) more (?:date is|dates are) from later material that got into older holes, so (?:it doesn't|they don't) date the monument\. (?:\d+|[A-Z][\w-]*(?: [a-z-]+)?) withdrawn (?:measurement is|measurements are) left out\./,
        cap(numberWord(r.later_intrusive)) + (r.later_intrusive === 1 ? " later sample" : " later samples") + " got into older holes and " +
        (r.later_intrusive === 1 ? "doesn't" : "don't") + " date the monument, so " + (r.later_intrusive === 1 ? "it is" : "they are") +
        " left out here, along with " + plural(r.withdrawn, "withdrawn measurement.", "withdrawn measurements."));

    }

    if (best && size() > 125) {
      best.text = best.text.replace("No published claim here has a date that is sound evidence for it.", "No published claim here has sound dating evidence.")
        .replace(/\s+et al\.?(?=\s+\d{4})/g, "");
    }

    /* For the busiest sites, leave the distribution of the remaining dates to the chart. */
    if (when && size() > 150 && r.half) {
        var ds = [];
        if (r.half.earlier) ds.push(r.half.earlier + (r.half.earlier === 1 ? " is" : " are") + " earlier");
        if (r.half.later) ds.push(r.half.later + (r.half.later === 1 ? " is" : " are") + " later");
        r.distribution_omitted = true;
        when.text = when.text.split(/(?<=[.])\s+/).filter(function (sentence) {
          return !/^(?:Another )?(?:\d+|[A-Z][\w-]*) (?:is|are) (?:earlier|later)(?: and \d+ (?:is|are) later)?\.$/.test(sentence);
        }).join(" ");
      }
    if (watch && r.lines.indexOf(watch) >= 0) {
      var c = r.watch_counts;
      if (c && size() > 150 && c.second) {
        var secondSentence = plural(c.second, "date is", "dates are") + " known only from a second-hand source.";
        var spoken = cap(numberWord(c.second)) + secondSentence.slice(String(c.second).length);
        if (c.second < r.dates_counted / 3) watch.text = watch.text.replace(spoken, "").replace(secondSentence, "").trim();
      }
    }
    if (when && size() > 150 && r.later_intrusive && !r.withdrawn && r.dates_counted) {
      var laterText = plural(r.later_intrusive, "more date is", "more dates are") + " from later material that got into older holes, so " + (r.later_intrusive === 1 ? "it doesn't" : "they don't") + " date the monument.";
      var laterSpoken = cap(numberWord(r.later_intrusive)) + laterText.slice(String(r.later_intrusive).length);
      var replacement = "These counts leave out " + plural(r.later_intrusive, "later date", "later dates") + " from material that got into older holes.";
      when.text = when.text.replace(laterSpoken, replacement).replace(laterText, replacement);
    }

    watch = find("Watch for");
    if (watch && size() > 110) {
      /* Combine successive full sentences about the remaining dates. */
      watch.text = watch.text
        .replace("The date is of the sample, or only a limit, not of the event itself", "the date is of the sample, or only a limit, not of the event itself")
        .replace(": the date is of the sample, or only a limit, not of the event itself.", ": the date applies to the sample, or marks a limit, rather than dating the event itself.");
    }
    if (watch && r.watch_counts && size() > 145) {
      var wc = r.watch_counts;
      var parts = [];
      if (wc.conflicts) parts.push(plural(wc.conflicts, "date has", "dates have") + " conflicting published values");
      if (wc.second) {
        var ss = plural(wc.second, "date is", "dates are") + " known only from a second-hand source.";
        var sw = cap(numberWord(wc.second)) + ss.slice(String(wc.second).length);
        if (watch.text.indexOf(ss) >= 0 || watch.text.indexOf(sw) >= 0) parts.push(ss.slice(0, -1));
      }
      if (wc.older) parts.push(plural(wc.older, "date is", "dates are") + " on older material found in a later feature");
      if (parts.length >= 2) {
        for (var pi = 0; pi < parts.length; pi++) {
          var original = parts[pi] + ".";
          var spokenPart = cap(numberWord(parseInt(parts[pi], 10))) + original.slice(String(parseInt(parts[pi], 10)).length);
          watch.text = watch.text.replace(spokenPart, "").replace(original, "");
        }
        watch.text = (watch.text.replace(/\s+/g, " ").trim() + " " + joinList(parts) + ".").trim();
      }
    }
    r.lines.forEach(function (l) { l.text = plainProse(l.text.replace(/\s+/g, " ").trim()); });
  }

  function parseEstimate(estimate) {
    var e = String(estimate || "").trim();
    var probability = "";
    var pm = e.match(/\s*\((\d+%\s+probability)\)$/);
    if (pm) { probability = pm[1]; e = e.slice(0, pm.index).trim(); }
    var bc = e.match(/^(\d+)(?:\s*[–—-]\s*(\d+))((?:\s+or\s+\d+(?:\s*[–—-]\s*\d+))*)\s+BC$/);
    var ad = e.match(/^AD\s*(\d+)\s*[–—-]\s*(?:AD\s*)?(\d+)$/);
    var vals = [];
    if (bc) {
      var nums = e.replace(/\s+BC$/, "").split(/\s+or\s+/);
      nums.forEach(function (part) { part.split(/\s*[–—-]\s*/).forEach(function (v) { vals.push(-Number(v)); }); });
    } else if (ad) vals = [Number(ad[1]), Number(ad[2])];
    else return null;
    return { start: Math.min.apply(null, vals), end: Math.max.apply(null, vals), probability: probability };
  }

  function joinList(a) {
    if (a.length < 2) return a.join("");
    return a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  }

  /* Check the figures actually written in the summary against the underlying summary data. */
  function checkSummary(s) {
    var errors = [];
    function fail(t) { errors.push(t); }
    function line(label) {
      var l = s.lines.filter(function (x) { return x.label === label; })[0];
      return l ? l.text : "";
    }
    if (s.dates !== s.dates_counted + s.later_intrusive + s.withdrawn) fail("date sets do not add up to the site total");
    var buckets = { "Sound": 0, "Usable with a caveat": 0, "Cannot tell": 0, "Not reliable for this claim": 0, "Not assessed": 0 };
    s.chart.forEach(function (p) { if (!p.aside) buckets[p.bucket]++; });
    if (buckets.Sound !== s.sound || buckets["Usable with a caveat"] !== s.caveat || buckets["Cannot tell"] !== s.cannot_tell ||
        buckets["Not reliable for this claim"] !== s.not_reliable || buckets["Not assessed"] !== s.unassessed) fail("reliability counts differ from date classifications");
    if (s.sound + s.caveat + s.cannot_tell + s.not_reliable + s.unassessed !== s.dates_counted) fail("reliability counts do not add up");
    if (s.finite + s.no_calendar !== s.dates_counted) fail("calendar counts do not add up");
    if (s.chart.length !== s.dates) fail("chart does not contain the site's dates");

    var reliability = line("How reliable"), watch = line("Watch for"), when = line("When");
    var expected = [
      [s.sound, /\b([\w-]+)(?: of (?:the )?\d+ dates)?(?: is| are)? sound evidence for (?:a published claim|the authors' main dating claims)/],
      [s.caveat - s.chart.filter(function (p) { return !p.aside && p.limitedFinding; }).length, /\b([\w-]+)(?: is| are)? usable with care/],
      [s.not_reliable, /\b([\w-]+)(?: is| are| isn't| aren't)? (?:not )?reliable for any claim tested/],
      [s.cannot_tell, /\b([\w-]+)(?: is| are)? unsettled/],
      [s.unassessed, /\b([\w-]+)(?: (?:has|have) not been assessed| unassessed)/]
    ];
    if (s.dates_counted > 1 && s.unassessed !== s.dates_counted) {
      var totals = reliability.match(/(?:\bof (?:the )?|^Of )(\d+) dates/);
      if (!totals || Number(totals[1]) !== s.dates_counted) {
        var all = reliability.match(/^All (\d+) dates/);
        if (!all || Number(all[1]) !== s.dates_counted) fail("reliability line gives a different total");
      }
      var allUsable = reliability.match(/^All (\d+) dates are usable with care/);
      expected.forEach(function (e, i) {
        var m = reliability.match(e[1]);
        var got = 0;
        if (i === 1 && allUsable) got = Number(allUsable[1]);
        else if (m) {
          var v = numericValue(m[1]);
          if (v !== null) got = v;
          else if (/^(?:none|\d+)$/i.test(m[1])) got = 0;
          else { fail("unreadable reliability count: " + m[0]); return; }
        }
        if (got !== e[0]) fail("reliability line count " + i + " is " + got + ", expected " + e[0]);
      });
    } else if (s.dates_counted > 1 && s.unassessed === s.dates_counted) {
      var un = reliability.match(/^None of the (\d+) dates/);
      if (!un || Number(un[1]) !== s.dates_counted) fail("unassessed total differs");
    }

    if (s.half) {
      var h = s.half;
      var wm = when.match(/^Half of (?:the )?(\d+) dates/);
      if (!wm || Number(wm[1]) !== s.finite) fail("When line gives a different total");
      var middle = s.chart.filter(function (p) { return !p.aside && p.median !== null && p.median >= h.start && p.median <= h.end; }).length;
      if (middle + h.earlier + h.later !== s.finite) fail("When counts do not add up");
      function timeCount(word) {
        var pattern = new RegExp("(?:^|\\. |and )(?:Another )?(\\d+|One|one) (?:is|are) " + word + "(?=[ .]|$)");
        var m = when.match(pattern);
        return m ? numericValue(m[1]) : 0;
      }
      if (!s.distribution_omitted) {
        if (timeCount("earlier") !== h.earlier || timeCount("later") !== h.later) fail("When line gives different earlier or later counts");
      }

    }

    var cm = watch.match(/Common caveat \((\d+) of (\d+) (?:usable with care|older dates)\)/);
    if (/usable with care/.test(watch) && !cm) fail("unreadable caveat count");
    var limitedSound = s.chart.filter(function (p) { return !p.aside && p.limitedFinding; });
    var limitedWritten = reliability.match(/\b([\w-]+) older (?:date is|dates are) sound for the report's finding/);
    var limitedGot = limitedWritten ? numericValue(limitedWritten[1].toLowerCase()) : 0;
    if (limitedSound.length && s.dates_counted === 1 && reliability === "It is " + LIMITED_LABEL + ".") limitedGot = 1;
    if ((limitedSound.length || limitedWritten) && limitedGot !== limitedSound.length)
      fail("reliability line gives a different count of dates sound only for the report's finding");
    if (s.caveat_common) {
      var labs = {};
      s.chart.forEach(function (p) { if (!p.aside && p.bucket === "Usable with a caveat") labs[p.lab_code || p.lab] = true; });
      if (s.caveat_common.total !== s.caveat) fail("caveat denominator differs from usable-with-care count");
      if (s.caveat_common.labs.some(function (lab) { return !labs[lab]; })) fail("caveat includes a date outside the usable-with-care set");
      var expectedCaveatCount = s.caveat_common.count, expectedCaveatTotal = s.caveat;
      if (limitedSound.length && s.caveat > limitedSound.length) {
        var limitedLabs = {};
        limitedSound.forEach(function (p) { limitedLabs[p.lab] = true; });
        expectedCaveatCount = s.caveat_common.labs.filter(function (lab) { return !limitedLabs[lab]; }).length;
        expectedCaveatTotal -= limitedSound.length;
      }
      if (!cm || Number(cm[1]) !== expectedCaveatCount || Number(cm[2]) !== expectedCaveatTotal || Number(cm[1]) > Number(cm[2])) fail("written caveat counts disagree");
    } else if (cm) fail("unexpected caveat count");
    return errors;
  }

  function bestSupported(site, claims, ix, roles, RA, missing, stats) {
    var groups = {}, order = [];
    var altOnly = [];
    claims.forEach(function (c) {
      var ps = ix.pairingsByClaim[c.claim_id] || [];
      var sound = ps.filter(function (p) { return p.final_verdict === "Sound"; }).length;
      if (!sound) return;
      var r = RA && roles.claims[c.claim_id];
      if (!r) { if (missing.indexOf(c.claim_id) < 0) missing.push(c.claim_id); return; }
      if (r.role === "alternative") { altOnly.push({ c: c, r: r, sound: sound }); return; }
      if (r.role !== "event" && r.role !== "duration") return;
      if (r.about && c.site_id === site.site_id) return; /* recorded here, but about another monument */
      var g = r.group || ("single-" + c.claim_id);
      if (!groups[g]) { groups[g] = { key: g, label: r.label, items: [], sound: 0 }; order.push(g); }
      groups[g].items.push({ c: c, r: r, sound: sound, year: yearOf(c, ix) });
      groups[g].sound += sound;
    });
    var list = order.map(function (g) { return groups[g]; });
    list.sort(function (a, b) { return b.sound - a.sound || (a.key < b.key ? -1 : 1); });
    var chosen = list.slice(0, 3);

    function crossNote(items) {
      var soundPs = [];
      items.forEach(function (it) { (ix.pairingsByClaim[it.c.claim_id] || []).forEach(function (p) { if (p.final_verdict === "Sound") soundPs.push(p); }); });
      var own = false, others = {};
      soundPs.forEach(function (p) { var d = ix.dateByLab[p.lab_code]; if (!d) return; if (d.site_id === site.site_id) own = true; else others[d.site_name || d.site_id] = true; });
      var names = Object.keys(others);
      var note = "";
      if (!own && names.length) note = "the supporting " + (soundPs.length === 1 ? "date is" : "dates are") + " recorded under " + names.join(" and ");
      var about = items.map(function (it) { return it.r.about; }).filter(Boolean)[0];
      var recElsewhere = items.filter(function (it) { return it.c.site_id !== site.site_id; }).map(function (it) { return it.c.site_name; });
      if (!about && recElsewhere.length) note += (note ? "; " : "") + "the claim is recorded under " + recElsewhere[0];
      return note;
    }

    if (chosen.length) {
      var bits = chosen.map(function (g) {
        g.items.sort(function (a, b) { return (a.year || 0) - (b.year || 0); });
        var ests = [], seenE = {};
        g.items.forEach(function (it) {
          var cite = citationOf(it.c, ix);
          var e = it.r.estimate ? cite + ", " + it.r.estimate : cite;
          if (stats) stats.estimates.push({ claim_id: it.c.claim_id, label: g.label, citation: cite, estimate: it.r.estimate || "" });
          if (seenE[e]) return;
          seenE[e] = true;
          ests.push(e);
        });
        var combined = combinedEstimates(g.items, ix);
        if (combined) ests = [combined];
        var s = g.label + ": " + ests.join("; ");
        var cn = crossNote(g.items);
        if (cn) s += " (" + cn + ")";
        return s;
      });
      return bits.join(". ") + ".";
    }

    var none = claims.length ? "No published claim here has a date that is sound evidence for it." : "No published claim is recorded for this site.";
    if (altOnly.length) {
      if (stats) stats.alternative_only = true;
      var a = altOnly[0];
      var pref = a.r.preferred && ix.claimById[a.r.preferred];
      var kind = /unstable/i.test(a.c.claim_text) ? "an alternative model, which its own authors describe as unstable" : /preliminary/i.test(a.c.claim_text + " " + a.r.reason) ? "a preliminary estimate, later replaced" : /variant/i.test(a.c.claim_text) ? "a variant model that was not adopted" : "an alternative estimate";
      var s = "The only soundly supported claim here is " + kind + " (" + citationOf(a.c, ix) + ").";
      if (pref) {
        var pr = roles.claims[pref.claim_id] || {};
        var est = pr.estimate || PREFERRED_EST[pref.claim_id] || cleanRange(pref.claimed_range);
        var lab = pr.label ? pr.label.charAt(0).toLowerCase() + pr.label.slice(1) : (PREFERRED_LABEL[pref.claim_id] || pref.claim_text.replace(/\.$/, "").toLowerCase());
        s += " The authors' preferred estimate, for " + lab + ", is " + est + (citationOf(pref, ix) !== citationOf(a.c, ix) ? " (" + citationOf(pref, ix) + ")" : "") + ", " + supportWords(supportOf(pref.claim_id, ix)) + ".";
      }
      return s;
    }
    var fb = RA && roles.fallback[site.site_id];
    if (fb && ix.claimById[fb.claim]) {
      var fc = ix.claimById[fb.claim];
      var sup = supportOf(fb.claim, ix);
      if (sup.best === "Usable with a caveat") {
        return none + " The best claim usable with care is " + fb.label.charAt(0).toLowerCase() + fb.label.slice(1) + (fb.estimate ? ", " + fb.estimate : "") + " (" + citationOf(fc, ix) + ").";
      }
    }
    return none;
  }

  function combinedEstimates(items, ix) {
    var numeric = [], other = [], studies = [];
    items.forEach(function (it) {
      var cite = citationOf(it.c, ix);
      var parsed = parseEstimate(it.r.estimate);
      if (parsed) {
        numeric.push({ c: it.c, cite: cite, p: parsed });
        if (studies.indexOf(cite) < 0) studies.push(cite);
      } else other.push(it);
    });
    if (studies.length < 2) {
      /* One publication giving two descriptions of the same event: cite it once. */
      if (items.length > 1) {
        var unique = [];
        items.forEach(function (it) { var c = citationOf(it.c, ix); if (unique.indexOf(c) < 0) unique.push(c); });
        if (unique.length === 1) {
          var es = [];
          items.forEach(function (it) { if (it.r.estimate && es.indexOf(it.r.estimate) < 0) es.push(it.r.estimate); });
          if (es.length) return unique[0] + ", " + es.join(", and also ");
        }
      }
      return "";
    }
    var probabilities = [];
    numeric.forEach(function (x) { if (probabilities.indexOf(x.p.probability) < 0) probabilities.push(x.p.probability); });
    if (probabilities.length !== 1) return "";
    studies.sort(function (a, b) {
      var ya = Number((a.match(/\d{4}[a-z]?\s*$/) || [0])[0].toString().slice(0,4));
      var yb = Number((b.match(/\d{4}[a-z]?\s*$/) || [0])[0].toString().slice(0,4));
      return ya-yb;
    });
    var lo = Math.min.apply(null, numeric.map(function(x){return x.p.start;}));
    var hi = Math.max.apply(null, numeric.map(function(x){return x.p.end;}));
    var result = rangePhrase(lo, hi, false);
    if (lo !== hi) result = "about " + result;
    if (probabilities[0]) result += " (" + probabilities[0] + ")";
    result += " across " + numberWord(studies.length) + (other.length ? " studies with numerical estimates" : " studies") +
      " (" + studies.map(shortCitation).join(", ") + ")";
    other.forEach(function(it) {
      var c=citationOf(it.c,ix);
      result += "; " + c + (it.r.estimate ? ", " + it.r.estimate : "");
    });
    return result;
  }

  var PREFERRED_EST = { "WKL-C01": "3670–3635 or 3575–3545 BC", "GHY-C01": "2490–2360 BC", "FLG-C01": "3315–3130 BC", "MMR-C02": "2470–2405 BC", "WSM-C07": "3490–3390 BC" };
  var PREFERRED_LABEL = { "WKL-C01": "building of the long barrow", "GHY-C01": "building of the palisaded enclosure", "FLG-C01": "building of the enclosure", "MMR-C02": "building of the henge", "WSM-C07": "building of Wayland's Smithy II" };

  function cleanRange(r) {
    var t = String(r || "").replace(/\s*\([^)]*\)/g, "").split(";")[0].trim();
    t = t.replace(/(\d)\s*-\s*(\d)/g, "$1–$2").replace(/\s*cal\.?\s*/i, " ").replace(/\bbc\b/i, "BC").replace(/\s+/g, " ").trim();
    return t;
  }

  function watchFor(site, dates, allDates, claims, ix, stats, coloured) {
    var bits = [];
    /* commonest caveat, counted once per date, using exactly the dates counted as usable with care */
    var catDates = {}, cavDates = {};
    var usable = {};
    coloured.forEach(function (p) { if (!p.aside && p.bucket === "Usable with a caveat") usable[p.lab] = true; });
    dates.forEach(function (d) {
      if (!usable[d.lab_code]) return;
      cavDates[d.lab_code] = true;
      (ix.pairingsByLab[d.lab_code] || []).forEach(function (p) {
        if (p.final_verdict !== "Usable with a caveat") return;
        var c = caveatCategory(p.reasoning);
        if (c === "other") return;
        (catDates[c] = catDates[c] || {})[d.lab_code] = true;
      });
    });
    var nCav = Object.keys(cavDates).length;
    var best = null;
    Object.keys(catDates).forEach(function (c) {
      var k = Object.keys(catDates[c]).length;
      if (!best || k > best.k) best = { c: c, k: k };
    });
    if (best && best.k >= 3 && best.k / nCav >= 0.3) {
      stats.caveat = { category: best.c, count: best.k, total: nCav, labs: Object.keys(catDates[best.c]) };
      bits.push("Common caveat (" + best.k + " of " + nCav + " usable with care): " + CAVEAT_PHRASE[best.c] + ".");
    }
    var conflicts = dates.filter(function (d) { return d.measurement_certainty === "Published values conflict"; }).length;
    var second = dates.filter(function (d) { return d.measurement_certainty === "Known second-hand or compilation only"; }).length;
    if (conflicts) bits.push(cap(plural(conflicts, "date has", "dates have")) + " conflicting published values.");
    if (second) bits.push(cap(plural(second, "date is", "dates are")) + " known only from a second-hand source.");
    var older = allDates.filter(function (d) { return relation(d) === REL_OLDER; }).length;
    if (older) bits.push(cap(plural(older, "date is", "dates are")) + " on older material found in a later feature.");
    var cross = 0;
    allDates.forEach(function (d) {
      (ix.pairingsByLab[d.lab_code] || []).forEach(function (p) { var c = ix.claimById[p.claim_id]; if (c && c.site_id !== d.site_id) cross++; });
    });
    claims.forEach(function (c) {
      if (c.site_id !== site.site_id) return;
      (ix.pairingsByClaim[c.claim_id] || []).forEach(function (p) { var d = ix.dateByLab[p.lab_code]; if (d && d.site_id !== site.site_id) cross++; });
    });
    if (cross) bits.push("Some assessments link dates and claims recorded under different sites.");
    stats.watch_counts = { conflicts: conflicts, second: second, older: older, cross: cross };
    return bits.join(" ");
  }

  function chartRange(summary, showAll) {
    var pts = summary.chart.filter(function (p) { return p.median !== null; });
    if (!pts.length) return { min: 0, max: 0, pts: pts, drawn: [], earlier: [], later: [] };
    var main = pts.filter(function (p) { return !p.aside; });
    var use = main.length ? main : pts;
    var min, max;
    if (showAll) {
      min = Math.min.apply(null, pts.map(function (p) { return p.median; }));
      max = Math.max.apply(null, pts.map(function (p) { return p.median; }));
    } else {
      var ms = use.map(function (p) { return p.median; }).sort(function (a, b) { return a - b; });
      var n = ms.length, i = 0, j = n - 1;
      if (n >= 8) {
        /* Start with the central 80% and include nearby dates unless a large gap separates them. */
        var trim = Math.floor(n * 0.1);
        i = trim; j = n - 1 - trim;
        var gap = Math.max(400, (ms[j] - ms[i]) * 0.25);
        var coreLo = ms[i], coreHi = ms[j], reach = Math.max(500, (coreHi - coreLo) * 0.45);
        while (i > 0 && ms[i] - ms[i - 1] <= gap && coreLo - ms[i - 1] <= reach) i--;
        while (j < n - 1 && ms[j + 1] - ms[j] <= gap && ms[j + 1] - coreHi <= reach) j++;
      } else if (n >= 4) {
        /* Small sites retain their dates unless one end is separated by a very large gap. */
        while (j - i >= 2 && ms[i + 1] - ms[i] >= 1500) i++;
        while (j - i >= 2 && ms[j] - ms[j - 1] >= 1500) j--;
      }
      min = ms[i]; max = ms[j];
    }
    /* When very few different midpoints are plotted, include their calibrated ranges. */
    if (new Set(use.filter(function (p) { return p.median >= min && p.median <= max; }).map(function (p) { return p.median; })).size <= 3) {
      var centreLo = min, centreHi = max;
      (showAll ? pts : use).forEach(function (p) {
        if (p.median >= centreLo && p.median <= centreHi) {
          if (p.start !== null) min = Math.min(min, p.start);
          if (p.end !== null) max = Math.max(max, p.end);
        }
      });
      if (min === max) { min -= 50; max += 50; }
    }
    var pad = Math.max(20, (max - min) * 0.04);
    min -= pad; max += pad;
    return {
      min: min, max: max, pad: pad, pts: pts,
      drawn: pts.filter(function (p) { return p.median >= min && p.median <= max; }),
      earlier: pts.filter(function (p) { return p.median < min; }),
      later: pts.filter(function (p) { return p.median > max; })
    };
  }

  function chartSvg(summary, showAll, width) {
    var R = chartRange(summary, showAll);
    if (!R.pts.length) return "";
    var min = R.min, max = R.max;
    var W = width ? Math.max(220, Math.round(width)) : 640;
    var narrow = W < 500;
    var lanes = R.drawn.length <= 3 ? 1 : (R.drawn.length <= 12 ? 3 : 5);
    var gapY = narrow ? 20 : 16;
    var top = 14, left = 10, right = 10;
    var axis = top + lanes * gapY + 2;
    var H = Math.max(narrow ? 150 : 110, axis + 32);
    var font = narrow ? 12 : 13;
    function x(y) { return left + (y - min) / (max - min) * (W - left - right); }
    var colours = { sound: "#2f6f4e", caveat: "#b8860b", unknown: "#6b7280", unreliable: "#9b3a2f", unassessed: "#c4b8a5" };

    /* Place each date in the first lane with room, reducing overlap. */
    var last = [];
    for (var k = 0; k < lanes; k++) last.push(-Infinity);
    var marks = R.drawn.slice().sort(function (a, b) { return a.median - b.median; }).map(function (p) {
      var xx = x(p.median), lane = 0;
      for (var k = 0; k < lanes; k++) {
        if (xx - last[k] >= 10) { lane = k; break; }
        if (last[k] < last[lane]) lane = k;
      }
      last[lane] = xx;
      var cy = top + lane * gapY;
      var cls = VERDICT_CLASS[p.bucket] || "unassessed";
      var hollow = p.aside || p.relation === REL_OLDER;
      var style = hollow ? 'fill="#fff" stroke="' + colours[cls] + '" stroke-width="1.8"' : 'fill="' + colours[cls] + '"';
      if (p.relation === REL_ACTIVITY) style = 'fill="' + colours[cls] + '" opacity="0.45"';
      return '<circle data-lab="' + escXml(p.lab) + '" data-year="' + p.median + '" cx="' + xx.toFixed(1) + '" cy="' + cy + '" r="' + (narrow ? 4.3 : 4.2) + '" ' + style + '><title>' +
        escXml(p.lab + ": " + (p.limitedFinding ? LIMITED_LABEL : p.bucket) + ", midpoint " + yearPhrase(p.median, false) + (p.relation ? ". " + p.relation : "")) + "</title></circle>";
    }).join("");
    var tickYears = narrow && W < 280 ? [min + R.pad, max - R.pad] : [min + R.pad, (min + max) / 2, max - R.pad];
    var ticks = tickYears.map(function (y, i, arr) {
      var anchor = i === 0 ? "start" : (i === arr.length - 1 ? "end" : "middle");
      var xx = i === 0 ? 2 : (i === arr.length - 1 ? W - 2 : x(y));
      return '<text x="' + xx.toFixed(1) + '" y="' + (axis + 22) + '" text-anchor="' + anchor + '" font-size="' + font + '" fill="#444">' + escXml(yearPhrase(Math.round(y), true)) + "</text>";
    }).join("");
    return '<svg class="summary-chart" viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '" data-min="' + min + '" data-max="' + max + '" role="group" aria-label="' + escXml(chartAlt(summary, showAll)) + '">' +
      '<line x1="' + left + '" y1="' + axis + '" x2="' + (W - right) + '" y2="' + axis + '" stroke="#bbb"/>' +
      marks + ticks + "</svg>";
  }

  function chartOmittedHtml(summary, showAll) {
    var R = chartRange(summary, showAll);
    if (!R.earlier.length && !R.later.length) return "";
    var e = R.earlier.length, l = R.later.length;
    return '<div class="summary-chart-omitted">' +
      '<span class="summary-earlier"' + (e ? "" : ' hidden') + '>' + (e ? "&larr; " + plural(e, "earlier date", "earlier dates") + " not shown" : "") + "</span>" +
      '<span class="summary-later"' + (l ? "" : ' hidden') + '>' + (l ? plural(l, "later date", "later dates") + " not shown &rarr;" : "") + "</span></div>";
  }

  function chartAlt(summary, showAll) {
    var R = chartRange(summary, showAll);
    var pts = R.drawn;
    if (!R.pts.length) return "No chart: no date here has a calendar midpoint.";
    var order = ["Sound", "Usable with a caveat", "Cannot tell", "Not reliable for this claim", "Not assessed"];
    var bits = [];
    order.forEach(function (k) {
      var n = pts.filter(function (p) { return p.bucket === k && !p.limitedFinding; }).length;
      if (n) bits.push(n + " " + (k === "Sound" ? "sound" : k === "Usable with a caveat" ? "usable with care" : k === "Cannot tell" ? "unsettled" : k === "Not reliable for this claim" ? "not reliable" : "not assessed"));
    });
    var limitedPts = pts.filter(function (p) { return p.limitedFinding; }).length;

    var missing = summary.chart.length - R.pts.length;
    var hollow = pts.filter(function (p) { return p.aside || p.relation === REL_OLDER; }).length;
    var lead = pts.length === summary.chart.length ?
      (pts.length === 1 ? "The chart shows the one recorded date" : "The chart shows all " + pts.length + " dates") :
      "The chart shows " + pts.length + " of the " + summary.chart.length + " dates";
    if (pts.length === 1 && summary.chart.length === 1)
      return "The chart shows the one recorded date at this site, placed at its midpoint and coloured by its best assessment: " + bits[0].replace(/^1 /, "") + ".";
    return lead + " at this site, placing each at its midpoint and colouring it by its best assessment: " + bits.join(", ") + "." +
      (limitedPts ? " " + limitedPts + (limitedPts === 1 ? " is " + LIMITED_LABEL : " are " + LIMITED_PLURAL) + "." : "") +
      (hollow ? " Hollow circles are later material in older features, older material in later features, or withdrawn measurements." : "") +
      (missing ? " " + plural(missing, "date has", "dates have") + " no calendar midpoint and " + (missing === 1 ? "is" : "are") + " not plotted." : "");
  }

  function relationLabel(d) {
    var r = d.sample_relation || "";
    if (r === REL_ACTIVITY) return "Genuine later activity";
    if (r === REL_WITHDRAWN) return "Withdrawn measurement, not used";
    if (r !== REL_LATER && r !== REL_OLDER) return "";
    var later = r === REL_LATER;
    var general = later ? "Later material that got into this older feature, so it doesn't date the feature" :
      "Older material found in this later feature, so it doesn't date the feature";
    var feature = recordedFeature(String(d.context_description || ""));
    if (!feature) return general;
    var material = plainMaterial(d);
    if (later) return "Found in " + feature.where + ", but the " + material + " is later and doesn't date " + feature.object;
    return "Found in " + feature.where + ", but the " + material + " is older and doesn't date " + feature.object;
  }

  /* Name a feature only when the recorded context identifies it unambiguously. */
  function recordedFeature(c) {
    var m;
    function stone(n) { return { where: "the socket of Stone " + n, object: "the stone" }; }
    if ((m = c.match(/^Socket for Stone (\d+[a-z]?)\b/i))) return stone(m[1]);
    if ((m = c.match(/^(?:Sarsen Circle |Ash layer in )?Stonehole (\d+|F\d+)(?:\s+(?:upper fill|among packing stones|context \d+|of the outer stone circle)\b|\.?$)/i)))
      return { where: "stonehole " + m[1], object: "the stone" };
    if ((m = c.match(/(?:^|:\s*)(?:F\d+,\s*)?stonehole of stone (\d+[a-z]?)\b/i)))
      return { where: "the stonehole of Stone " + m[1], object: "the stone" };
    if ((m = c.match(/^Q Hole \((F\d+)\)/i))) return { where: "the Q Hole (" + m[1] + ")", object: "the Q Hole" };
    if ((m = c.match(/^Ditch fill C(\d+) \(\d+\)\.?$/i))) return { where: "the fill of ditch context C" + m[1], object: "the ditch" };
    if ((m = c.match(/^(?:Grooved Ware )?Pit (\d+)\s*\(\d+\)/i))) return { where: "pit " + m[1], object: "the pit" };
    if ((m = c.match(/^Ditch cut (\d+)\s*\(\d+\)/i))) return { where: "ditch cut " + m[1], object: "the ditch" };
    if ((m = c.match(/^Carbonised grain from charcoal-rich layer \(\d+\), the primary fill of pit (\d+)\.?$/i))) return { where: "pit " + m[1], object: "the pit" };
    if ((m = c.match(/^Context \[\d+\], fill of a very shallow pit \[(\d+)\]/i))) return { where: "pit " + m[1], object: "the pit" };
    if ((m = c.match(/(?:^Soil fill of )segment (\d+) of enclosure ditch (\d+)\.?$/i))) return { where: "segment " + m[1] + " of enclosure ditch " + m[2], object: "the ditch" };
    if (/^Stabilisation horizon above initial chalk rubble fill in segment (\d+) of enclosure ditch (\d+)\.?$/i.test(c)) {
      m = c.match(/segment (\d+) of enclosure ditch (\d+)/i);
      return { where: "segment " + m[1] + " of enclosure ditch " + m[2], object: "the ditch" };
    }
    if ((m = c.match(/from a clay upper fill \(\d+\) of a large pit \((\d+)\)/i))) return { where: "pit " + m[1], object: "the pit" };
    if (/^Context \[585\], buried soil(?: layer)?\.?$/i.test(c)) return { where: "the buried soil (context 585)", object: "that layer" };
    if ((m = c.match(/^Context \[1394\], midden (?:deposit )?over (?:abandoned )?house (\d+)/i))) return { where: "the midden over house " + m[1], object: "the midden" };
    /* Nearby features and broadly described areas remain general. */
    return null;
  }

  function plainMaterial(d) {
    var m = String(d.material || ""), sp = String(d.species || "");
    if (/charcoal/i.test(m) && !/charcoal-rich/i.test(m)) {
      if (/Ilex/i.test(m + " " + sp)) return "holly charcoal";
      if (/Quercus/i.test(m + " " + sp)) return "oak charcoal";
      if (/Pinus/i.test(m + " " + sp)) return "pine charcoal";
      return "charcoal";
    }
    if (/grape pip/i.test(m)) return "grape pip";
    if (/barley|hordeum/i.test(m)) return "barley grain";
    if (/wheat|triticum/i.test(m)) return "wheat grain";
    if (/cereal/i.test(m + " " + sp) && /grain/i.test(m)) return "cereal grain";
    if (/\bgrain\b/i.test(m)) return "grain";
    if (/human/i.test(m) || /human/i.test(d.material_group || "")) return /dentine|tooth/i.test(m) ? "human tooth" : "human bone";
    if (/antler/i.test(m)) return "antler";
    if (/bone|metacarpal/i.test(m)) return "animal bone";
    return "sample";
  }

  function escXml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  var api = { limitedFinding: limitedFinding, LIMITED_LABEL: LIMITED_LABEL, classifyDate: classifyDate, checkSummary: checkSummary, chartRange: chartRange, chartOmittedHtml: chartOmittedHtml, relationLabel: relationLabel, buildIndex: buildIndex, summariseSite: summariseSite, chartSvg: chartSvg, chartAlt: chartAlt, siteClaims: siteClaims, caveatCategory: caveatCategory, REL: { later: REL_LATER, older: REL_OLDER, activity: REL_ACTIVITY, withdrawn: REL_WITHDRAWN } };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.WessexSiteSummary = api;
})(typeof window !== "undefined" ? window : globalThis);

/* Wessex Neolithic Dates — Static Interactive Catalogue */
(function () {
  "use strict";

  const META = window.WESSEX_META || { counts: {}, measurement_certainty: {}, verdict_counts: {}, check_counts: {} };
  const SITES = window.WESSEX_SITES || [];
  const SOURCES = window.WESSEX_SOURCES || [];
  const CLAIMS = window.WESSEX_CLAIMS || [];
  const DATES = window.WESSEX_DATES || [];

  const siteById = new Map(SITES.map(s => [s.site_id, s]));
  const sourceById = new Map(SOURCES.map(s => [s.source_id, s]));
  const claimById = new Map(CLAIMS.map(c => [c.claim_id, c]));
  const dateByLab = new Map(DATES.map(d => [d.lab_code, d]));

  // Citation auto-linker map (longest short_citation first)
  const shortCiteToId = new Map();
  for (const s of SOURCES) {
    if (s.short_citation && !shortCiteToId.has(s.short_citation)) {
      shortCiteToId.set(s.short_citation, s.source_id);
    }
  }
  const citeKeys = Array.from(shortCiteToId.keys()).filter(k => k.length >= 6).sort((a, b) => b.length - a.length);
  const citeRegex = citeKeys.length
    ? new RegExp("(" + citeKeys.map(k => k.replace(/[.*+?^$()|[\]\\]/g, "\\$&")).join("|") + ")", "g")
    : null;

  // Lazy-loaded pairings store
  let PAIRINGS = window.WESSEX_PAIRINGS || null;
  let pairingsByLab = null;
  let pairingsByClaim = null;
  let pairingsPromise = null;

  function indexPairings() {
    pairingsByLab = new Map();
    pairingsByClaim = new Map();
    for (const p of PAIRINGS) {
      if (!pairingsByLab.has(p.lab_code)) pairingsByLab.set(p.lab_code, []);
      pairingsByLab.get(p.lab_code).push(p);
      if (!pairingsByClaim.has(p.claim_id)) pairingsByClaim.set(p.claim_id, []);
      pairingsByClaim.get(p.claim_id).push(p);
    }
  }

  function ensurePairingsLoaded() {
    if (PAIRINGS) {
      if (!pairingsByLab) indexPairings();
      return Promise.resolve(PAIRINGS);
    }
    if (pairingsPromise) return pairingsPromise;
    pairingsPromise = new Promise((resolve, reject) => {
      const sc = document.createElement("script");
      sc.src = "data/pairings.js";
      sc.async = true;
      sc.onload = () => {
        PAIRINGS = window.WESSEX_PAIRINGS || [];
        indexPairings();
        resolve(PAIRINGS);
      };
      sc.onerror = () => reject(new Error("Could not load data/pairings.js"));
      document.head.appendChild(sc);
    });
    return pairingsPromise;
  }

  // ==================== HELPERS ====================
  function esc(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function linkCitations(text) {
    if (!text) return "";
    const safe = esc(text);
    if (!citeRegex) return safe;
    return safe.replace(citeRegex, (match) => {
      const sid = shortCiteToId.get(match);
      if (!sid) return match;
      return '<button type="button" class="cite-link" data-source-id="' + esc(sid) + '">' + match + "</button>";
    });
  }

  function linkSiteNotes(text) {
    return String(text || "").split(/(https?:\/\/[^\s<>"]+)/g).map((part, i) => {
      if (i % 2 === 0) return linkCitations(part);
      const m = part.match(/^(.*?)([.,;:)]*)$/);
      return '<a href="' + esc(m[1]) + '" target="_blank" rel="noopener">' + esc(m[1]) + '</a>' + esc(m[2]);
    }).join("");
  }
  function fmtYear(y) {
    if (y === "" || y === null || y === undefined || isNaN(Number(y))) return "";
    const n = Math.round(Number(y));
    return n < 0 ? Math.abs(n) + " BC" : n === 0 ? "1 BC" : "AD " + n;
  }

  function certaintyBadge(label) {
    const map = {
      "Read in full-text source": ["badge-sage", "&#10003;", "Read in full-text source"],
      "Misprint resolved": ["badge-bronze", "&#9998;", "Misprint resolved"],
      "Published values conflict": ["badge-rust", "&#9888;", "Published values conflict"],
      "Known second-hand or compilation only": ["badge-slate", "&#9678;", "Second-hand / compilation"],
      "Incomplete or open-ended": ["badge-stone", "&#9676;", "Incomplete or open-ended"],
    };
    const [cls, icon, shortText] = map[label] || ["badge-stone", "&#9676;", label || "Unknown"];
    return '<span class="badge ' + cls + '" title="' + esc(label) + '"><span aria-hidden="true">' + icon + "</span> " + esc(shortText) + "</span>";
  }

  function certaintyExplanation(label) {
    switch (label) {
      case "Read in full-text source":
        return "Transcribed from the full text of the cited publication rather than an abstract or database compilation. It does not mean every original laboratory certificate was independently re-checked.";
      case "Misprint resolved":
        return "One publication or database misprinted the age, error, or laboratory code, but the primary literature and calibrated range establish the intended value.";
      case "Published values conflict":
        return "Two or more published sources disagree on the uncalibrated age, error, or laboratory-code identity, and the disagreement remains unresolved here.";
      case "Known second-hand or compilation only":
        return "Known only from an abstract, snippet, secondary citation, or aggregator database; the full primary report has not been read.";
      default:
        return "Failed measurement, missing error term, modern post-bomb result, or open-ended minimum age (such as >47,000 BP).";
    }
  }

  function verdictBadge(v) {
    const map = {
      "Sound": ["badge-sage", "&#9679;", "Sound"],
      "Usable with a caveat": ["badge-bronze", "&#9680;", "Usable with a caveat"],
      "Not reliable for this claim": ["badge-rust", "&#10005;", "Not reliable"],
      "Cannot tell": ["badge-slate", "?", "Cannot tell"],
    };
    const [cls, icon, shortText] = map[v] || ["badge-stone", "&#9676;", v || "Not yet assessed"];
    return '<span class="badge ' + cls + '" title="' + esc(v) + '"><span aria-hidden="true">' + icon + "</span> " + esc(shortText) + "</span>";
  }

  function checkBadge(c) {
    const label = c || "Not in the check";
    let cls = "badge-stone", icon = "&#9675;";
    if (label === "Checked and agreed") { cls = "badge-sage"; icon = "&#10003;"; }
    else if (label === "Checkers differed, changed") { cls = "badge-bronze"; icon = "&#8646;"; }
    else if (label === "Checkers differed, kept") { cls = "badge-bronze"; icon = "&#8646;"; }
    return '<span class="badge ' + cls + '" title="Independent check: ' + esc(label) + '"><span aria-hidden="true">' + icon + "</span> " + esc(label) + "</span>";
  }

  function modelBadge(m) {
    const label = m || "Not known";
    return '<span class="badge badge-model" title="Whether the claim relies on a statistical model">Model: ' + esc(label) + "</span>";
  }

  function hasLabel(list, want) {
    return String(list || "").split(";").map(x => x.trim()).includes(want);
  }

  // ==================== STATE ====================
  const state = {
    view: "explore",
    prevView: "explore",
    activeSiteId: null,
    activeSourceId: null,
    unsureTab: "conflicts",
    unsurePage: 1,
    search: "",
    county: "",
    period: "",
    material: "",
    method: "",
    certainty: "",
    verdict: "",
    check: "",
    model: "",
    site: "",
    timelineSpan: "neolithic", // neolithic (4000-2200 BC) | early | middle | late | beaker | all
    winStart: -4000, // negative BC; the opening view is the 4000–2200 BC window shown by the lit button
    winEnd: -2200,
    sortCol: "median_year",
    sortDir: 1,
    page: 1,
    pageSize: 50,
    mapLayer: "map",
    playing: false,
    playTimer: null,
  };

  let filteredDates = DATES.slice();
  let leafletMap = null;
  let currentTileLayer = null;
  let markerLayer = null;
  let tileErrorCount = 0;

  // ==================== GB RELIEF & MAP LAYERS ====================
  const GB_BASE = "https://timdaw37.github.io/gb-relief/tiles/";
  const GB_ATTR = 'Relief: <a href="https://timdaw37.github.io/gb-relief/" target="_blank" rel="noopener">GB Relief</a> (Tim Daw, CC BY 4.0) from EA/WG/SG LiDAR (OGL), GEM-15 &copy; Google (CC BY 4.0), EMODnet Bathymetry 2024, OS Open Zoomstack &copy; Crown copyright 2026';
  const GB_GEOL = '; geology: BGS Geology 625k &copy; UKRI (OGL)';
  const GB_BOUNDS = [[49.4, -10.5], [61.4, 4.5]];

  // OpenFreeMap place-name map (MapLibre GL inside Leaflet). Map data from OpenStreetMap.
  const OFM_STYLE = "https://tiles.openfreemap.org/styles/positron";
  const OFM_ATTR = '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
  let glLayer = null;
  let glWatch = null;
  let glReady = false;
  let glFailed = false;

  function webglAvailable() {
    try {
      const c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
    } catch (e) {
      return false;
    }
  }

  function setFooterCredits(layerName) {
    const relief = layerName === "relief" || layerName === "grey" || layerName === "geology";
    const cm = document.getElementById("credit-map");
    const cr = document.getElementById("credit-relief");
    if (cm) cm.hidden = layerName !== "map";
    if (cr) cr.hidden = !relief;
  }

  function clearGlWatch() {
    if (glWatch) { clearTimeout(glWatch); glWatch = null; }
  }

  function removeBaseLayers() {
    clearGlWatch();
    if (currentTileLayer && leafletMap) {
      leafletMap.removeLayer(currentTileLayer);
      currentTileLayer = null;
    }
    if (glLayer && leafletMap) {
      leafletMap.removeLayer(glLayer);
      glLayer = null;
    }
  }

  // Map -> Relief -> Schematic, each step at most once per failure chain.
  function fallBackFrom(layerName) {
    if (state.mapLayer !== layerName) return;
    if (layerName === "map") {
      switchMapLayer("relief");
    } else if (layerName !== "offline") {
      switchMapLayer("offline");
    }
  }

  function initMap() {
    if (typeof window.L === "undefined") {
      switchMapLayer("offline");
      return;
    }
    leafletMap = L.map("wessex-map", {
      center: [51.22, -1.92],
      zoom: 9,
      minZoom: 6,
      maxZoom: 16,
      scrollWheelZoom: false,
    });
    markerLayer = L.layerGroup().addTo(leafletMap);
    switchMapLayer("map");
  }

  function tunePlaceLabels(gl) {
    // Leaflet zoom 9 is MapLibre zoom 8, so bring village names forward to the opening view.
    try {
      if (gl.getLayer("label_village")) gl.setLayerZoomRange("label_village", 7, 24);
    } catch (e) { /* style without that layer */ }
  }

  function addPlaceMap() {
    if (typeof L.maplibreGL !== "function" || typeof window.maplibregl === "undefined" || !webglAvailable()) {
      glFailed = true;
      fallBackFrom("map");
      return;
    }
    glReady = false;
    try {
      glLayer = L.maplibreGL({
        style: OFM_STYLE,
        attributionControl: { customAttribution: OFM_ATTR },
        interactive: false,
      });
      glLayer.addTo(leafletMap);
    } catch (e) {
      glLayer = null;
      fallBackFrom("map");
      return;
    }
    const gl = glLayer.getMaplibreMap();
    const layerRef = glLayer;
    gl.on("style.load", () => { if (glLayer === layerRef) tunePlaceLabels(gl); });
    gl.on("load", () => {
      if (glLayer !== layerRef) return;
      glReady = true;
      clearGlWatch();
      tunePlaceLabels(gl);
    });
    gl.on("error", (ev) => {
      if (glLayer !== layerRef || glReady) return;
      const msg = ev && ev.error && ev.error.message ? String(ev.error.message) : "";
      // A failed style or missing WebGL context means the place map cannot be drawn.
      if (!gl.isStyleLoaded || !gl.isStyleLoaded() || /style|webgl|context/i.test(msg)) {
        fallBackFrom("map");
      }
    });
    glWatch = setTimeout(() => {
      if (glLayer === layerRef && !glReady && state.mapLayer === "map") fallBackFrom("map");
    }, 12000);
  }

  function switchMapLayer(layerName) {
    state.mapLayer = layerName;
    document.querySelectorAll(".layer-btn").forEach(b => {
      b.classList.toggle("is-active", b.dataset.layer === layerName);
    });
    setFooterCredits(layerName);
    const host = document.getElementById("wessex-map");
    const off = document.getElementById("offline-map");
    if (layerName === "offline" || !leafletMap) {
      if (leafletMap) removeBaseLayers();
      host.hidden = true;
      off.hidden = false;
      renderOfflineMap();
      return;
    }
    host.hidden = false;
    off.hidden = true;
    removeBaseLayers();
    tileErrorCount = 0;
    if (layerName === "map" && glFailed) {
      fallBackFrom("map");
      return;
    }
    if (layerName === "map") {
      addPlaceMap();
      if (state.mapLayer !== "map") return;
    } else {
      currentTileLayer = L.tileLayer(GB_BASE + layerName + "/{z}/{x}/{y}.webp", {
        minZoom: 5,
        maxNativeZoom: 11,
        maxZoom: 18,
        bounds: GB_BOUNDS,
        attribution: GB_ATTR + (layerName === "geology" ? GB_GEOL : ""),
      });
      currentTileLayer.on("tileerror", () => {
        tileErrorCount++;
        if (tileErrorCount >= 4) fallBackFrom(layerName);
      });
      currentTileLayer.addTo(leafletMap);
    }
    setTimeout(() => { if (leafletMap) leafletMap.invalidateSize(); }, 60);
    renderMapMarkers();
  }

  function dateInWindow(d) {
    if (state.winStart === null || state.winEnd === null) return true;
    const s = d.start_year !== undefined && d.start_year !== "" ? Number(d.start_year) : (d.median_year !== "" && d.median_year !== undefined ? Number(d.median_year) : null);
    const e = d.end_year !== undefined && d.end_year !== "" ? Number(d.end_year) : s;
    if (s === null) return false;
    return e >= state.winStart && s <= state.winEnd;
  }

  function computeSiteMapStats() {
    // Base counts from non-window filters so inactive sites remain visible in soft flint
    const baseBySite = new Map();
    const activeBySite = new Map();
    for (const d of getDatesIgnoringWindow()) {
      baseBySite.set(d.site_id, (baseBySite.get(d.site_id) || 0) + 1);
      if (dateInWindow(d)) {
        activeBySite.set(d.site_id, (activeBySite.get(d.site_id) || 0) + 1);
      }
    }
    return { baseBySite, activeBySite };
  }

  function undatedMapSites() {
    if (!state.showUndated) return [];
    if (state.period || state.material || state.method || state.certainty || state.verdict || state.check || state.model) return [];
    const q = state.search.trim().toLowerCase();
    return SITES.filter(s => {
      if (!s.lat || !s.lon || Number(s.date_count) > 0) return false;
      if (state.county && countyGroup(s.county) !== state.county) return false;
      if (state.site && s.site_id !== state.site) return false;
      if (q) {
        const text = [s.site_id, s.site_name, s.other_names, s.county, s.os_grid_ref, s.her_number].join(" ");
        const cm = getSearchMatches(q).claims.some(c => c.site_id === s.site_id || (c.site_id === "WFD-WILSFORD_DOWN_FARGO" && relatedSites(s).some(x => x.site_id === c.site_id)));
        if (!searchMatches(text, q) && !cm) return false;
      }
      return true;
    });
  }
  function coordinateKey(s) { return Number(s.lat).toFixed(5) + "," + Number(s.lon).toFixed(5); }
  function sharedSites(s, visible) {
    const k = coordinateKey(s);
    return visible.filter(x => coordinateKey(x) === k);
  }

  function renderMapMarkers() {
    const { baseBySite, activeBySite } = computeSiteMapStats();
    const hasWindow = state.winStart !== null && state.winEnd !== null;
    let activeMapped = 0;
    let totalMapped = 0;
    for (const s of SITES) {
      if (!s.lat || !s.lon) continue;
      if (baseBySite.get(s.site_id)) totalMapped++;
      if (activeBySite.get(s.site_id)) activeMapped++;
    }
    const statusEl = document.getElementById("map-status-text");
    if (statusEl) {
      statusEl.textContent = hasWindow
        ? activeMapped + " active mapped sites (" + filteredDates.length.toLocaleString() + " dates in " + fmtYear(state.winStart) + "–" + fmtYear(state.winEnd) + ")"
        : totalMapped + " mapped sites shown (" + filteredDates.length.toLocaleString() + " matching dates)";
    }

    const undated = undatedMapSites();
    if (statusEl && state.showUndated) statusEl.textContent += " · " + undated.length + " sites without dates";
    if (state.mapLayer === "offline" || !leafletMap || !markerLayer) {
      if (state.mapLayer === "offline") renderOfflineMap();
      return;
    }
    markerLayer.clearLayers();

    // Draw inactive sites first, active sites on top so they glow clearly
    const ordered = SITES.filter(s => s.lat && s.lon && baseBySite.get(s.site_id)).sort((a, b) => {
      const aa = activeBySite.get(a.site_id) ? 1 : 0;
      const ba = activeBySite.get(b.site_id) ? 1 : 0;
      return aa - ba || (activeBySite.get(b.site_id) || 0) - (activeBySite.get(a.site_id) || 0);
    });

    const visible = ordered.concat(undated);
    const drawn = new Set();
    for (const s of visible) {
      const group = sharedSites(s, visible);
      if (group.length > 1) {
        const k = coordinateKey(s);
        if (drawn.has(k)) continue;
        drawn.add(k);
        // Use the largest member so smaller markers cannot completely cover it.
        const pick = ordered.slice().reverse().filter(x => coordinateKey(x) === k);
        const biggest = group.reduce((best, x) => (baseBySite.get(x.site_id) || 0) > (baseBySite.get(best.site_id) || 0) ? x : best, group[0]);
        const n = baseBySite.get(biggest.site_id) || 0;
        const active = group.some(x => !hasWindow || activeBySite.get(x.site_id));
        const gm = L.circleMarker([Number(s.lat), Number(s.lon)], {
          radius: Math.max(7, Math.min(20, 5.5 + Math.sqrt(n) * 1.45)),
          fillColor: active ? "#964825" : "#8b908b", color: "#244f70", weight: 3, fillOpacity: 0.88
        });
        gm.siteIds = group.map(x => x.site_id);
        gm.bindTooltip("<strong>" + group.length + " sites at " + esc(s.os_grid_ref) + "</strong><br>" +
          group.map(x => esc(x.site_name)).join("<br>") + "<br><em>Click to choose a site</em>", { direction: "top", offset: [0, -4] });
        const box = document.createElement("div");
        const heading = document.createElement("strong");
        heading.textContent = group.length + " sites share this grid reference";
        box.appendChild(heading);
        const ul = document.createElement("ul");
        ul.style.paddingLeft = "18px";
        for (const x of group) {
          const li = document.createElement("li");
          const link = document.createElement("a");
          link.href = "#site/" + encodeURIComponent(x.site_id);
          link.textContent = x.site_name + " (" + (baseBySite.get(x.site_id) || 0) + " dates)";
          link.addEventListener("click", ev => { ev.preventDefault(); leafletMap.closePopup(); openSitePage(x.site_id); });
          li.appendChild(link); ul.appendChild(li);
        }
        box.appendChild(ul);
        gm.bindPopup(box);
        gm.addTo(markerLayer);
        continue;
      }
      if (!baseBySite.get(s.site_id)) {
        const um = L.circleMarker([Number(s.lat), Number(s.lon)], {
          radius: 6, fillColor: "#fcfaf5", color: "#244f70", weight: 2.2, fillOpacity: 0.95
        });
        um.siteIds = [s.site_id];
        um.bindTooltip("<strong>" + esc(s.site_name) + "</strong><br>" + esc(s.county || "") + " &middot; " + esc(s.os_grid_ref) +
          (s.coord_precision ? "<br>Precision: " + esc(s.coord_precision) : "") + "<br>No dates in the catalogue<br><em>Click to open site page</em>", { direction: "top", offset: [0, -4] });
        um.on("click", () => openSitePage(s.site_id));
        um.addTo(markerLayer);
        continue;
      }
      const actCount = activeBySite.get(s.site_id) || 0;
      const baseCount = baseBySite.get(s.site_id) || 0;
      const isActive = !hasWindow || actCount > 0;
      const r = Math.max(4.5, Math.min(18, 3.8 + Math.sqrt(isActive ? (actCount || baseCount) : baseCount) * 1.45));
      const m = L.circleMarker([Number(s.lat), Number(s.lon)], {
        radius: r,
        fillColor: isActive ? "#964825" : "#8b908b",
        color: isActive ? "#fcfaf5" : "#6a6f6a",
        weight: isActive ? 1.8 : 1,
        fillOpacity: isActive ? 0.88 : 0.35,
      });
      const tip = "<strong>" + esc(s.site_name) + "</strong><br>" +
        esc(s.county || "") + (s.os_grid_ref ? " &middot; " + esc(s.os_grid_ref) : "") + "<br>" +
        (s.coord_precision ? "Precision: " + esc(s.coord_precision) + "<br>" : "") +
        (hasWindow ? actCount + " dates in window (" + baseCount + " total)" : baseCount + " matching dates") +
        "<br><em>Click to open site page</em>";
      m.bindTooltip(tip, { direction: "top", offset: [0, -4] });
      m.siteIds = [s.site_id];
      m.on("click", () => openSitePage(s.site_id));
      m.addTo(markerLayer);
    }
  }

  function renderOfflineMap() {
    const host = document.getElementById("offline-map");
    if (!host) return;
    const { baseBySite, activeBySite } = computeSiteMapStats();
    const hasWindow = state.winStart !== null && state.winEnd !== null;
    const W = 900, H = 410;
    const minLon = -2.95, maxLon = -0.85, minLat = 50.55, maxLat = 51.78;
    const px = lon => ((lon - minLon) / (maxLon - minLon)) * (W - 60) + 30;
    const py = lat => H - (((lat - minLat) / (maxLat - minLat)) * (H - 50) + 25);

    const landmarks = [
      ["Marlborough Downs", 51.45, -1.82],
      ["Salisbury Plain", 51.23, -1.88],
      ["Cranborne Chase", 50.95, -2.02],
      ["Dorset Ridgeway", 50.69, -2.44],
      ["Hampshire Downs", 51.14, -1.32],
    ];

    let svg = '<svg viewBox="0 0 ' + W + " " + H + '" width="100%" height="100%" role="img" aria-label="Offline schematic map of Wessex sites">';
    svg += '<rect width="' + W + '" height="' + H + '" fill="#ebe5d8"/>';
    // Subtle schematic grid
    for (let lon = -2.5; lon <= -1.0; lon += 0.5) {
      const x = px(lon).toFixed(1);
      svg += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + H + '" stroke="#dcd4c3" stroke-width="1"/>';
    }
    for (let lat = 50.75; lat <= 51.75; lat += 0.25) {
      const y = py(lat).toFixed(1);
      svg += '<line x1="0" y1="' + y + '" x2="' + W + '" y2="' + y + '" stroke="#dcd4c3" stroke-width="1"/>';
    }
    // Schematic south coast line
    svg += '<path d="M 30 370 Q 170 355 290 385 T 550 365 T 870 380 L 870 410 L 30 410 Z" fill="#d4e0e6" opacity="0.75"/>';
    for (const [lbl, lat, lon] of landmarks) {
      svg += '<text x="' + px(lon).toFixed(1) + '" y="' + py(lat).toFixed(1) + '" text-anchor="middle" fill="#8b8374" font-size="11" font-style="italic" font-family="Newsreader, Georgia, serif">' + esc(lbl) + "</text>";
    }
    const offlineVisible = SITES.filter(s => s.lat && s.lon && baseBySite.get(s.site_id)).concat(undatedMapSites());
    const offlineDrawn = new Set();
    for (const s of offlineVisible) {
      const shared = sharedSites(s, offlineVisible);
      if (shared.length > 1) {
        const key = coordinateKey(s);
        if (offlineDrawn.has(key)) continue;
        offlineDrawn.add(key);
        svg += '<circle class="off-site-dot" data-site-id="' + esc(shared.map(x => x.site_id).join("|")) + '" cx="' + px(Number(s.lon)).toFixed(1) + '" cy="' + py(Number(s.lat)).toFixed(1) + '" r="7" fill="#964825" stroke="#244f70" stroke-width="3" style="cursor:pointer"><title>' + esc(shared.map(x => x.site_name).join(" / ")) + '</title></circle>';
        continue;
      }
      if (!baseBySite.get(s.site_id)) {
        svg += '<circle class="off-site-dot" data-site-id="' + esc(s.site_id) + '" cx="' + px(Number(s.lon)).toFixed(1) + '" cy="' + py(Number(s.lat)).toFixed(1) + '" r="5" fill="#fcfaf5" stroke="#244f70" stroke-width="2" style="cursor:pointer"><title>' + esc(s.site_name) + ' (no dates in the catalogue)</title></circle>';
        continue;
      }
      const act = activeBySite.get(s.site_id) || 0;
      const base = baseBySite.get(s.site_id) || 0;
      const isAct = !hasWindow || act > 0;
      const r = Math.max(4, Math.min(16, 3.5 + Math.sqrt(isAct ? (act || base) : base) * 1.4));
      svg += '<circle class="off-site-dot" data-site-id="' + esc(s.site_id) + '" cx="' + px(Number(s.lon)).toFixed(1) + '" cy="' + py(Number(s.lat)).toFixed(1) + '" r="' + r.toFixed(1) + '" fill="' + (isAct ? "#964825" : "#969a94") + '" fill-opacity="' + (isAct ? "0.86" : "0.35") + '" stroke="' + (isAct ? "#fcfaf5" : "#6a6f6a") + '" stroke-width="1.3" style="cursor:pointer"><title>' + esc(s.site_name) + " (" + (hasWindow ? act + " in window / " : "") + base + " dates)</title></circle>";
    }
    svg += '<text x="' + (W - 14) + '" y="22" text-anchor="end" fill="#5d635e" font-size="11" font-family="Source Sans 3, sans-serif">Offline schematic (Ordnance Survey positions)</text>';
    svg += "</svg>";
    host.innerHTML = svg;
    host.querySelectorAll(".off-site-dot").forEach(el => {
      el.addEventListener("click", () => {
        const ids = el.dataset.siteId.split("|");
        const chooser = document.getElementById("offline-site-chooser");
        if (ids.length === 1) { if (chooser) chooser.hidden = true; openSitePage(ids[0]); return; }
        chooser.innerHTML = "<p><strong>Sites sharing this grid reference</strong></p><ul>" + ids.map(id =>
          '<li><a href="#site/' + encodeURIComponent(id) + '">' + esc(siteById.get(id).site_name) + '</a></li>').join("") + "</ul>";
        chooser.hidden = false;
      });
    });
  }

  // ==================== SYNCHRONISED HORIZONTAL TIMELINE ====================
  const TIMELINE_BOUNDS = {
    neolithic: [-4100, -2100],
    early: [-4050, -3350],
    middle: [-3450, -2850],
    late: [-2950, -2400],
    beaker: [-2500, -2150],
    all: [-9500, 1200],
  };

  function renderTimeline() {
    const wrap = document.getElementById("timeline-svg-wrap");
    if (!wrap) return;
    const [minY, maxY] = TIMELINE_BOUNDS[state.timelineSpan] || TIMELINE_BOUNDS.neolithic;
    const W = 1200, H = 148, padL = 48, padR = 24, padT = 24, padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const xOf = yr => padL + ((yr - minY) / (maxY - minY)) * plotW;
    const yrOf = x => Math.round(minY + ((x - padL) / plotW) * (maxY - minY));

    const baseDates = getDatesIgnoringWindow();
    const bins = 90;
    const binW = (maxY - minY) / bins;
    const rcCounts = new Array(bins).fill(0);
    const timelineBins = {};
    const oslCounts = new Array(bins).fill(0);

    for (const d of baseDates) {
      if (d.median_year === "" || d.median_year === undefined) continue;
      const my = Number(d.median_year);
      if (my < minY || my > maxY) continue;
      const bi = Math.max(0, Math.min(bins - 1, Math.floor((my - minY) / binW)));
      (timelineBins[bi] = timelineBins[bi] || []).push(d.lab_code);
      if (d.dating_method === "Luminescence (OSL)") oslCounts[bi]++;
      else rcCounts[bi]++;
    }
    const maxCount = Math.max(1, ...rcCounts.map((c, i) => c + oslCounts[i]));

    const periods = [
      ["Early Neolithic", -4000, -3400, "#ede7d9"],
      ["Middle Neolithic", -3400, -2900, "#e7efe9"],
      ["Late Neolithic", -2900, -2450, "#f2e7dc"],
      ["Beaker", -2450, -2200, "#ebe4e8"],
    ];

    let svg = '<svg id="timeline-svg" viewBox="0 0 ' + W + " " + H + '" role="group" aria-label="Calibrated timeline of Wessex dates">';
    svg += '<rect x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" fill="#fcfaf5" stroke="#d8d0c1"/>';

    // Period bands
    for (const [name, pStart, pEnd, col] of periods) {
      const a = Math.max(minY, pStart), b = Math.min(maxY, pEnd);
      if (b <= a) continue;
      const x1 = xOf(a), x2 = xOf(b);
      svg += '<rect x="' + x1.toFixed(1) + '" y="' + padT + '" width="' + (x2 - x1).toFixed(1) + '" height="' + plotH + '" fill="' + col + '" opacity="0.65"/>';
      if (x2 - x1 > 70) {
        svg += '<text x="' + ((x1 + x2) / 2).toFixed(1) + '" y="' + (padT - 8) + '" text-anchor="middle" fill="#5d635e" font-size="11" font-weight="600" font-family="Source Sans 3, sans-serif">' + esc(name) + "</text>";
      }
    }

    // Density bars
    const barPx = plotW / bins;
    for (let i = 0; i < bins; i++) {
      const total = rcCounts[i] + oslCounts[i];
      if (!total) continue;
      const binMid = minY + (i + 0.5) * binW;
      const inWin = state.winStart === null || (binMid >= state.winStart && binMid <= state.winEnd);
      const rcH = (rcCounts[i] / maxCount) * (plotH - 12);
      const oslH = (oslCounts[i] / maxCount) * (plotH - 12);
      const bx = (padL + i * barPx + 0.5).toFixed(1);
      const bw = Math.max(1.5, barPx - 1.2).toFixed(1);
      if (rcH > 0) {
        svg += '<rect class="timeline-bar" data-bin="' + i + '" x="' + bx + '" y="' + (padT + plotH - rcH).toFixed(1) + '" width="' + bw + '" height="' + rcH.toFixed(1) + '" fill="' + (inWin ? "#1f5446" : "#b9bfb9") + '" rx="1"/>';
      }
      if (oslH > 0) {
        svg += '<rect class="timeline-bar" data-bin="' + i + '" x="' + bx + '" y="' + (padT + plotH - rcH - oslH).toFixed(1) + '" width="' + bw + '" height="' + oslH.toFixed(1) + '" fill="' + (inWin ? "#964825" : "#c7b9ae") + '" rx="1"/>';
      }
    }

    // Later material in older features, older material in later features, and withdrawn measurements: hollow marks along the top
    for (const d of baseDates) {
      if (!(relAside(d) || d.sample_relation === REL_OLDER)) continue;
      if (d.median_year === "" || d.median_year === undefined) continue;
      const my = Number(d.median_year);
      if (my < minY || my > maxY) continue;
      svg += '<circle class="timeline-aside" data-lab="' + esc(d.lab_code) + '" cx="' + xOf(my).toFixed(1) + '" cy="' + (padT + 6) + '" r="3.2" fill="#ffffff" stroke="#6b5b4b" stroke-width="1.6"><title>' + esc(d.lab_code + " (" + d.site_name + "): " + relShort(d)) + "</title></circle>";
    }

    // Axis ticks
    const step = (maxY - minY) > 4000 ? 1000 : (maxY - minY) > 1200 ? 200 : 100;
    const firstTick = Math.ceil(minY / step) * step;
    for (let yr = firstTick; yr <= maxY; yr += step) {
      const x = xOf(yr).toFixed(1);
      svg += '<line x1="' + x + '" y1="' + (padT + plotH) + '" x2="' + x + '" y2="' + (padT + plotH + 5) + '" stroke="#8c8577"/>';
      svg += '<text x="' + x + '" y="' + (padT + plotH + 19) + '" text-anchor="middle" fill="#484e4a" font-size="11" font-family="IBM Plex Mono, monospace">' + fmtYear(yr) + "</text>";
    }

    // Y-axis label
    svg += '<text x="' + (padL - 8) + '" y="' + (padT + 10) + '" text-anchor="end" fill="#6a6f6a" font-size="10" font-family="IBM Plex Mono, monospace">' + maxCount + "</text>";
    svg += '<text x="' + (padL - 8) + '" y="' + (padT + plotH) + '" text-anchor="end" fill="#6a6f6a" font-size="10" font-family="IBM Plex Mono, monospace">0</text>';

    // Active selection window overlay
    if (state.winStart !== null && state.winEnd !== null) {
      const sx1 = Math.max(padL, Math.min(padL + plotW, xOf(state.winStart)));
      const sx2 = Math.max(padL, Math.min(padL + plotW, xOf(state.winEnd)));
      svg += '<rect x="' + sx1.toFixed(1) + '" y="' + padT + '" width="' + Math.max(4, sx2 - sx1).toFixed(1) + '" height="' + plotH + '" fill="#964825" fill-opacity="0.16" stroke="#964825" stroke-width="2"/>';
    }
    svg += "</svg>";
    wrap.innerHTML = svg;

    // Drag to select time window. The chart is redrawn while dragging, so the
    // drag state lives outside this function and positions are read from the
    // current chart each time.
    const svgEl = document.getElementById("timeline-svg");
    for (const [bin, labs] of Object.entries(timelineBins)) {
      const i = Number(bin);
      const label = labs.length === 1 ? chartDateLabel(dateByLab.get(labs[0])) :
        labs.length + " dates, about " + fmtYear(minY + i * binW) + " to " + fmtYear(minY + (i + 1) * binW);
      svgEl.querySelectorAll('.timeline-bar[data-bin="' + bin + '"]').forEach((bar, j) => {
        bar.dataset.title = label;
        bar.setAttribute("aria-label", label);
        bar.setAttribute("role", "button");
        bar.setAttribute("aria-haspopup", "dialog");
        bar.setAttribute("tabindex", "-1");
        if (j > 0) { bar.removeAttribute("role"); bar.removeAttribute("tabindex"); bar.removeAttribute("aria-label"); }
        const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
        title.textContent = label;
        bar.appendChild(title);
      });
    }
    svgEl.querySelectorAll(".timeline-aside").forEach(el => {
      markChartDate(el, el.dataset.lab);
      el.setAttribute("tabindex", "-1");
    });
    const firstMark = svgEl.querySelector('.timeline-bar[tabindex], [data-chart-date]');
    if (firstMark) firstMark.setAttribute("tabindex", "0");
    svgEl.setAttribute("aria-label", "Calibrated timeline of Wessex dates. Use the arrow keys to move between dates.");
    let hint = document.getElementById("timeline-select-hint");
    if (!hint) {
      hint = document.createElement("p");
      hint.id = "timeline-select-hint";
      hint.className = "chart-select-hint";
      wrap.insertAdjacentElement("afterend", hint);
    }
    hint.textContent = "Select a dot to see that date. Select a bar with several dates to choose one from a list.";
    hint.hidden = !firstMark;
    wireDateChart(svgEl, timelineBins);
    if (!PAIRINGS) ensurePairingsLoaded().then(() => {
      refreshChartDateLabels();
      document.querySelectorAll("#timeline-svg .timeline-bar").forEach(bar => {
        const current = document.getElementById("timeline-svg");
        if (current === svgEl && (timelineBins[bar.dataset.bin] || []).length === 1) {
          const label = chartDateLabel(dateByLab.get(timelineBins[bar.dataset.bin][0]));
          bar.dataset.title = label;
          bar.setAttribute("aria-label", label);
          const title = bar.querySelector("title");
          if (title) title.textContent = label;
        }
      });
    }).catch(() => {});
    svgEl.addEventListener("pointerdown", ev => {
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      startTimelineDrag(ev, padL, plotW, W, yrOf);
    });
  }

  const timelineDrag = { active: false, startX: 0, padL: 0, plotW: 0, W: 1200, yrOf: null, moved: false };

  function timelineClientX(ev) {
    if (ev.touches && ev.touches.length) return ev.touches[0].clientX;
    if (ev.changedTouches && ev.changedTouches.length) return ev.changedTouches[0].clientX;
    return ev.clientX;
  }

  function timelineSvgX(ev) {
    const svg = document.getElementById("timeline-svg");
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return null;
    return ((timelineClientX(ev) - rect.left) / rect.width) * timelineDrag.W;
  }

  function startTimelineDrag(ev, padL, plotW, W, yrOf) {
    stopPlay();
    timelineDrag.padL = padL; timelineDrag.plotW = plotW; timelineDrag.W = W; timelineDrag.yrOf = yrOf;
    const sx = timelineSvgX(ev);
    if (sx === null || sx < padL || sx > padL + plotW) return;
    timelineDrag.active = true;
    timelineDrag.moved = false;
    timelineDrag.startX = sx;
    if (ev.cancelable) ev.preventDefault();
  }

  function moveTimelineDrag(ev) {
    if (!timelineDrag.active) return;
    const raw = timelineSvgX(ev);
    if (raw === null) return;
    const sx = Math.max(timelineDrag.padL, Math.min(timelineDrag.padL + timelineDrag.plotW, raw));
    const yrOf = timelineDrag.yrOf;
    const y1 = yrOf(Math.min(timelineDrag.startX, sx));
    const y2 = yrOf(Math.max(timelineDrag.startX, sx));
    if (Math.abs(y2 - y1) >= 20) {
      timelineDrag.moved = true;
      state.winStart = y1;
      state.winEnd = y2;
      updateTimelineLabel();
      applyFiltersAndRender(false);
    }
    if (ev.cancelable) ev.preventDefault();
  }

  function endTimelineDrag() {
    if (!timelineDrag.active) return;
    timelineDrag.active = false;
    if (timelineDrag.moved) applyFiltersAndRender(true);
  }

  let timelineDragWired = false;
  function wireTimelineDrag() {
    if (timelineDragWired) return;
    timelineDragWired = true;
    // Pointer events cover mouse, touch and pen. Touch moves stop arriving once
    // the browser treats the gesture as a scroll, so the chart uses touch-action: none.
    window.addEventListener("pointermove", moveTimelineDrag);
    window.addEventListener("pointerup", endTimelineDrag);
    window.addEventListener("pointercancel", endTimelineDrag);
  }

  function updateTimelineLabel() {
    const lbl = document.getElementById("timeline-window-label");
    const clr = document.getElementById("btn-clear-window");
    const presetWindow = state.timelineSpan === "neolithic" && state.winStart === -4000 && state.winEnd === -2200;
    if (state.winStart !== null && state.winEnd !== null && !presetWindow) {
      lbl.textContent = "Selected window: " + fmtYear(state.winStart) + " – " + fmtYear(state.winEnd);
      clr.hidden = false;
    } else if (presetWindow) {
      lbl.textContent = "4000–2200 BC (Neolithic & Chalcolithic)";
      clr.hidden = true;
    } else {
      const names = {
        neolithic: "4000–2200 BC (Neolithic & Chalcolithic)",
        early: "Early Neolithic (4000–3400 BC)",
        middle: "Middle Neolithic (3400–2900 BC)",
        late: "Late Neolithic (2900–2450 BC)",
        beaker: "Chalcolithic / Beaker (2450–2200 BC)",
        all: "All dated periods",
      };
      lbl.textContent = names[state.timelineSpan] || "4000–2200 BC";
      clr.hidden = true;
    }
  }

  function togglePlay() {
    if (state.playing) {
      stopPlay();
      return;
    }
    state.playing = true;
    const btn = document.getElementById("btn-play-timeline");
    btn.setAttribute("aria-pressed", "true");
    btn.querySelector(".play-text").textContent = "Pause";
    btn.querySelector(".play-icon").innerHTML = "&#9646;&#9646;";
    if (state.timelineSpan !== "neolithic") {
      state.timelineSpan = "neolithic";
      document.querySelectorAll(".preset-btn").forEach(b => b.classList.toggle("is-active", b.dataset.span === "neolithic"));
    }
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stepYears = reduced ? 200 : 60;
    const intervalMs = reduced ? 1200 : 380;
    const winWidth = 180;
    let cur = state.winStart !== null && state.winStart >= -4000 && state.winStart < -2250 ? state.winStart : -4000;

    function tick() {
      state.winStart = cur;
      state.winEnd = cur + winWidth;
      updateTimelineLabel();
      applyFiltersAndRender(false);
      cur += stepYears;
      if (cur > -2200) cur = -4000;
    }
    tick();
    state.playTimer = setInterval(tick, intervalMs);
  }

  function stopPlay() {
    if (!state.playing) return;
    state.playing = false;
    if (state.playTimer) clearInterval(state.playTimer);
    state.playTimer = null;
    const btn = document.getElementById("btn-play-timeline");
    if (btn) {
      btn.setAttribute("aria-pressed", "false");
      btn.querySelector(".play-text").textContent = "Play sweep";
      btn.querySelector(".play-icon").innerHTML = "&#9654;";
    }
  }

  // ==================== FILTERING & CATALOGUE TABLE ====================
  function countyGroup(c) {
    c = c || "";
    if (c.indexOf("Dorset") === 0) return "Dorset";
    if (c.indexOf("Berkshire") === 0 || c.indexOf("West Berkshire") === 0) return "Berkshire";
    if (c.indexOf("Oxfordshire") === 0) return "Oxfordshire";
    if (c.indexOf("Hampshire") === 0) return "Hampshire";
    if (c.indexOf("Somerset") === 0) return "Somerset";
    if (c.indexOf("Pembrokeshire") === 0 || c.indexOf("Preseli") === 0) return "Preseli bluestone sources (outside Wessex)";
    return c;
  }

  function normSearch(t) {
    return String(t || "").toLowerCase().replace(/[\s\-–—−_]/g, "");
  }

  let searchCacheKey = null;
  let searchCache = { claims: [], labs: new Set(), sites: new Set() };
  function searchMatches(text, q) {
    const s = String(text || "").toLowerCase();
    return s.includes(q) || !!(normSearch(q) && normSearch(s).includes(normSearch(q)));
  }
  function getSearchMatches(q) {
    const key = q + "|" + (PAIRINGS ? "1" : "0");
    if (searchCacheKey === key) return searchCache;
    const idLike = /^[a-z0-9]+-c\d+$/i.test(q);
    const claims = CLAIMS.filter(c => idLike
      ? normSearch(c.claim_id) === normSearch(q)
      : searchMatches((c.claim_id || "") + " | " + (c.claim_text || ""), q.replace(/\s*\|.*$/, "") || q));
    const labs = new Set();
    if (PAIRINGS) {
      if (!pairingsByClaim) indexPairings();
      for (const c of claims) for (const p of pairingsByClaim.get(c.claim_id) || []) labs.add(p.lab_code);
    }
    const sites = new Set(SITES.filter(s => searchMatches([s.site_id, s.other_names, s.her_number].join(" "), q)).map(s => s.site_id));
    searchCacheKey = key;
    searchCache = { claims, labs, sites };
    return searchCache;
  }
  function relatedSites(s) {
    return String(s.related_site_ids || "").split(";").map(x => siteById.get(x.trim())).filter(Boolean);
  }

  function getDatesIgnoringWindow() {
    const q = state.search.trim().toLowerCase();
    return DATES.filter(d => {
      if (state.county && countyGroup(d.county) !== state.county) return false;
      if (state.period && d.period !== state.period) return false;
      if (state.material && d.material_group !== state.material) return false;
      if (state.method && d.dating_method !== state.method) return false;
      if (state.certainty && d.measurement_certainty !== state.certainty) return false;
      if (state.site && d.site_id !== state.site) return false;
      if (state.verdict) {
        if (state.verdict === "__unassessed__") {
          if (d.pairing_count > 0) return false;
        } else if (!(d.verdicts || "").includes(state.verdict)) {
          return false;
        }
      }
      if (state.check && !hasLabel(d.independent_checks || d.check_statuses, state.check)) return false;
      if (state.model && !hasLabel(d.model_labels, state.model)) return false;
      if (q) {
        const hay = ((d.lab_code || "") + " " + (d.site_name || "") + " " + (d.county || "") + " " + (d.material || "") + " " + (d.species || "") + " " + (d.context_description || "") + " " + (d.first_source_citation || "") + " " + (d.sample_relation || "") + " " + relShort(d)).toLowerCase();
        const sm = getSearchMatches(q);
        const exactClaim = /^[a-z0-9]+-c\d+$/i.test(q) && sm.claims.length > 0;
        if (exactClaim) return sm.labs.has(d.lab_code);
        if (!hay.includes(q) && !(normSearch(q) && normSearch(hay).includes(normSearch(q))) && !sm.labs.has(d.lab_code) && !sm.sites.has(d.site_id)) return false;
      }
      return true;
    });
  }

  function applyFiltersAndRender(syncHash) {
    filteredDates = getDatesIgnoringWindow().filter(dateInWindow);
    filteredDates.sort((a, b) => {
      const col = state.sortCol;
      let av = a[col], bv = b[col];
      if (col === "median_year") {
        av = av === "" || av === undefined ? 999999 : Number(av);
        bv = bv === "" || bv === undefined ? 999999 : Number(bv);
        return (av - bv) * state.sortDir;
      }
      return String(av || "").localeCompare(String(bv || "")) * state.sortDir;
    });

    // Update active filter badge
    const activeCount = [state.county, state.period, state.material, state.method, state.certainty, state.verdict, state.check, state.model, state.site].filter(Boolean).length;
    const badge = document.getElementById("active-filter-badge");
    const resetBtn = document.getElementById("btn-reset-filters");
    if (badge) {
      badge.textContent = String(activeCount);
      badge.hidden = activeCount === 0;
    }
    if (resetBtn) {
      resetBtn.hidden = activeCount === 0 && !state.search && state.winStart === null;
    }

    if (state.search.trim() && !PAIRINGS) {
      ensurePairingsLoaded().then(() => {
        if (state.search.trim()) { renderMapMarkers(); renderTimeline(); renderDatesTable(); renderClaimSearch(); }
      }).catch(() => {});
    }
    renderMapMarkers();
    renderTimeline();
    renderDatesTable();
    renderClaimSearch();
    if (syncHash) updateUrlHash();
  }

  function renderClaimSearch() {
    const host = document.getElementById("claim-search-results");
    if (!host) return;
    const q = state.search.trim().toLowerCase();
    if (!q) { host.hidden = true; host.innerHTML = ""; return; }
    const claims = getSearchMatches(q).claims;
    if (!claims.length) { host.hidden = true; host.innerHTML = ""; return; }
    const shown = claims.slice(0, 8);
    host.innerHTML = "<details" + (claims.length <= 8 || /^[a-z0-9]+-c\d+$/i.test(q) ? " open" : "") + "><summary>" + claims.length +
      (claims.length === 1 ? " matching claim" : " matching claims") + "</summary><ul>" +
      shown.map(c => '<li><span class="mono">' + esc(c.claim_id) + "</span>: " + esc(c.claim_text) + ' <a href="#site/' + encodeURIComponent(c.site_id) + '">' + esc(c.site_name) + "</a></li>").join("") +
      "</ul>" + (claims.length > shown.length ? '<p class="cell-sub">Showing the first ' + shown.length + ". Add more words or enter a claim code to narrow the search.</p>" : "") + "</details>";
    host.hidden = false;
  }


  // ==================== SAMPLE RELATION (later / older material, withdrawn) ====================
  const REL_LATER = "Later material that got into an older feature (doesn't date the feature)";
  const REL_OLDER = "Older material found in a later feature";
  const REL_ACTIVITY = "Genuine later activity";
  const REL_WITHDRAWN = "Withdrawn measurement";
  function shortCtx(c) {
    c = String(c || "").replace(/\s+/g, " ").trim();
    if (c.length <= 110) return c;
    const cut = c.slice(0, 110);
    const sp = cut.lastIndexOf(" ");
    return cut.slice(0, sp > 60 ? sp : 110) + "…";
  }
  function relShort(d) {
    if (window.WessexSiteSummary && window.WessexSiteSummary.relationLabel) return window.WessexSiteSummary.relationLabel(d);
    const r = d.sample_relation || "";
    if (r === REL_LATER) return "Later material that got into this older feature, so it doesn't date the feature";
    if (r === REL_OLDER) return "Older material found in this later feature, so it doesn't date the feature";
    if (r === REL_ACTIVITY) return "Genuine later activity";
    if (r === REL_WITHDRAWN) return "Withdrawn measurement, not used";
    return "";
  }
  function relNote(d) {
    const t = relShort(d);
    if (!t) return "";
    return '<span class="relation-note relation-' + (d.sample_relation === REL_LATER ? "later" : d.sample_relation === REL_OLDER ? "older" : d.sample_relation === REL_WITHDRAWN ? "withdrawn" : "activity") + '">' + esc(t) + "</span>";
  }
  function relAside(d) { return d.sample_relation === REL_LATER || d.sample_relation === REL_WITHDRAWN; }
  function contextWithRelation(d) {
    const ctx = d.context_description || "";
    const t = relShort(d);
    if (!t) return ctx;
    return (ctx ? ctx.replace(/\s*$/, "") + " — " : "") + t;
  }

  function renderDatesTable() {
    const tbody = document.getElementById("dates-tbody");
    const summary = document.getElementById("dates-count-summary");
    const pag = document.getElementById("dates-pagination");
    if (!tbody) return;

    const total = filteredDates.length;
    const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;
    const start = (state.page - 1) * state.pageSize;
    const slice = filteredDates.slice(start, start + state.pageSize);

    summary.textContent = "Showing " + (total ? (start + 1).toLocaleString() + "–" + Math.min(total, start + state.pageSize).toLocaleString() + " of " : "") + total.toLocaleString() + " matching dates (out of " + DATES.length.toLocaleString() + ")";

    if (!slice.length) {
      tbody.innerHTML = '<tr><td colspan="6" style="padding:24px;text-align:center;color:#5d635e;">No dates match the current filters.</td></tr>';
      pag.innerHTML = "";
      return;
    }

    tbody.innerHTML = slice.map(d => {
      const ageDisp = d.dating_method === "Luminescence (OSL)"
        ? esc(d.published_cal_range || "Luminescence date")
        : '<span class="mono">' + esc(d.uncal_age_bp) + (d.uncal_error ? " &plusmn; " + esc(d.uncal_error) + " BP" : "") + "</span>" +
          (d.cal_95_range ? '<span class="cell-sub">' + esc(d.cal_95_range) + "</span>" : "");
      const vs = (d.verdicts || "").split("; ").filter(Boolean);
      const vHtml = vs.length
        ? '<div class="badge-stack">' + vs.map(verdictBadge).join("") + "</div>"
        : '<span class="badge badge-stone">Not yet assessed</span>';
      return '<tr data-lab="' + esc(d.lab_code) + '" id="date-' + esc(d.lab_code) + '" tabindex="0">' +
        '<td><span class="lab-link">' + esc(d.lab_code) + '</span><span class="cell-sub">' + esc(d.dating_method) + "</span></td>" +
        '<td><strong>' + esc(d.site_name) + '</strong><span class="cell-sub">' + esc(d.county || "") + "</span>" + (d.context_description || d.sample_relation ? '<span class="cell-sub date-context">' + esc(shortCtx(d.context_description)) + (d.sample_relation ? (d.context_description ? " — " : "") : "") + "</span>" + relNote(d) : "") + "</td>" +
        "<td>" + ageDisp + "</td>" +
        "<td>" + esc(d.material_group || d.material || "Not reported") + (d.species ? '<span class="cell-sub"><em>' + esc(d.species) + "</em></span>" : "") + "</td>" +
        "<td>" + certaintyBadge(d.measurement_certainty) + "</td>" +
        "<td>" + vHtml + "</td>" +
        "</tr>";
    }).join("");

    tbody.querySelectorAll("tr[data-lab]").forEach(tr => {
      const open = () => openDateDrawer(tr.dataset.lab);
      tr.addEventListener("click", open);
      tr.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });

    pag.innerHTML = "<span>Page " + state.page + " of " + totalPages + "</span>" +
      '<div class="page-btns">' +
      '<button type="button" class="btn-subtle" id="pg-prev"' + (state.page <= 1 ? " disabled" : "") + ">&larr; Previous</button>" +
      '<button type="button" class="btn-subtle" id="pg-next"' + (state.page >= totalPages ? " disabled" : "") + ">Next &rarr;</button>" +
      "</div>";
    document.getElementById("pg-prev")?.addEventListener("click", () => { state.page--; renderDatesTable(); });
    document.getElementById("pg-next")?.addEventListener("click", () => { state.page++; renderDatesTable(); });
  }

  // ==================== DATE CATALOGUE ENTRY DRAWER ====================
  // ==================== SELECTING DATES FROM CHARTS ====================
  let drawerReturn = null;
  let drawerHistorySeq = 0;
  let suppressHashChange = 0;
  let drawerBackPending = null;
  let chartClassCache = null;

  function chartDateLabel(d) {
    let bucket = "";
    if (PAIRINGS) {
      if (!chartClassCache) chartClassCache = new Map();
      if (!chartClassCache.has(d.lab_code)) {
        chartClassCache.set(d.lab_code, window.WessexSiteSummary.classifyDate(d,
          { pairingsByLab: { [d.lab_code]: pairingsByLab.get(d.lab_code) || [] } }, window.WessexClaimRoles, null));
      }
      bucket = chartClassCache.get(d.lab_code);
    }
    let status = {
      "Sound": "sound", "Usable with a caveat": "usable with care",
      "Not reliable for this claim": "not reliable", "Cannot tell": "cannot tell",
      "Not assessed": "not assessed"
    }[bucket];
    if (PAIRINGS && bucket === "Usable with a caveat" && window.WessexSiteSummary.limitedFinding(d,
        { pairingsByLab: { [d.lab_code]: pairingsByLab.get(d.lab_code) || [] } }, window.WessexClaimRoles))
      status = window.WessexSiteSummary.LIMITED_LABEL;
    let label = d.lab_code;
    if (d.median_year !== "" && d.median_year !== undefined && d.median_year !== null && Number.isFinite(Number(d.median_year)))
      label += ", about " + fmtYear(Number(d.median_year));
    if (status) label += ", " + status;
    return label;
  }

  function saveDrawerOrigin() {
    const active = document.activeElement;
    return {
      id: ++drawerHistorySeq,
      hash: location.hash,
      x: window.scrollX, y: window.scrollY,
      view: state.view, site: state.activeSiteId,
      focus: active,
      chart: active && active.closest ? chartKind(active.closest("svg")) : "",
      lab: active && active.dataset ? active.dataset.lab || "" : "",
      bin: active && active.dataset ? active.dataset.bin || "" : "",
      boxes: Array.from(document.querySelectorAll(".site-chart-box")).map(el => [el, el.scrollLeft]),
      dateHash: "", dateLab: ""
    };
  }

  function chartKind(svg) {
    if (!svg) return "";
    if (svg.classList.contains("summary-chart")) return "summary";
    if (svg.id === "timeline-svg") return "timeline";
    if (svg.classList.contains("site-date-chart")) return "site";
    return "";
  }
  function chartSvgByKind(kind) {
    if (kind === "summary") return document.querySelector("svg.summary-chart");
    if (kind === "timeline") return document.getElementById("timeline-svg");
    if (kind === "site") return document.querySelector("svg.site-date-chart");
    return null;
  }
  function restoreDrawerOrigin(ctx) {
    const restore = () => {
      let el = ctx.focus;
      if (!el || !el.isConnected || el === document.body || el.closest("#chart-date-chooser")) {
        const svg = chartSvgByKind(ctx.chart);
        el = null;
        if (svg) {
          if (ctx.lab) el = Array.from(svg.querySelectorAll("[data-chart-date]")).find(x => x.dataset.lab === ctx.lab);
          else if (ctx.bin !== "") el = Array.from(svg.querySelectorAll(".timeline-bar")).find(x => x.dataset.bin === ctx.bin);
        }
      }
      if (el && typeof el.focus === "function") el.focus({ preventScroll: true });
      for (const [box, left] of ctx.boxes) if (box.isConnected) box.scrollLeft = left;
      window.scrollTo({ left: ctx.x, top: ctx.y, behavior: "instant" });
    };
    restore();
    requestAnimationFrame(() => {
      if (document.getElementById("date-drawer").hidden && state.view === ctx.view && state.activeSiteId === ctx.site) restore();
    });
  }

  function hideDateDrawer() {
    document.getElementById("date-drawer").hidden = true;
    document.getElementById("date-drawer-backdrop").hidden = true;
  }

  // Keep completed contexts so Forward can reopen the same date.
  const drawerContexts = new Map();
  let lastClosedDrawer = null;

  window.addEventListener("popstate", () => {
    const hs = window.history.state || {};
    if (hs.wessexDateDrawer && drawerContexts.has(hs.wessexDateDrawer)) {
      const ctx = drawerContexts.get(hs.wessexDateDrawer);
      suppressHashChange = Date.now();
      closeChartChooser();
      if (!drawerReturn || drawerReturn.id !== ctx.id || document.getElementById("date-drawer").hidden) {
        drawerReturn = null;
        openDateDrawer(ctx.dateLab, { restore: ctx });
      }
      return;
    }
    if (drawerBackPending) {
      const ctx = drawerBackPending;
      drawerBackPending = null;
      if ((location.hash || "") === ctx.hash) {
        suppressHashChange = Date.now();
        restoreDrawerOrigin(ctx);
        return;
      }
    }
    if (drawerReturn) {
      const ctx = drawerReturn;
      if ((location.hash || "") === ctx.hash) {
        suppressHashChange = Date.now();
        drawerReturn = null;
        lastClosedDrawer = ctx;
        hideDateDrawer();
        restoreDrawerOrigin(ctx);
        return;
      }
      drawerReturn = null;
      hideDateDrawer();
    }
  });

  function closeChartChooser(restoreFocus) {
    const box = document.getElementById("chart-date-chooser");
    if (!box) return;
    const origin = box._origin;
    box.remove();
    if (restoreFocus && origin && origin.isConnected) origin.focus({ preventScroll: true });
  }

  function showChartChooser(labs, origin, title, context) {
    closeChartChooser();
    const box = document.createElement("div");
    box.id = "chart-date-chooser";
    box.className = "chart-date-chooser";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", title || "Choose a date");
    box._origin = origin;
    box.innerHTML = '<div class="chart-chooser-head"><strong>' + esc(title || "Choose a date") + '</strong>' +
      '<button type="button" class="btn-subtle" data-chooser-close aria-label="Close list">&times;</button></div>' +
      '<div class="chart-chooser-list">' + labs.map(lab => {
        const d = dateByLab.get(lab);
        return '<button type="button" data-choose-lab="' + esc(lab) + '">' + esc(chartDateLabel(d)) +
          (d && context !== d.site_id ? '<span>' + esc(d.site_name) + '</span>' : '') + '</button>';
      }).join("") + '</div>';
    document.body.appendChild(box);
    box.querySelector("[data-chooser-close]").addEventListener("click", () => closeChartChooser(true));
    box.querySelectorAll("[data-choose-lab]").forEach(b => b.addEventListener("click", () => {
      closeChartChooser();
      if (origin && origin.isConnected) origin.focus({ preventScroll: true });
      openDateDrawer(b.dataset.chooseLab);
    }));
    box.querySelector("[data-choose-lab]")?.focus({ preventScroll: true });
  }
  document.addEventListener("pointerdown", e => {
    const box = document.getElementById("chart-date-chooser");
    if (box && !box.contains(e.target)) closeChartChooser();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && document.getElementById("chart-date-chooser")) {
      e.stopImmediatePropagation();
      closeChartChooser(true);
    }
  }, true);

  function markChartDate(el, lab) {
    const d = dateByLab.get(lab);
    if (!d) return;
    el.dataset.lab = lab;
    el.setAttribute("data-chart-date", "");
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    el.setAttribute("aria-haspopup", "dialog");
    el.setAttribute("aria-label", chartDateLabel(d));
    el.classList.add("chart-date");
    addLimitedTitle(el, d);
  }

  function addLimitedTitle(el, d) {
    if (!PAIRINGS) return;
    const svg = el.closest("svg");
    const kind = svg && chartKind(svg);
    if (kind !== "site" && kind !== "timeline") return;
    if (!window.WessexSiteSummary.limitedFinding(d,
        { pairingsByLab: { [d.lab_code]: pairingsByLab.get(d.lab_code) || [] } }, window.WessexClaimRoles)) return;
    const title = el.querySelector("title");
    const label = window.WessexSiteSummary.LIMITED_LABEL;
    if (title && !title.textContent.includes(label)) title.textContent += ". " + label.charAt(0).toUpperCase() + label.slice(1) + ".";
  }

  function refreshChartDateLabels() {
    document.querySelectorAll("[data-chart-date]").forEach(el => {
      const d = dateByLab.get(el.dataset.lab);
      if (d) {
        el.setAttribute("aria-label", chartDateLabel(d));
        addLimitedTitle(el, d);
      }
    });
  }

  function wireDateChart(svg, timelineBins) {
    if (!svg) return;
    const kind = chartKind(svg);
    const marks = () => Array.from(svg.querySelectorAll("[data-chart-date]"));

    function centre(el) {
      const c = el.matches("circle") ? el : el.querySelector("circle");
      const m = svg.getScreenCTM();
      const x = Number(c.getAttribute("cx")), y = Number(c.getAttribute("cy"));
      if (m) return { x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f };
      const r = c.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }

    function hit(e) {
      const x = e.clientX, y = e.clientY;
      let ranked = [];
      if (kind === "site") {
        // Each row is one date. Choose the nearest row so labels, bars and dots all work.
        const rows = marks();
        for (const el of rows) {
          const p = centre(el), c = el.querySelector("circle").getBoundingClientRect();
          const dy = Math.abs(y - p.y);
          if (dy <= Math.max(12, c.height / 2)) {
            ranked.push({ el, dist: dy });
          }
        }
        ranked.sort((a, b) => a.dist - b.dist);
        if (!ranked.length) return null;
        return { marks: [ranked[0].el] };
      }

      for (const el of marks()) {
        const p = centre(el);
        const dist = Math.hypot(x - p.x, y - p.y);
        if (dist <= 12) ranked.push({ el, dist });
      }
      ranked.sort((a, b) => a.dist - b.dist);
      if (kind === "timeline") {
        const bar = timelineBarAt(e);
        if (ranked.length && (ranked[0].dist <= 8 || !bar)) return overlapping(ranked);
        if (bar) return { bar, labs: timelineBins[bar.dataset.bin] || [] };
        return null;
      }
      return ranked.length ? overlapping(ranked) : null;
    }

    function overlapping(ranked) {
      const first = ranked[0], p = centre(first.el);
      // Offer a choice when neighbouring dots are too close to distinguish.
      const margin = lastPointerType === "touch" || lastPointerType === "pen" ? 4 : 2.5;
      const same = ranked.filter(r => {
        const q = centre(r.el);
        return r.dist - first.dist <= margin && Math.hypot(q.x - p.x, q.y - p.y) <= margin * 2;
      });
      return { marks: same.map(r => r.el) };
    }

    function timelineBarAt(e) {
      const bars = Array.from(svg.querySelectorAll(".timeline-bar"));
      const direct = e.target && e.target.closest ? e.target.closest(".timeline-bar") : null;
      if (direct) {
        const same = bars.filter(b => b.dataset.bin === direct.dataset.bin);
        return same[0] || direct;
      }
      let best = null, bestDist = Infinity;
      const seen = new Set();
      for (const b of bars) {
        if (seen.has(b.dataset.bin)) continue;
        seen.add(b.dataset.bin);
        const stack = bars.filter(x => x.dataset.bin === b.dataset.bin).map(x => x.getBoundingClientRect());
        const left = Math.min(...stack.map(r => r.left)), right = Math.max(...stack.map(r => r.right));
        const top = Math.min(...stack.map(r => r.top)), bottom = Math.max(...stack.map(r => r.bottom));
        const dx = Math.max(left - e.clientX, 0, e.clientX - right);
        const dy = Math.max(top - e.clientY, 0, e.clientY - bottom);
        const dist = Math.hypot(dx, dy);
        // Extend short bars slightly, and give neighbouring narrow bars a shared target.
        if (dist <= 3 || (dy <= 12 && dx === 0) || (e.pointerType === "touch" && dist <= 12)) {
          const score = Math.abs((left + right) / 2 - e.clientX) + dy * 0.1;
          if (score < bestDist) { bestDist = score; best = b; }
        }
      }
      return best;
    }

    let highlighted = [];
    function clearHighlight() {
      highlighted.forEach(el => el.classList.remove("chart-hover"));
      highlighted = [];
      svg.style.cursor = "";
    }
    function highlight(h) {
      clearHighlight();
      if (!h) return;
      highlighted = h.bar ? Array.from(svg.querySelectorAll(".timeline-bar")).filter(b => b.dataset.bin === h.bar.dataset.bin) : [h.marks[0]];
      highlighted.forEach(el => el.classList.add("chart-hover"));
      svg.style.cursor = "pointer";
    }

    function activate(h) {
      if (!h) return;
      closeChartChooser();
      if (h.bar) {
        if (h.labs.length === 1) openDateDrawer(h.labs[0]);
        else if (h.labs.length > 1) showChartChooser(h.labs, h.bar, h.bar.dataset.title || "Choose a date", null);
        return;
      }
      if (h.marks.length === 1) openDateDrawer(h.marks[0].dataset.lab);
      else if (h.marks.length > 1) showChartChooser(h.marks.map(m => m.dataset.lab), h.marks[0], "Choose a date", kind === "timeline" ? null : state.activeSiteId);
    }

    let dragged = false, downX = 0, downY = 0, lastPointerType = "";
    svg.addEventListener("pointerdown", e => { lastPointerType = e.pointerType; dragged = false; downX = e.clientX; downY = e.clientY; });
    svg.addEventListener("pointermove", e => {
      if (kind === "timeline" && timelineDrag.active && timelineDrag.moved) dragged = true;
      if (e.pointerType !== "touch" && !dragged) highlight(hit(e));
    });
    svg.addEventListener("pointerleave", clearHighlight);
    svg.addEventListener("click", e => {
      const h = hit(e);
      clearHighlight();
      if (kind === "timeline" && (dragged || timelineDrag.moved || Math.abs(e.clientX - downX) > 8)) {
        dragged = false;
        return;
      }
      if (h) {
        // Return keyboard focus to the selected mark rather than the chart container.
        const target = h.bar || h.marks[0];
        if (document.activeElement !== target) target.focus({ preventScroll: true });
        activate(h);
      }
    });
    svg.addEventListener("keydown", e => {
      const t = e.target;
      if (!t || !t.matches || !t.matches("[data-chart-date], .timeline-bar")) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        if (t.classList.contains("timeline-bar")) activate({ bar: t, labs: timelineBins[t.dataset.bin] || [] });
        else activate({ marks: [t] });
        return;
      }
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) {
        const list = Array.from(svg.querySelectorAll("[data-chart-date], .timeline-bar[tabindex]"));
        let i = list.indexOf(t);
        if (i < 0) return;
        if (e.key === "Home") i = 0;
        else if (e.key === "End") i = list.length - 1;
        else i = Math.max(0, Math.min(list.length - 1, i + (e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1)));
        e.preventDefault();
        e.stopPropagation();
        if (kind === "timeline") {
          list.forEach(el => el.setAttribute("tabindex", el === list[i] ? "0" : "-1"));
        }
        list[i].focus();
      }
    });
    if (kind === "timeline") {
      svg.addEventListener("focusin", e => {
        const t = e.target;
        if (t.matches && t.matches("[data-chart-date], .timeline-bar")) {
          svg.querySelectorAll("[data-chart-date], .timeline-bar").forEach(el => el.setAttribute("tabindex", el === t ? "0" : "-1"));
        }
      });
    }
  }

  function openDateDrawer(labCode, options) {
    const d = dateByLab.get(labCode);
    if (!d) return;
    options = options || {};
    let origin = null;
    if (options.restore) origin = options.restore;
    else if (!options.deepLink) {
      if (drawerReturn && !document.getElementById("date-drawer").hidden) origin = drawerReturn;
      else origin = saveDrawerOrigin();
    }
    const drawer = document.getElementById("date-drawer");
    const backdrop = document.getElementById("date-drawer-backdrop");
    document.getElementById("drawer-kicker").innerHTML =
      '<button type="button" class="cite-link" id="drawer-site-jump">' + esc(d.site_name) + "</button> &middot; " +
      esc(d.county || "") + " &middot; " + esc(d.dating_method);
    document.getElementById("drawer-title").textContent = d.lab_code;
    document.getElementById("drawer-site-jump")?.addEventListener("click", () => {
      closeDateDrawer(true);
      openSitePage(d.site_id);
    });

    const vs = (d.verdicts || "").split("; ").filter(Boolean);
    const vSummary = vs.length
      ? '<div class="badge-stack">' + vs.map(verdictBadge).join("") + "</div><p class='certainty-help'>" + d.pairing_count + " published claim " + (d.pairing_count === 1 ? "assessment" : "assessments") + " below. One date can support one claim and fail another.</p>"
      : '<span class="badge badge-stone">Not yet assessed</span><p class="certainty-help">This measurement has not yet been paired with a specific published chronological claim.</p>';

    const src = d.first_source_id ? sourceById.get(d.first_source_id) : null;
    const srcHtml = src
      ? '<button type="button" class="cite-link" data-source-id="' + esc(src.source_id) + '"><strong>' + esc(src.short_citation) + "</strong></button>" +
        " (" + esc(src.access_label) + ")" +
        (d.first_source_page ? "<br><span class='cell-sub'>" + esc(d.first_source_page) + "</span>" : "") +
        "<br><span class='cell-sub'>" + esc(src.full_reference || src.title || "") + "</span>"
      : esc(d.first_source_citation || "Not recorded");

    const iso = [d.delta13c || "not reported", d.delta15n || "not reported", d.cn_ratio || "not reported"].join(" / ");

    let callouts = "";
    // Say which value the catalogue uses, so a conflict note shows both sides.
    const usedHere = d.uncal_age_bp && d.uncal_error
      ? "<strong>The catalogue uses " + esc(d.uncal_age_bp) + " &plusmn; " + esc(d.uncal_error) + " BP.</strong> First source: " + linkCitations(d.first_source_citation || "not recorded") + (/^(Pp?\. ?\d|Table )/.test(d.first_source_page || "") ? ", " + esc(d.first_source_page.replace(/^P/, "p")) : "") + ".<br>" : "";
    if (d.measurement_certainty === "Published values conflict" && d.discrepancy_note) {
      callouts += '<div class="callout callout-conflict"><strong>Published age or error conflict</strong>' + usedHere + linkCitations(d.discrepancy_note) + "</div>";
    } else if (d.measurement_certainty === "Misprint resolved" && d.discrepancy_note) {
      callouts += '<div class="callout callout-misprint"><strong>' + ((d.lab_code === "OxA-35714" || d.lab_code === "OxA-35715") ? "Misprint resolved by inference" : "Misprint resolved in print") + '</strong>' + usedHere + linkCitations(d.discrepancy_note) + "</div>";
    }
    if (d.discrepancy_note && d.measurement_certainty !== "Published values conflict" && d.measurement_certainty !== "Misprint resolved") {
      callouts += '<div class="callout callout-conflict"><strong>' + ((d.lab_code === "SUERC-76338" || d.lab_code === "SUERC-76339") ? "Related correction" : "Possible problem in the printed record") + '</strong>' + usedHere + linkCitations(d.discrepancy_note) + "</div>";
    }
    if (d.minor_print_differences) {
      callouts += '<div class="callout callout-minor"><strong>Minor differences in print (does not change measurement certainty)</strong>' + linkCitations(d.minor_print_differences) + "</div>";
    }

    const body = document.getElementById("drawer-body");
    body.innerHTML =
      '<div class="two-part-box">' +
        '<div class="certainty-card"><h3>1. Measurement record</h3>' + certaintyBadge(d.measurement_certainty) + '<p class="certainty-help">' + esc((d.lab_code === "OxA-35714" || d.lab_code === "OxA-35715") ? "The ages of two measurements were printed the other way round. The correction is an inference from the published arithmetic, not a laboratory confirmation." : certaintyExplanation(d.measurement_certainty)) + "</p></div>" +
        '<div class="certainty-card"><h3>2. Claim assessments</h3>' + vSummary + "</div>" +
      "</div>" +
      '<dl class="spec-grid">' +
        '<div class="spec-item"><dt>Uncalibrated measurement</dt><dd class="mono">' + (d.dating_method === "Luminescence (OSL)" ? esc(d.published_cal_range || "See published range") : esc(d.uncal_age_bp) + (d.uncal_error ? " &plusmn; " + esc(d.uncal_error) + " BP" : "")) + "</dd></div>" +
        '<div class="spec-item"><dt>Calibrated range (95% probability, IntCal20)</dt><dd class="mono">' + esc(d.cal_95_range || "Not calibrated") + "</dd></div>" +
        '<div class="spec-item"><dt>68% probability range &amp; median</dt><dd class="mono">' + esc(d.cal_68_range || "—") + (d.cal_median ? "<br>Median: " + esc(d.cal_median) : "") + "</dd></div>" +
        '<div class="spec-item"><dt>Published range &amp; curve</dt><dd>' + linkCitations(d.published_cal_range || "Not reported") + (d.published_curve ? " (" + esc(d.published_curve) + ")" : "") + "</dd></div>" +
        '<div class="spec-item"><dt>Material &amp; species</dt><dd>' + esc(d.material || "Not reported") + (d.species ? " &middot; <em>" + esc(d.species) + "</em>" : "") + "</dd></div>" +
        '<div class="spec-item"><dt>Isotopes (<span style="text-transform:none">δ¹³C / δ¹⁵N / C:N</span>)</dt><dd class="mono">' + esc(iso) + "</dd></div>" +
        (d.sample_fraction || d.pretreatment ? '<div class="spec-item full-width"><dt>Sample fraction &amp; pretreatment</dt><dd>' + linkCitations([d.sample_fraction, d.pretreatment].filter(Boolean).join("; ")) + "</dd></div>" : "") +
        '<div class="spec-item full-width"><dt>Archaeological context</dt><dd>' + linkCitations(d.context_description || "Not reported") + (d.context_id ? ' <span class="mono">(' + esc(d.context_id) + ")</span>" : "") + (d.sample_relation ? "<br>" + relNote(d) + (d.sample_relation_source ? '<span class="cell-sub">Basis: ' + esc(d.sample_relation_source) + "</span>" : "") : "") + "</dd></div>" +
        '<div class="spec-item full-width"><dt>Primary published source</dt><dd>' + srcHtml + "</dd></div>" +
      "</dl>" +
      callouts +
      (d.calibration_note ? '<p class="cell-sub"><strong>Calibration note:</strong> ' + linkCitations(d.calibration_note) + "</p>" : "") +
      (d.notes ? '<p class="cell-sub"><strong>Additional notes:</strong> ' + linkCitations(d.notes) + "</p>" : "") +
      '<div id="drawer-pairings-host"><p class="cell-sub">Loading claim assessments…</p></div>';

    bindCiteLinks(body);
    backdrop.hidden = false;
    drawer.hidden = false;
    body.scrollTop = 0;
    document.getElementById("btn-close-drawer").focus({ preventScroll: true });
    const dateHash = "#date/" + encodeURIComponent(d.lab_code);
    if (origin) {
      origin.dateHash = dateHash;
      origin.dateLab = d.lab_code;
      drawerContexts.set(origin.id, origin);
      const existing = drawerReturn === origin || !!options.restore;
      drawerReturn = origin;
      const hs = { wessexDateDrawer: origin.id };
      if (existing) {
        if (!(window.history.state && window.history.state.wessexDateDrawer === origin.id) || location.hash !== dateHash)
          window.history.replaceState(hs, "", dateHash);
      } else window.history.pushState(hs, "", dateHash);
    } else {
      drawerReturn = null;
      window.history.replaceState(null, "", dateHash);
    }

    ensurePairingsLoaded().then(() => {
      const host = document.getElementById("drawer-pairings-host");
      if (!host) return;
      const list = pairingsByLab.get(d.lab_code) || [];
      if (!list.length) {
        host.innerHTML = '<h3 style="font-family:var(--font-serif);margin:18px 0 6px;">Assessments against published claims</h3><p class="cell-sub">This date has not yet been assessed against a published chronological claim.</p>';
        return;
      }
      host.innerHTML = '<h3 style="font-family:var(--font-serif);margin:18px 0 10px;">Assessments against published claims (' + list.length + ")</h3>" +
        list.map(p => {
          const c = claimById.get(p.claim_id) || {};
          return '<div class="pairing-card">' +
            '<div class="pairing-head">' +
              '<div class="pairing-claim">' + linkCitations(c.claim_text || p.claim_id) + "</div>" +
              '<div class="badge-stack">' + verdictBadge(p.final_verdict) + modelBadge(p.claim_relies_on_model) + checkBadge(p.independent_check || p.check_status) + "</div>" +
            "</div>" +
            '<div class="cell-sub">' + (c.claimed_range ? "Claimed range: <strong>" + esc(c.claimed_range) + "</strong> &middot; " : "") +
              (c.source_citation ? "Source: " + linkCitations(c.source_citation) : "") + "</div>" +
            '<p class="pairing-reason">' + linkCitations(p.reasoning || "No reasoning recorded.") + "</p>" +
            (p.detailed_notes ? '<details class="pairing-details"><summary>Show detailed assessment notes</summary><p>' + linkCitations(p.detailed_notes) + "</p></details>" : "") +
          "</div>";
        }).join("");
      bindCiteLinks(host);
    });
  }

  function closeDateDrawer(navigating) {
    hideDateDrawer();
    const ctx = drawerReturn;
    drawerReturn = null;
    if (ctx && navigating !== true) {
      restoreDrawerOrigin(ctx);
      if (window.history.state && window.history.state.wessexDateDrawer === ctx.id) {
        drawerBackPending = ctx;
        window.history.back();
      } else updateUrlHash();
      return;
    }
    updateUrlHash();
  }

  // ==================== SITES INDEX & SITE MONOGRAPH PAGE ====================
  function renderSitesIndex() {
    const q = (document.getElementById("sites-search").value || "").trim().toLowerCase();
    const county = document.getElementById("sites-county-filter").value;
    const mapFilter = document.getElementById("sites-map-filter").value;

    const list = SITES.filter(s => {
      if (county && countyGroup(s.county) !== county) return false;
      if (mapFilter === "mapped" && !s.lat) return false;
      if (mapFilter === "unmapped" && s.lat) return false;
      if (q) {
        const hay = ((s.site_name || "") + " " + (s.county || "") + " " + (s.site_type || "") + " " + (s.os_grid_ref || "") + " " + (s.other_names || "") + " " + (s.site_id || "") + " " + (s.her_number || "") + " " +
        CLAIMS.filter(c => c.site_id === s.site_id).map(c => c.claim_id + " | " + c.claim_text).join(" ")).toLowerCase();
        if (!hay.includes(q) && !(normSearch(q) && normSearch(hay).includes(normSearch(q)))) return false;
      }
      return true;
    });

    const grid = document.getElementById("sites-grid");
    grid.innerHTML = list.map(s => {
      const span = s.min_year !== "" && s.min_year !== undefined ? fmtYear(s.min_year) + " – " + fmtYear(s.max_year) : "No finite calibrated dates";
      return '<div class="site-card" data-site-id="' + esc(s.site_id) + '" tabindex="0">' +
        "<h3>" + esc(s.site_name) + "</h3>" +
        '<p class="site-card-meta">' + esc(s.county || "") + (s.site_type ? " &middot; " + esc(s.site_type) : "") + "</p>" +
        '<div class="site-card-stats">' +
          "<span><strong>" + (s.date_count || 0) + "</strong> dates</span>" +
          "<span><strong>" + (s.claim_count || 0) + "</strong> claims</span>" +
          "<span>" + (s.os_grid_ref ? esc(s.os_grid_ref) : "No published grid ref") + "</span>" +
        "</div>" +
        '<p class="cell-sub" style="margin-top:6px;">' + esc(span) + "</p>" +
      "</div>";
    }).join("");

    grid.querySelectorAll(".site-card").forEach(card => {
      const open = () => openSitePage(card.dataset.siteId);
      card.addEventListener("click", open);
      card.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });
  }

  let siteChartShowAll = false;

  function siteDateRow(d) {
    const vs = (d.verdicts || "").split("; ").filter(Boolean);
    return '<tr data-lab="' + esc(d.lab_code) + '" id="date-' + esc(d.lab_code) + '" tabindex="0">' +
      '<td><span class="lab-link">' + esc(d.lab_code) + '</span><span class="cell-sub">' + esc(d.dating_method) + "</span></td>" +
      '<td><span class="mono">' + esc(d.uncal_age_bp || "") + (d.uncal_error ? " &plusmn; " + esc(d.uncal_error) + " BP" : "") + '</span><span class="cell-sub">' + esc(d.cal_95_range || d.published_cal_range || "") + "</span></td>" +
      "<td>" + esc(d.material_group || d.material || "Not reported") + "</td>" +
      '<td class="date-context">' + esc(d.context_description || "") + (d.sample_relation ? (d.context_description ? "<br>" : "") + relNote(d) : "") + "</td>" +
      "<td>" + certaintyBadge(d.measurement_certainty) + "</td>" +
      "<td>" + (vs.length ? '<div class="badge-stack">' + vs.map(verdictBadge).join("") + "</div>" : '<span class="badge badge-stone">Not yet assessed</span>') + "</td>" +
    "</tr>";
  }
  function siteDatesGroup(title, id, list, open, emptyText) {
    return '<details class="site-fold" id="' + id + '"' + (open ? " open" : "") + '><summary>' + title + ' (' + list.length + ')</summary>' +
      '<div class="table-wrap"><table class="catalogue-table"><thead><tr><th>Lab code</th><th>Measurement &amp; calibrated range</th><th>Material</th><th>Context</th><th>1. Measurement record</th><th>2. Claim assessments</th></tr></thead><tbody>' +
      (list.length ? list.map(siteDateRow).join("") : '<tr><td colspan="6" style="padding:18px;color:#5d635e;">' + emptyText + "</td></tr>") +
      "</tbody></table></div></details>";
  }
  function siteDatesTableHtml(siteDates) {
    const later = siteDates.filter(d => d.sample_relation === REL_LATER);
    const withdrawn = siteDates.filter(d => d.sample_relation === REL_WITHDRAWN);
    const rest = siteDates.filter(d => d.sample_relation !== REL_LATER && d.sample_relation !== REL_WITHDRAWN);
    let html = siteDatesGroup(later.length || withdrawn.length ? "Dates from the monument and its later activity" : "All dates", "site-dates-section", rest, false, "No scientific dates recorded for this site.");
    if (later.length) html += siteDatesGroup("Later material found in older features", "site-dates-later", later, false, "");
    if (withdrawn.length) html += siteDatesGroup("Withdrawn measurements", "site-dates-withdrawn", withdrawn, false, "");
    return html;
  }
  function wireSiteChartRows() {
    document.querySelectorAll("#site-detail-body .site-chart-row").forEach(g => markChartDate(g, g.dataset.lab));
    document.querySelectorAll("#site-detail-body svg.site-date-chart").forEach(svg => wireDateChart(svg));
  }
  function wireSummaryDates() {
    const svg = document.querySelector("#site-summary svg.summary-chart");
    if (!svg) return;
    svg.querySelectorAll("circle[data-lab]").forEach(el => markChartDate(el, el.dataset.lab));
    wireDateChart(svg);
  }

  function renderSiteChartSvg(siteDates, showAll) {
    const dated = siteDates
      .filter(d => d.median_year !== "" && d.median_year !== undefined)
      .sort((a, b) => Number(a.median_year) - Number(b.median_year));
    if (!dated.length) return '<p class="cell-sub">No finite calibrated dates to chart for this site.</p>';

    // Default range: the main dates (not later material in older features, not withdrawn),
    // trimmed to the middle of their midpoints when a few lie far away. Outliers on request.
    const main = dated.filter(d => !relAside(d));
    const basis = main.length ? main : dated;
    let minY, maxY;
    if (showAll) {
      minY = Math.min(...dated.map(d => Number(d.start_year || d.median_year)));
      maxY = Math.max(...dated.map(d => Number(d.end_year || d.median_year)));
    } else {
      const ms = basis.map(d => Number(d.median_year));
      const lo = ms[Math.floor((ms.length - 1) * 0.05)], hi = ms[Math.ceil((ms.length - 1) * 0.95)];
      // keep dates near the middle of the main dates, so a few very early or very late ones do not stretch the axis
      const sortedM = ms.slice().sort((x, y) => x - y);
      const mid = sortedM[Math.floor(sortedM.length / 2)];
      let inr = basis.filter(d => Math.abs(Number(d.median_year) - mid) <= 2000);
      if (inr.length < basis.length / 2) inr = basis.filter(d => Number(d.median_year) >= lo && Number(d.median_year) <= hi);
      minY = Math.min(...inr.map(d => Number(d.start_year || d.median_year)));
      maxY = Math.max(...inr.map(d => Number(d.end_year || d.median_year)));
    }
    minY -= 100; maxY += 100;
    const outside = dated.filter(d => Number(d.median_year) < minY || Number(d.median_year) > maxY);
    const shown = showAll ? dated : dated.filter(d => !(Number(d.median_year) < minY || Number(d.median_year) > maxY));
    const rowH = 18;
    const W = 960, padL = 135, padR = 24, padT = 22, padB = 28;
    const H = padT + shown.length * rowH + padB;
    const plotW = W - padL - padR;
    const xOf = yr => padL + ((yr - minY) / Math.max(1, maxY - minY)) * plotW;
    const clip = x => Math.max(padL, Math.min(W - padR, x));

    let svg = '<svg class="site-date-chart" viewBox="0 0 ' + W + " " + H + '" width="100%" role="group" aria-label="Calibrated date chart for this site">';
    const step = (maxY - minY) > 2500 ? 500 : (maxY - minY) > 1000 ? 200 : 100;
    for (let yr = Math.ceil(minY / step) * step; yr <= maxY; yr += step) {
      const x = xOf(yr).toFixed(1);
      svg += '<line x1="' + x + '" y1="' + padT + '" x2="' + x + '" y2="' + (H - padB) + '" stroke="#dfd8c9" stroke-dasharray="2,3"/>';
      svg += '<text x="' + x + '" y="' + (H - 8) + '" text-anchor="middle" fill="#5d635e" font-size="10.5" font-family="IBM Plex Mono, monospace">' + fmtYear(yr) + "</text>";
    }

    shown.forEach((d, idx) => {
      const y = padT + idx * rowH + rowH / 2;
      const x1 = clip(xOf(Number(d.start_year || d.median_year)));
      const x2 = clip(xOf(Number(d.end_year || d.median_year)));
      const xm = clip(xOf(Number(d.median_year)));
      const col = d.measurement_certainty === "Published values conflict" ? "#962626"
        : d.measurement_certainty === "Misprint resolved" ? "#7a4f12"
        : d.dating_method === "Luminescence (OSL)" ? "#964825" : "#1f5446";
      const hollow = relAside(d) || d.sample_relation === REL_OLDER;
      const muted = d.sample_relation === REL_ACTIVITY;
      svg += '<g class="site-chart-row' + (hollow ? " rel-hollow" : "") + (muted ? " rel-muted" : "") + '" data-lab="' + esc(d.lab_code) + '" style="cursor:pointer"' + (muted ? ' opacity="0.5"' : "") + '>';
      svg += '<text x="' + (padL - 8) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" fill="#1c201e" font-size="10.5" font-family="IBM Plex Mono, monospace">' + esc(d.lab_code) + "</text>";
      svg += '<line x1="' + x1.toFixed(1) + '" y1="' + y.toFixed(1) + '" x2="' + Math.max(x1 + 3, x2).toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="' + col + '" stroke-width="' + (hollow ? "2" : "4") + '" stroke-linecap="round" opacity="' + (hollow ? "0.45" : "0.8") + '"' + (hollow ? ' stroke-dasharray="3,3"' : "") + '/>';
      svg += '<circle cx="' + xm.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.2" fill="' + (hollow ? "#ffffff" : "#fcfaf5") + '" stroke="' + col + '" stroke-width="' + (hollow ? "2.2" : "1.8") + '"/>';
      svg += "<title>" + esc(d.lab_code) + ": " + esc(d.cal_95_range || d.published_cal_range || "") + " (" + esc(d.material_group || "") + ")" + (d.sample_relation ? ". " + esc(relShort(d)) : "") + "</title></g>";
    });
    svg += "</svg>";
    let note = '<p class="chart-select-hint">Select a dot to see that date.</p>';
    if (!showAll && outside.length) note += '<p class="cell-sub">' + outside.length + (outside.length === 1 ? " date outside this range is" : " dates outside this range are") + ' not shown (' + outside.map(d => esc(d.lab_code)).join(", ") + '). <button type="button" class="btn-subtle site-chart-toggle" data-all="0">Show the full range, including outliers</button></p>';
    else if (showAll && dated.some(d => relAside(d)) || showAll) note += '<p class="cell-sub"><button type="button" class="btn-subtle site-chart-toggle" data-all="1">Focus on the main dates</button></p>';
    if (dated.some(d => relAside(d) || d.sample_relation === REL_OLDER)) note += '<p class="cell-sub">Dashed, hollow marks are later material found in older features, older material found in later features, or withdrawn measurements.</p>';
    return svg + note;
  }


  function summaryChartWantedWidth(fig) {
    if (fig) {
      const w = fig.getBoundingClientRect().width;
      if (w > 0) return Math.floor(w);
    }
    return window.innerWidth <= 640 ? Math.max(220, window.innerWidth - 66) : 900;
  }

  function renderSiteSummary(summary) {
    const api = window.WessexSiteSummary;
    const chart = api.chartSvg(summary);
    const alt = api.chartAlt(summary);
    const range = api.chartRange(summary, false);
    return '<section class="site-summary" id="site-summary" aria-labelledby="site-summary-heading">' +
      '<h3 id="site-summary-heading">Summary</h3>' +
      (summary.lines && summary.lines.length > 1 ? '<dl class="site-summary-lines">' + summary.lines.map(l => '<div class="site-summary-line"><dt>' + esc(l.label) + '</dt><dd>' + esc(l.text) + '</dd></div>').join("") + '</dl>' : '<p class="site-summary-text">' + esc(summary.text) + '</p>') +
      (chart ? '<figure class="summary-chart-wrap"><div class="summary-chart-notices">' + api.chartOmittedHtml(summary, false) + '</div>' + chart +
      '<p class="chart-select-hint">Select a dot to see that date.</p>' +
      '<div class="summary-legend-slot">' + summaryLegend(summary, false) + '</div>' +
      (range.earlier.length || range.later.length ? '<p class="summary-range-toggle"><button type="button" class="btn-subtle" id="summary-show-all" data-all="0" aria-pressed="false">Show the full range, including outliers</button></p>' : '') +
      '<figcaption>' + esc(alt) + '</figcaption></figure>' : '') +
      '<p class="cell-sub">This summary is generated automatically from the catalogue. The rules are on the <a href="#method">Method</a> page.</p>' +
      '</section>';
  }

  function summaryLegend(summary, all) {
    const pts = window.WessexSiteSummary.chartRange(summary, all).drawn;
    const entries = [
      ["Sound", "#2f6f4e"], ["Usable with a caveat", "#b8860b"], ["Cannot tell", "#6b7280"],
      ["Not reliable for this claim", "#9b3a2f"], ["Not assessed", "#c4b8a5"]
    ];
    return '<p class="summary-legend">' + entries.filter(e => pts.some(p => p.bucket === e[0] && !p.limitedFinding)).map(e =>
      '<span><i style="background:' + e[1] + '"></i>' + e[0] + '</span>').join("") +
      (pts.some(p => p.aside || p.relation === "Older material found in a later feature") ? '<span><i class="hollow"></i>Later material in an older feature, older material in a later feature, or withdrawn</span>' : '') +
      (pts.some(p => p.limitedFinding) ? "<span><i class='hollow'></i>Some hollow dots are sound only for the report's finding and don't date the monument</span>" : '') +
      (pts.some(p => p.relation === "Genuine later activity") ? '<span><i class="muted"></i>Genuine later activity</span>' : '') + '</p>';
  }

  let summaryChartObserver = null;
  function wireSummaryChart(summary) {
    if (summaryChartObserver) { summaryChartObserver.disconnect(); summaryChartObserver = null; }
    const fig = document.querySelector("#site-summary .summary-chart-wrap");
    if (!fig || !summary) return;
    const api = window.WessexSiteSummary;
    const btn = fig.querySelector("#summary-show-all");
    let lastWidth = 0;
    function update(force) {
      const width = summaryChartWantedWidth(fig);
      if (!force && Math.abs(width - lastWidth) < 1) return;
      lastWidth = width;
      const all = !!btn && btn.dataset.all === "1";
      const previousSvg = fig.querySelector("svg.summary-chart");
      const focusedLab = previousSvg.contains(document.activeElement) ? document.activeElement.dataset.lab : null;
      previousSvg.outerHTML = api.chartSvg(summary, all, width);
      wireSummaryDates();
      if (focusedLab) {
        const focused = Array.from(fig.querySelectorAll("[data-chart-date]")).find(el => el.dataset.lab === focusedLab);
        if (focused) focused.focus({ preventScroll: true });
      }
      fig.querySelector(".summary-chart-notices").innerHTML = api.chartOmittedHtml(summary, all);
      fig.querySelector(".summary-legend-slot").innerHTML = summaryLegend(summary, all);
      fig.querySelector("figcaption").textContent = api.chartAlt(summary, all);
    }
    if (btn) btn.addEventListener("click", () => {
      const all = btn.dataset.all !== "1";
      btn.dataset.all = all ? "1" : "0";
      btn.setAttribute("aria-pressed", all ? "true" : "false");
      btn.textContent = all ? "Focus on the main dates" : "Show the full range, including outliers";
      update(true);
    });
    update(true);
    if (window.ResizeObserver) {
      summaryChartObserver = new ResizeObserver(() => {
        if (!fig.isConnected) {
          if (summaryChartObserver) summaryChartObserver.disconnect();
          return;
        }
        update(false);
      });
      summaryChartObserver.observe(fig);
    }
  }

  window.addEventListener("beforeprint", () => {
    document.querySelectorAll("#site-detail-body details.site-fold").forEach(d => { d.dataset.wasOpen = d.open ? "1" : "0"; d.open = true; });
  });
  window.addEventListener("afterprint", () => {
    document.querySelectorAll("#site-detail-body details.site-fold").forEach(d => { d.open = d.dataset.wasOpen === "1"; });
  });

  function wireSiteFolds() {
    const btn = document.getElementById("site-open-all");
    if (!btn) return;
    const folds = () => Array.from(document.querySelectorAll("#site-detail-body details.site-fold"));
    const sync = () => {
      const allOpen = folds().length && folds().every(d => d.open);
      btn.textContent = allOpen ? "Close all sections" : "Open all sections";
    };
    if (btn.dataset.wired === "1") { sync(); return; }
    btn.dataset.wired = "1";
    btn.addEventListener("click", () => {
      const open = !(folds().length && folds().every(d => d.open));
      folds().forEach(d => { d.open = open; });
      sync();
    });
    folds().forEach(d => d.addEventListener("toggle", sync));
    sync();
  }

  function openSiteTarget(kind, id) {
    const fold = document.getElementById(kind === "claim" ? "site-claims-fold" : "site-dates-section");
    if (fold) fold.open = true;
    const el = document.getElementById((kind === "claim" ? "claim-" : "date-") + id);
    if (el) el.scrollIntoView({ block: "center" });
  }

  function openSitePage(siteId) {
    const s = siteById.get(siteId);
    if (!s) return;
    stopPlay();
    state.prevView = state.view !== "site-detail" ? state.view : state.prevView;
    state.activeSiteId = siteId;
    switchView("site-detail", false);
    window.history.replaceState(null, "", "#site/" + encodeURIComponent(siteId));

    siteChartShowAll = false;
    const siteDates = DATES.filter(d => d.site_id === siteId).sort((a, b) => (Number(a.median_year) || 99999) - (Number(b.median_year) || 99999));
    const siteClaims = CLAIMS.filter(c => c.site_id === siteId || ((siteId === "WFD-WILSFORD_DOWN_W31" || siteId === "WFD-FARGO_WOOD_W32") && c.site_id === "WFD-WILSFORD_DOWN_FARGO"));

    const gridProv = s.os_grid_ref
      ? '<span class="mono">' + esc(s.os_grid_ref) + "</span>" +
        (s.coord_source ? '<br><span class="cell-sub">' + (s.coord_url ? '<a href="' + esc(s.coord_url) + '" target="_blank" rel="noopener">' + esc(s.coord_source) + "</a>" : esc(s.coord_source)) + "</span>" : "") +
        (s.coord_precision ? '<br><span class="cell-sub">Precision: ' + esc(s.coord_precision) + "</span>" : "")
      : relatedSites(s).length ? "Several locations; see the separate site entries below" : "No published grid reference located (left off the map)";

    const host = document.getElementById("site-detail-body");
    const summaryData = window.WessexSiteSummary && PAIRINGS ? window.WessexSiteSummary.summariseSite(s, { sites: SITES, dates: DATES, claims: CLAIMS, pairings: PAIRINGS, sources: SOURCES }) : null;
    const summaryHtml = summaryData ? renderSiteSummary(summaryData) : '<section class="site-summary" id="site-summary"><p>Preparing the summary…</p></section>';
    host.innerHTML =
      '<div class="monograph-header">' +
        '<p class="eyebrow">' + esc(s.county || "Wessex") + (s.site_type ? " &middot; " + esc(s.site_type) : "") + "</p>" +
        "<h2>" + esc(s.site_name) + "</h2>" +
        summaryHtml +
        (s.site_id === "STONEHENGE"
          ? '<p class="site-bluestone-pointer"><strong>Bluestone sources in Wales (outside Wessex):</strong> See also the Preseli quarry and related dates at ' +
            '<a href="#site/PRE-CRAIG_RHOS_Y_FELIN">Craig Rhos-y-felin</a>, ' +
            '<a href="#site/PRE-CARN_GOEDOG">Carn Goedog</a>, ' +
            '<a href="#site/PRE-WAUN_MAWN">Waun Mawn</a> and ' +
            '<a href="#site/PRE-CARN_MENYN">Carn Menyn</a>.</p>'
          : '') +
        '<div class="site-fold-bar"><button type="button" class="btn-secondary" id="site-open-all">Open all sections</button>' +
        (s.lat && s.lon ? ' <button type="button" class="cite-link" id="site-show-map">Show this site on the map</button>' : '') +
        '</div>' +
        '<details class="site-fold" id="site-about"><summary>About this site entry</summary>' +
        (s.notes ? "<p>" + linkSiteNotes(s.notes) + "</p>" : "") +
        (relatedSites(s).length ? '<p class="related-sites"><strong>Related locations:</strong> ' + relatedSites(s).map(x => '<a href="#site/' + encodeURIComponent(x.site_id) + '">' + esc(x.site_name) + "</a>").join(" &middot; ") + "</p>" : "") +
        '<dl class="monograph-meta-grid">' +
          '<div class="meta-item"><dt>Ordnance Survey grid reference</dt><dd>' + gridProv + "</dd></div>" +
          '<div class="meta-item"><dt>Catalogue counts</dt><dd class="mono">' + siteDates.length + " dates &middot; " + siteClaims.length + " published claims</dd></div>" +
          (s.nhle_number ? '<div class="meta-item"><dt>National Heritage List</dt><dd class="mono">' + esc(s.nhle_number) + "</dd></div>" : "") +
          (s.her_number ? '<div class="meta-item"><dt>HER reference</dt><dd class="mono">' + esc(s.her_number) + "</dd></div>" : "") +
        "</dl>" +
      "</details>" +
      '<details class="site-fold" id="site-chart-section"><summary>Chart of the dates (' + siteDates.length + ')</summary>' +
      '<div class="site-chart-box"><h3>Site Chronology Chart (Calibrated 95% probability ranges)</h3>' +
        '<p class="cell-sub" style="margin-bottom:10px;">Each row shows one date and its calibrated range.</p>' +
        renderSiteChartSvg(siteDates, siteChartShowAll) +
      "</div></details>" +
      '<details class="site-fold" id="site-claims-fold"><summary id="site-claims-summary">Published claims (' + siteClaims.length + ')</summary>' +
      '<div id="site-claims-section"><p class="cell-sub">Loading claim assessments…</p></div></details>' +
      siteDatesTableHtml(siteDates);

    siteChartShowAll = false;
    function wireChartToggle() {
      host.querySelectorAll(".site-chart-toggle").forEach(b => b.addEventListener("click", () => {
        siteChartShowAll = b.dataset.all !== "1";
        const box = document.querySelector("#site-chart-section .site-chart-box");
        const h = box.querySelector("h3").outerHTML + box.querySelector("p").outerHTML;
        box.innerHTML = h + renderSiteChartSvg(siteDates, siteChartShowAll);
        wireChartToggle();
        wireSiteChartRows();
      }));
    }
    wireChartToggle();
    wireSiteChartRows();
    wireSummaryChart(summaryData);

    document.getElementById("site-show-map")?.addEventListener("click", () => {
      state.search = ""; state.county = ""; state.period = ""; state.material = ""; state.method = "";
      state.certainty = ""; state.verdict = ""; state.check = ""; state.model = "";
      state.site = "";
      if (!Number(s.date_count)) state.showUndated = true;
      state.winStart = null; state.winEnd = null; state.timelineSpan = "all";
      document.querySelectorAll(".preset-btn").forEach(x => x.classList.toggle("is-active", x.dataset.span === "all"));
      syncFilterInputs(); updateTimelineLabel();
      switchView("explore", false);
      applyFiltersAndRender(true);
      setTimeout(() => {
        document.getElementById("wessex-map").closest(".map-stage")?.scrollIntoView({ block: "start" });
        if (leafletMap && state.mapLayer !== "offline") {
          leafletMap.invalidateSize();
          leafletMap.setView([Number(s.lat), Number(s.lon)], 13);
          markerLayer.eachLayer(m => {
            if (m.siteIds && m.siteIds.includes(s.site_id)) {
              if (m.siteIds.length > 1) m.openPopup(); else m.openTooltip();
            }
          });
        }
      }, 120);
    });
    bindCiteLinks(host);
    host.querySelectorAll("tr[data-lab]").forEach(el => {
      el.addEventListener("click", () => openDateDrawer(el.dataset.lab));
    });
    wireSiteFolds();

    ensurePairingsLoaded().then(() => {
      const ch = document.getElementById("site-claims-section");
      if (!ch || state.activeSiteId !== siteId) return;
      const displayClaims = siteClaims.slice();
      const currentSummary = window.WessexSiteSummary ? window.WessexSiteSummary.summariseSite(s, { sites: SITES, dates: DATES, claims: CLAIMS, pairings: PAIRINGS, sources: SOURCES }) : null;
      const summaryEstimates = new Map((currentSummary ? currentSummary.estimates : []).map(e => [e.claim_id, e]));
      for (const id of summaryEstimates.keys()) {
        const c = claimById.get(id);
        if (c && !displayClaims.includes(c)) displayClaims.push(c);
      }
      for (const d of siteDates) {
        for (const p of pairingsByLab.get(d.lab_code) || []) {
          const c = claimById.get(p.claim_id);
          if (c && !displayClaims.includes(c) && s.related_site_ids) displayClaims.push(c);
        }
      }
      if (!displayClaims.length) {
        ch.innerHTML = '<h3 style="font-family:var(--font-serif);">Published Chronological Claims (0)</h3><p class="cell-sub">No published chronological claims are linked to this site yet.</p>';
      } else {
        ch.innerHTML = '<h3 style="font-family:var(--font-serif);">Published Chronological Claims (' + displayClaims.length + ")</h3>" +
          displayClaims.map(c => {
            const ps = (pairingsByClaim.get(c.claim_id) || []).filter(p => c.site_id === siteId || dateByLab.get(p.lab_code)?.site_id === siteId);
            const vCounts = {};
            for (const p of ps) vCounts[p.final_verdict] = (vCounts[p.final_verdict] || 0) + 1;
            const vPills = Object.entries(vCounts).map(([v, n]) => verdictBadge(v) + ' <span class="mono" style="margin-right:8px;">&times;' + n + "</span>").join(" ");
            return '<div class="claim-card" id="claim-' + esc(c.claim_id) + '">' +
              '<p class="cell-sub mono">' + esc(c.claim_id) + (c.site_id !== siteId ? ' &middot; recorded under <a href="#site/' + encodeURIComponent(c.site_id) + '">' + esc(c.site_name) + "</a>" : "") + "</p>" +
              "<h4>" + linkCitations(c.claim_text) + "</h4>" +
              (summaryEstimates.has(c.claim_id) && summaryEstimates.get(c.claim_id).estimate ?
                '<p class="cell-sub claim-summary-estimate">' + esc(summaryEstimates.get(c.claim_id).label) + ": " + esc(summaryEstimates.get(c.claim_id).estimate.replace(/\s*[–—-]\s*/g, " to ")) + "</p>" : "") +
              '<div class="claim-meta">' + (c.claimed_range ? "Claimed range: <strong>" + esc(c.claimed_range) + "</strong> &middot; " : "") +
                (c.source_citation ? linkCitations(c.source_citation) : "") + (c.source_page ? " (" + esc(c.source_page) + ")" : "") + "</div>" +
              (ps.length ? '<div class="badge-stack">' + vPills + "</div>" : '<span class="badge badge-stone">No dates paired yet</span>') +
            "</div>";
          }).join("");
      }
      bindCiteLinks(ch);
      const sum = document.getElementById("site-claims-summary");
      if (sum) sum.textContent = "Published claims (" + displayClaims.length + ")";
      if (window.WessexSiteSummary) {
        const box = document.getElementById("site-summary");
        if (box) {
          const refreshed = window.WessexSiteSummary.summariseSite(s, { sites: SITES, dates: DATES, claims: CLAIMS, pairings: PAIRINGS, sources: SOURCES });
          box.outerHTML = renderSiteSummary(refreshed);
          wireSummaryChart(refreshed);
        }
      }
      wireSiteFolds();
      const pending = state.pendingSiteTarget;
      if (pending && pending.siteId === siteId) {
        openSiteTarget(pending.kind, pending.id);
        state.pendingSiteTarget = null;
      }
    });
  }

  // ==================== WHAT WE'RE UNSURE OF ====================
  const UNSURE_DEFS = [
    {
      id: "conflicts",
      label: "Published age/error conflicts",
      explain: "Dates where two or more published sources disagree on the uncalibrated age, error, or laboratory-code identity, and the disagreement remains unresolved here.",
      getRows: () => Promise.resolve(DATES.filter(d => d.measurement_certainty === "Published values conflict")),
      kind: "date",
    },
    {
      id: "misprints",
      label: "Resolved misprints",
      explain: "Dates where a publication or database misprinted the age, error, or laboratory code, but primary reports and calibrated ranges establish the intended value.",
      getRows: () => Promise.resolve(DATES.filter(d => d.measurement_certainty === "Misprint resolved")),
      kind: "date",
    },
    {
      id: "secondhand",
      label: "Known second-hand only",
      explain: "Dates known only from an abstract, snippet, secondary citation, or aggregator database; the full primary publication has not been read.",
      getRows: () => Promise.resolve(DATES.filter(d => d.measurement_certainty === "Known second-hand or compilation only")),
      kind: "date",
    },
    {
      id: "openended",
      label: "Incomplete or open-ended",
      explain: "Failed measurements, missing error terms, modern post-bomb samples, or open-ended minimum ages (such as >47,000 BP).",
      getRows: () => Promise.resolve(DATES.filter(d => d.measurement_certainty === "Incomplete or open-ended")),
      kind: "date",
    },
    {
      id: "cannottell",
      label: "‘Cannot tell’ assessments",
      explain: "Date–claim pairings where the available published detail is not enough to judge whether the date supports the claim.",
      getRows: () => ensurePairingsLoaded().then(ps => ps.filter(p => p.final_verdict === "Cannot tell")),
      kind: "pairing",
    },
    {
      id: "unassessed",
      label: "Dates not yet assessed",
      explain: "Published dates recorded in the catalogue that have not yet been paired with a specific chronological claim.",
      getRows: () => Promise.resolve(DATES.filter(d => !d.pairing_count)),
      kind: "date",
    },
    {
      id: "singlecheck",
      label: "Not in the independent check",
      explain: "Assessments that the second AI-assisted reading did not cover. Only 607 of the 4,404 assessments were in that check, and in the later of its two rounds, weighted to the whole set, the two readings agreed on about 79% of verdicts, so some of these would probably be judged differently by a second reader. The line between Sound and Usable with a caveat is the least certain.",
      getRows: () => ensurePairingsLoaded().then(ps => ps.filter(p => (p.independent_check || p.check_status) === "Not in the check")),
      kind: "pairing",
    },
    {
      id: "differed",
      label: "Checkers differed",
      explain: "Assessments where the second AI-assisted reading and the earlier verdict differed. Some were changed and some were kept. This does not mean every other assessment was verified.",
      getRows: () => ensurePairingsLoaded().then(ps => ps.filter(p => String(p.independent_check || "").startsWith("Checkers differed"))),
      kind: "pairing",
    },
  ];

  function renderUnsureTabs() {
    const mc = META.measurement_certainty || {};
    const vc = META.verdict_counts || {};
    const cc = META.check_counts || {};
    const counts = {
      conflicts: mc["Published values conflict"] || 0,
      misprints: mc["Misprint resolved"] || 0,
      secondhand: mc["Known second-hand or compilation only"] || 0,
      openended: mc["Incomplete or open-ended"] || 0,
      cannottell: vc["Cannot tell"] || 0,
      unassessed: (META.counts && META.counts.dates_unassessed) || 0,
      singlecheck: cc["Not in the check"] || 0,
      differed: (cc["Checkers differed, changed"] || 0) + (cc["Checkers differed, kept"] || 0),
    };
    const host = document.getElementById("unsure-tabs");
    host.innerHTML = UNSURE_DEFS.map(t =>
      '<button type="button" class="unsure-tab' + (state.unsureTab === t.id ? " is-active" : "") + '" data-utab="' + t.id + '">' +
      esc(t.label) + " (" + counts[t.id].toLocaleString() + ")</button>"
    ).join("");
    host.querySelectorAll(".unsure-tab").forEach(b => {
      b.addEventListener("click", () => {
        state.unsureTab = b.dataset.utab;
        state.unsurePage = 1;
        renderUnsureView();
      });
    });
  }

  function renderUnsureView() {
    renderUnsureTabs();
    const def = UNSURE_DEFS.find(t => t.id === state.unsureTab) || UNSURE_DEFS[0];
    document.getElementById("unsure-explain").textContent = def.explain;
    const thead = document.getElementById("unsure-thead");
    const tbody = document.getElementById("unsure-tbody");
    const pag = document.getElementById("unsure-pagination");
    tbody.innerHTML = '<tr><td colspan="5" style="padding:20px;color:#5d635e;">Loading records…</td></tr>';

    def.getRows().then(rows => {
      const pageSize = 40;
      const total = rows.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      if (state.unsurePage > totalPages) state.unsurePage = totalPages;
      const start = (state.unsurePage - 1) * pageSize;
      const slice = rows.slice(start, start + pageSize);

      if (def.kind === "date") {
        thead.innerHTML = "<tr><th>Lab code</th><th>Site</th><th>Measurement</th><th>Primary source</th><th>Detail</th></tr>";
        tbody.innerHTML = slice.map(d => {
          const detail = d.discrepancy_note || d.minor_print_differences || d.calibration_note || d.notes || "See catalogue entry for full context.";
          return '<tr data-lab="' + esc(d.lab_code) + '" tabindex="0">' +
            '<td><span class="lab-link">' + esc(d.lab_code) + "</span></td>" +
            "<td><strong>" + esc(d.site_name) + '</strong><span class="cell-sub">' + esc(d.county || "") + "</span></td>" +
            '<td class="mono">' + (d.dating_method === "Luminescence (OSL)" ? esc(d.published_cal_range || "OSL") : esc(d.uncal_age_bp) + (d.uncal_error ? " &plusmn; " + esc(d.uncal_error) + " BP" : "")) + "</td>" +
            "<td>" + linkCitations(d.first_source_citation || "Not recorded") + "</td>" +
            "<td>" + linkCitations(detail) + "</td>" +
          "</tr>";
        }).join("");
      } else {
        thead.innerHTML = "<tr><th>Lab code</th><th>Site &amp; claim</th><th>Assessment</th><th>Model / independent check</th><th>Reasoning</th></tr>";
        tbody.innerHTML = slice.map(p => {
          const d = dateByLab.get(p.lab_code) || {};
          const c = claimById.get(p.claim_id) || {};
          return '<tr data-lab="' + esc(p.lab_code) + '" tabindex="0">' +
            '<td><span class="lab-link">' + esc(p.lab_code) + "</span></td>" +
            "<td><strong>" + esc(d.site_name || "") + '</strong><span class="cell-sub">' + linkCitations(c.claim_text || p.claim_id) + "</span></td>" +
            "<td>" + verdictBadge(p.final_verdict) + "</td>" +
            "<td>" + modelBadge(p.claim_relies_on_model) + " " + checkBadge(p.independent_check || p.check_status) + "</td>" +
            "<td>" + linkCitations(p.reasoning || "") + "</td>" +
          "</tr>";
        }).join("");
      }

      bindCiteLinks(tbody);
      tbody.querySelectorAll("tr[data-lab]").forEach(tr => {
        tr.addEventListener("click", (e) => {
          if (e.target.closest(".cite-link")) return;
          openDateDrawer(tr.dataset.lab);
        });
      });

      pag.innerHTML = "<span>Showing " + (total ? (start + 1) + "–" + Math.min(total, start + pageSize) + " of " : "") + total.toLocaleString() + " records</span>" +
        '<div class="page-btns">' +
        '<button type="button" class="btn-subtle" id="upg-prev"' + (state.unsurePage <= 1 ? " disabled" : "") + ">&larr; Previous</button>" +
        '<button type="button" class="btn-subtle" id="upg-next"' + (state.unsurePage >= totalPages ? " disabled" : "") + ">Next &rarr;</button>" +
        "</div>";
      document.getElementById("upg-prev")?.addEventListener("click", () => { state.unsurePage--; renderUnsureView(); });
      document.getElementById("upg-next")?.addEventListener("click", () => { state.unsurePage++; renderUnsureView(); });
    });
  }

  // ==================== SOURCES VIEW ====================
  function renderSourcesView() {
    const sourceNote = document.getElementById("sources-link-note");
    if (sourceNote) sourceNote.textContent = "242 of the 566 source records have no web link and 324 do. Many sources are books, older journal articles, unpublished reports or theses for which no DOI or stable online address was recorded. A record without a link still gives the bibliographic reference, and the absence of a link does not mean the source was not read.";
    const q = (document.getElementById("sources-search").value || "").trim().toLowerCase();
    const acc = document.getElementById("sources-access-filter").value;
    const list = SOURCES.filter(s => {
      if (acc && s.access_label !== acc) return false;
      if (q) {
        const hay = ((s.short_citation || "") + " " + (s.full_reference || "") + " " + (s.title || "") + " " + (s.authors || "") + " " + (s.year || "")).toLowerCase();
        if (!hay.includes(q) && !(normSearch(q) && normSearch(hay).includes(normSearch(q)))) return false;
      }
      return true;
    });
    const host = document.getElementById("sources-list");
    host.innerHTML = list.map(s => {
      const badgeCls = s.access_level === "full_text" ? "badge-sage" : s.access_level === "abstract_only" ? "badge-bronze" : "badge-slate";
      const first = String(s.doi_or_url || "").split(/\s*;\s+/)[0].trim();
      const link = /^10\.\d{4,9}\/\S+$/.test(first) ? "https://doi.org/" + first : first;
      const url = /^https?:\/\/\S+$/i.test(link) ? ' &middot; <a href="' + esc(link) + '" target="_blank" rel="noopener">Publisher / DOI</a>' : "";
      const hl = state.activeSourceId === s.source_id ? " is-highlighted" : "";
      return '<div class="source-item' + hl + '" id="src-' + esc(s.source_id) + '">' +
        '<div class="source-head">' +
          '<span class="source-short">' + esc(s.short_citation) + "</span>" +
          '<span class="badge ' + badgeCls + '">' + esc(s.access_label) + "</span>" +
        "</div>" +
        '<p class="source-ref">' + esc(s.full_reference || s.title || "") + url + "</p>" +
      "</div>";
    }).join("");

    if (state.activeSourceId) {
      const el = document.getElementById("src-" + state.activeSourceId);
      if (el) el.scrollIntoView({ block: "center" });
    }
  }

  function jumpToSource(sourceId) {
    closeDateDrawer(true);
    state.activeSourceId = sourceId;
    document.getElementById("sources-search").value = "";
    document.getElementById("sources-access-filter").value = "";
    switchView("sources", true);
  }

  function bindCiteLinks(root) {
    root.querySelectorAll(".cite-link[data-source-id]").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        jumpToSource(btn.dataset.sourceId);
      });
    });
  }

  // ==================== METHOD & GLOSSARY ====================
  const LOCATION_TEXT = "The published grid reference, its source and its precision are recorded for each located site in data/sites.csv (os_grid_ref, coord_source, coord_url and coord_precision). A ten-figure reference normally identifies a 1 m square, an eight-figure reference a 10 m square, a six-figure reference a 100 m square and a four-figure reference a 1,000 m square. The plotted point is the centre of the square. Where a reference describes an excavation area, or where sources disagree, the precision and notes say so.";
  const SOURCE_LINK_TEXT = "242 of the 566 source records have no web link and 324 do. Many sources are books, older journal articles, unpublished reports or theses for which no DOI or stable online address was recorded. A record without a link still gives the bibliographic reference, and the absence of a link does not mean the source was not read.";
  const SAMPLING_TEXT = "The checked group was not a random sample of all assessments: the first round covered all verdicts changed since version 3, all newly added version 4 assessments and a random sample of unchanged caveats; the second was a stratified sample across the four verdicts. Differences between checked and unchecked assessments therefore do not by themselves show a problem.";
  function renderMethodExtras() {
    const host = document.getElementById("method-content");
    const anchor = Array.from(host.querySelectorAll("h3")).find(x => x.textContent === "Statistical models");
    const sec = document.createElement("section");
    sec.id = "method-verdict-totals";
    sec.innerHTML = '<h3>Verdict totals</h3><p>Loading assessment counts…</p>';
    host.insertBefore(sec, anchor || null);
    const C = META.counts || {};
    const loc = document.createElement("section");
    loc.innerHTML = "<h3 id=\"method-site-summaries\">Site summaries</h3><p>Each site page starts with a summary generated automatically from the catalogue. It is not a separate assessment. For a site with dates, it has four short lines: When, How reliable, Best-supported claims, and Watch for. A site with no dates has one line saying who records what about it, and that no date in the catalogue tests it.</p><p>When. Dates that a source or an existing assessment identifies as later material that got into an older feature, and measurements that were withdrawn, are left out of this line and mentioned once after it. Where at least four of the remaining dates have a midpoint, the line gives the shortest stretch that contains half of those midpoints, rounded to the nearest ten years, and counts the midpoints earlier or later than that stretch. A midpoint is the middle of a calibrated range, so where that stretch is narrow (150 years or less) the line also gives the span covered by the calibrated ranges of the same dates. The dates are described as dates of the samples, not of building or use. Sites with one to three dates are described in a sentence each.</p><p>How reliable. This is counted by date, leaving out later material in older features and withdrawn measurements. A date counts as sound evidence only if it has a Sound assessment for a claim that dates an event or a duration. A Sound assessment of a claim that a measurement was rejected, anomalous, intrusive or residual, or of an alternative model, does not count as sound evidence about the monument; such a date is counted as usable with care if it has no other Sound assessment. Otherwise a date is usable with care if any assessment is Usable with a caveat, unsettled if the assessments are Cannot tell, and not reliable only if every assessment is Not reliable for this claim. Dates with no assessment are counted as not assessed.</p><p>Best-supported claims. Every claim with at least one Sound assessment was read and sorted by hand into one of these kinds: dates an event; dates a duration; an alternative, preliminary or superseded model; a claim that a measurement was rejected, anomalous, intrusive or residual; or a comparison or other statement. Only claims that date an event or a duration can be shown as best supported. Claims about the same event are shown together on one line. Where several publications give numerical estimates, the summary gives the overall spread of those estimates and names the publications. Each publication's own estimate is listed in Published claims on the same site page. At most three different events are shown, those with the most Sound assessments first. A claim recorded under a site but about another monument is not shown as best supported for that site. If the only Sound claims are alternative models, the summary says so and gives the authors' preferred estimate from the catalogue, with its own level of support. If no claim qualifies, the summary says that no published claim here has a date that is sound evidence for it, and, where one claim is clearly the main published estimate and is usable with care, names that claim as usable with care. A claim with a Sound assessment that has not been sorted is not shown, and the build check fails.</p><p>Watch for. The commonest caveat among the dates that are usable with care is named when the written reasons can be grouped by rule and one kind applies to at least three dates and at least 30% of those dates. The grouping was checked against 90 randomly chosen assessments and agreed with a manual reading in 73 of them (81%). The line also mentions dates with conflicting published values, dates known only from a second-hand source, older material found in a later feature, and, in shorter summaries, assessments that link dates and claims recorded under different site entries. Longer summaries leave out some minor details, such as the number of luminescence dates and the generic note about links between sites, so that they remain readable.</p><p>Later and older material. Each date can carry a note, added from the source or an existing assessment and never inferred from the date alone: later material that got into an older feature (which doesn't date the feature), older material found in a later feature, genuine later activity such as a later burial, or a withdrawn measurement. The note is shown beside the context wherever the date appears, and such dates can be found by searching. On a site page, later material found in older features and withdrawn measurements are listed in their own groups. On the charts they are drawn as hollow or dashed marks, and genuine later activity as faded marks. The site chart starts at a range focused on the main dates; a button shows the full range, including outliers. Some out-of-place samples (later material in an older feature, or older material in a later one) are rated Sound only for the report's finding about that sample; charts and summaries label these samples accordingly, and they are not counted as sound evidence for dating the monument.</p><p>The small chart places dates at their midpoints and colours them by their best assessment. Its default view centres on the main dates. Dates outside that view are not drawn, and text at either end says how many are not shown. The full-range button shows every date with a midpoint. The caption counts the dates drawn in the current view.</p><h3>Site locations</h3><p>" + (C.sites_mapped || 0) + " of " + (C.sites || 0) + " site entries have a published grid reference; " + (C.sites_unmapped || 0) +
      " combined entry, Wilsford Down / Fargo Wood, covers two places that are mapped separately.</p><p>" + esc(LOCATION_TEXT) + "</p>" +
      "<h3>Material groups</h3><p>Luminescence measurements are classified first. Radiocarbon samples are then classified from the dated material and the recorded species. Bone whose species is not reported has its own group. Soil, peat and sediment dated by radiocarbon are kept separate from sediment dated by luminescence.</p>" +
      "<h3>Source links</h3><p>" + esc(SOURCE_LINK_TEXT) + "</p>" +
      '<p>The data and viewer code are available in the <a href="https://github.com/TimDaw37/wessex-neolithic-dates" target="_blank" rel="noopener">Wessex Neolithic Dates repository on GitHub</a>.</p>';
    const lic = document.getElementById("method-licence");
    host.insertBefore(loc, lic || null);

    ensurePairingsLoaded().then(ps => {
      const verdicts = ["Sound", "Usable with a caveat", "Not reliable for this claim", "Cannot tell"];
      const checks = ["Checked and agreed", "Checkers differed, changed", "Checkers differed, kept", "Not in the check"];
      for (const p of ps) {
        if (!verdicts.includes(p.final_verdict)) verdicts.push(p.final_verdict);
        const k = p.independent_check || p.check_status;
        if (!checks.includes(k)) checks.push(k);
      }
      let out = "<h3>Verdict totals</h3><p>All " + ps.length.toLocaleString() + " date–claim assessments, by verdict and independent-check status.</p><p>Since version 4.1, nine assessments of interpretations in Marshall et al. 2012, Table 5, were changed from Usable with a caveat to Sound. They are Sound only for identifying later or older material in a feature; they do not date the monument.</p>" +
        '<div class="table-wrap"><table class="catalogue-table verdict-totals"><thead><tr><th>Verdict</th>' + checks.map(k => "<th>" + esc(k) + "</th>").join("") + "<th>Total</th></tr></thead><tbody>";
      for (const v of verdicts) {
        const row = ps.filter(p => p.final_verdict === v);
        out += "<tr><th scope='row'>" + esc(v) + "</th>" + checks.map(k => "<td>" + row.filter(p => (p.independent_check || p.check_status) === k).length.toLocaleString() + "</td>").join("") + "<td><strong>" + row.length.toLocaleString() + "</strong></td></tr>";
      }
      out += "<tr><th scope='row'>Total</th>" + checks.map(k => "<td><strong>" + ps.filter(p => (p.independent_check || p.check_status) === k).length.toLocaleString() + "</strong></td>").join("") + "<td><strong>" + ps.length.toLocaleString() + "</strong></td></tr></tbody></table></div>";
      sec.innerHTML = out + "<p>" + esc(SAMPLING_TEXT) + "</p>";
    }).catch(() => { sec.innerHTML = "<h3>Verdict totals</h3><p>The assessment counts could not be loaded.</p>"; });
  }

  function renderMethodView() {
    const C = META.counts || {};
    const cc = META.check_counts || {};
    document.getElementById("method-content").innerHTML =
      "<h2>Method, Limits, and Glossary</h2>" +
      "<p>This open catalogue brings together <strong>" + (C.dates || 0).toLocaleString() + " published scientific dates</strong> (" +
        (C.dates_radiocarbon || 0).toLocaleString() + " radiocarbon and " + (C.dates_osl || 0).toLocaleString() + " luminescence) across <strong>" +
        (C.sites_wessex || C.sites || 0).toLocaleString() + " sites in Wessex</strong> plus <strong>" +
        (C.sites_preseli || 0).toLocaleString() + " sites in the Preseli bluestone sources (outside Wessex)</strong> (total " + (C.sites || 0).toLocaleString() + " sites), paired against <strong>" + (C.claims || 0).toLocaleString() + " published chronological claims</strong> (" +
        (C.pairings || 0).toLocaleString() + " date–claim assessments) from <strong>" + (C.sources || 0).toLocaleString() + " bibliographic sources</strong> (" +
        (C.sources_full_text || 0).toLocaleString() + " read in full text).</p>" +

      "<p><strong>Preseli bluestone sources (outside Wessex):</strong> Six sites in north Pembrokeshire (Craig Rhos-y-felin, Carn Goedog, Waun Mawn, Carn Menyn, Castell Mawr and Bayvil Farm) are included because they are the geological sources and related sites of Stonehenge’s bluestones; they are labelled separately and kept out of the Wessex county totals.</p>" +
      "<h3>Two separate certainty labels</h3>" +
      "<p>Every record carries two independent labels that are never collapsed into a single score:</p>" +
      "<ul>" +
        "<li><strong>1. Measurement record:</strong> how securely the printed age and error were read from the literature. <em>Read in full-text source</em> means the record was transcribed from the full text of the cited publication rather than an abstract or database compilation; it does not mean every original laboratory certificate was independently re-checked. Minor differences in print (such as isotope rounding, context-number slips, or differing published calibrations) are shown separately without altering this label.</li>" +
        "<li><strong>2. Claim assessment:</strong> whether a specific date reliably supports a specific published claim (<em>Sound</em>, <em>Usable with a caveat</em>, <em>Not reliable for this claim</em>, or <em>Cannot tell</em>). One date can be sound for one claim and unreliable for another.</li>" +
      "</ul>" +

      "<h3>Independent check</h3>" +
      "<p>A second AI-assisted reading, made without sight of the first verdicts and not by a human specialist, covered " + ((cc["Checked and agreed"] || 0) + (cc["Checkers differed, changed"] || 0) + (cc["Checkers differed, kept"] || 0)).toLocaleString() + " of the " + (C.pairings || 0).toLocaleString() + " date–claim assessments. " +
        (cc["Checked and agreed"] || 0).toLocaleString() + " were checked and agreed, " +
        (cc["Checkers differed, changed"] || 0).toLocaleString() + " were changed after the readers differed, and " +
        (cc["Checkers differed, kept"] || 0).toLocaleString() + " were kept after the readers differed. The other " +
        (cc["Not in the check"] || 0).toLocaleString() + " were not in the check. In the later of its two rounds, weighted to the whole set, the two readings agreed on about 79% of verdicts, so some verdicts outside the check would probably be judged differently by a second reader. The line between Sound and Usable with a caveat is the least certain. Not every assessment has been independently verified.</p>" +

      "<h3>Statistical models</h3>" +
      "<p>Each assessment also says whether the claim relies on a statistical model: yes, no, or not known. This label is separate from the verdict and does not change it. A claim that relies on a model is not, for that reason alone, less reliable.</p>" +

      "<h3>Limits and AI disclosure</h3>" +
      "<p>Extraction, cross-checking, and text drafting were carried out using AI-assisted workflows under the direction of Tim Daw (sarsen.org). The catalogue is not peer reviewed. " +
        (C.dates_unassessed || 0).toLocaleString() + " dates have not yet been paired with a chronological claim. " +
        (C.sites_unmapped || 0) + " combined site entry has no single grid reference; its component locations are mapped separately.</p>" +

      "<h3 id=\"method-exception\">Exception for 15 Bulford assessments</h3><p>Normally, a date known only second-hand cannot support an assessment rated Sound. Fifteen assessments of Bulford dates are kept as Sound as a deliberate exception by the compiler: BU-A004, BU-A005, BU-A007, BU-A008, BU-A009, BU-A010, BU-A011, BU-A012, BU-A014, BU-A016, BU-A017, BU-A018, BU-A019, BU-A020 and BU-A021. The measurements were read in the full text of Greaney's 2022 thesis, which lists them from the unpublished Wessex Archaeology 2019 report, which has not been obtained. Each of these assessments, and each date record, carries a note saying so.</p>" +
      "<h3 id=\"method-licence\">Licence</h3><p>Data and documentation: <a href=\"licences.html#cc-by\" target=\"_blank\" rel=\"noopener\">Creative Commons Attribution 4.0 International</a> (CC BY 4.0), except as stated below. Please credit Tim Daw. This licence covers this compilation and its original text; it doesn't claim rights over the cited publications. Viewer code: <a href=\"licences.html#mit\" target=\"_blank\" rel=\"noopener\">MIT Licence</a>. See the <a href=\"licences.html#scope\" target=\"_blank\" rel=\"noopener\">scope of the data licence</a>.</p><p><strong>Entries taken from the CBA Radiocarbon Index are under its own terms, not CC BY 4.0.</strong> The Archaeology Data Service (ADS) record for the <a href=\"https://doi.org/10.5284/1017767\" target=\"_blank\" rel=\"noopener\">CBA Radiocarbon Index</a> states that its data copyright belongs to the Council for British Archaeology and English Heritage, unless otherwise stated, and that the work is licensed under the <a href=\"https://archaeologydataservice.ac.uk/about/policies/use-access-to-data/ads-terms-of-use-and-access/\" target=\"_blank\" rel=\"noopener\">ADS Terms of Use and Access</a>. Those ADS terms are for research, learning and teaching; they require acknowledgement, require contributions made by adapting the material to be distributed in the public domain, and do not allow the material to be sold to a third party.</p><p>In data/dates.csv, 36 dates have the CBA Radiocarbon Index as their first source: filter first_source_id for CBA2012. The same source code is the source_id of 7 claims in data/claims.csv and 50 assessments in data/pairings.csv.</p><p>Other records also take or quote details from the index, or mention it only for comparison. For example, NPL-239 and NPL-240 take their radiocarbon ages from it but name another first source. To find all records that mention the index, search the downloaded files for \"CBA\": this finds 223 dates (the 36 above and 187 others), 35 sites, 7 claims and 64 assessments.</p>" +
      "<h3>Glossary</h3>" +
      '<dl class="glossary-list">' +
        '<div class="glossary-item"><dt>Radiocarbon years (BP)</dt><dd>Uncalibrated laboratory ages expressed as years “Before Present” (conventionally AD 1950), written with a one-standard-deviation error such as 4330 &plusmn; 18 BP. They must be calibrated to obtain calendar dates.</dd></div>' +
        '<div class="glossary-item"><dt>Calibrated range (95% / 68% probability)</dt><dd>The calendar date span (cal BC or cal AD) produced by matching a radiocarbon age against the tree-ring calibration curve. The 95% range gives the broad probable interval; the 68% range marks the tighter core.</dd></div>' +
        '<div class="glossary-item"><dt>IntCal20</dt><dd>The current international Northern Hemisphere terrestrial radiocarbon calibration curve (Reimer et al. 2020), used here so every date can be compared on one consistent footing alongside its originally published range.</dd></div>' +
        '<div class="glossary-item"><dt>Luminescence (OSL)</dt><dd>Optically Stimulated Luminescence dating measures when mineral grains (usually quartz) were last exposed to sunlight before burial, reported directly in calendar years rather than radiocarbon years.</dd></div>' +
        '<div class="glossary-item"><dt>Terminus post quem / ante quem</dt><dd>A <em>terminus post quem</em> (TPQ) is an earliest possible date: the event happened on or after the date of the sample. A <em>terminus ante quem</em> (TAQ) is a latest possible date: the event happened before the sample was deposited.</dd></div>' +
        '<div class="glossary-item"><dt>δ¹³C, δ¹⁵N and C:N</dt><dd>Stable isotope and collagen-quality measurements used to check sample preservation and diet (for example, whether marine or freshwater fish could make a human bone appear older than it is).</dd></div>' +
        '<div class="glossary-item"><dt>British Museum 1980–84 fault window</dt><dd>Between 1980 and 1984 (codes BM-1700 to BM-2315) a laboratory calibration error made many British Museum dates too young by roughly 200–300 years. Revised values carry an R or N suffix (Bowman et al. 1990).</dd></div>' +
        '<div class="glossary-item"><dt>Claim relies on a statistical model</dt><dd>Yes means the published claim depends on a statistical model, such as a Bayesian model that combines many dates. No means it does not. Not known means the sources read do not show which. This is separate from whether the date supports the claim.</dd></div>' +
        '<div class="glossary-item"><dt>Independent check</dt><dd>Whether a second AI-assisted reading, made without sight of the first verdict, covered the assessment. <em>Checked and agreed</em> means the two readings gave the same verdict. <em>Checkers differed, changed</em> means they differed and the verdict was changed. <em>Checkers differed, kept</em> means they differed and the earlier verdict was kept. <em>Not in the check</em> means this assessment was not among those re-read. Most assessments were not in the check.</dd></div>' +
        '<div class="glossary-item"><dt>Ordnance Survey grid reference</dt><dd>British National Grid coordinates (such as SU 122 421) published in excavation reports, the National Heritage List for England, or Historic Environment Records, converted to latitude and longitude for mapping.</dd></div>' +
      "</dl>";
    renderMethodExtras();
  }

  // ==================== NAVIGATION & DEEP LINKS ====================
  function switchView(viewName, pushHash) {
    state.view = viewName;
    document.querySelectorAll(".view").forEach(v => {
      const active = v.id === "view-" + viewName;
      v.hidden = !active;
      v.classList.toggle("is-active", active);
    });
    document.querySelectorAll(".nav-tab").forEach(t => {
      const match = t.dataset.view === viewName || (viewName === "site-detail" && t.dataset.view === "sites");
      t.classList.toggle("is-active", match);
    });
    if (viewName === "explore" && leafletMap) {
      setTimeout(() => leafletMap.invalidateSize(), 60);
    } else if (viewName === "sites") {
      renderSitesIndex();
    } else if (viewName === "unsure") {
      renderUnsureView();
    } else if (viewName === "sources") {
      renderSourcesView();
    }
    if (pushHash) updateUrlHash();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function updateUrlHash() {
    if (state.view === "site-detail" && state.activeSiteId) {
      window.history.replaceState(null, "", "#site/" + encodeURIComponent(state.activeSiteId));
      return;
    }
    if (state.view === "sources" && state.activeSourceId) {
      window.history.replaceState(null, "", "#sources/" + encodeURIComponent(state.activeSourceId));
      return;
    }
    if (state.view !== "explore") {
      window.history.replaceState(null, "", "#" + state.view);
      return;
    }
    const p = new URLSearchParams();
    if (state.search) p.set("q", state.search);
    if (state.county) p.set("county", state.county);
    if (state.period) p.set("period", state.period);
    if (state.material) p.set("material", state.material);
    if (state.method) p.set("method", state.method);
    if (state.certainty) p.set("certainty", state.certainty);
    if (state.verdict) p.set("verdict", state.verdict);
    if (state.check) p.set("check", state.check);
    if (state.model) p.set("model", state.model);
    if (state.site) p.set("site", state.site);
    if (state.showUndated) p.set("undated", "1");
    if (state.timelineSpan && state.timelineSpan !== "neolithic") p.set("span", state.timelineSpan);
    if (state.winStart !== null) p.set("from", String(state.winStart));
    if (state.winEnd !== null) p.set("to", String(state.winEnd));
    const qs = p.toString();
    window.history.replaceState(null, "", qs ? "#explore?" + qs : "#explore");
  }

  function applyHash() {
    if (drawerReturn && !location.hash.startsWith("#date/")) {
      drawerReturn = null;
      hideDateDrawer();
    }
    closeChartChooser();
    const h = window.location.hash || "#explore";
    if (h.startsWith("#date/")) {
      const lab = decodeURIComponent(h.slice(6));
      const d = DATES.find(x => x.lab_code === lab);
      if (d && state.view !== "site-detail") {
        openSitePage(d.site_id);
        const fold = document.getElementById("site-dates-section");
        if (fold) fold.open = true;
      } else {
        const fold = document.getElementById("site-dates-section");
        if (fold) fold.open = true;
      }
      openDateDrawer(lab, { deepLink: true });
      return;
    }
    if (h.startsWith("#claim/")) {
      const cid = decodeURIComponent(h.slice(7));
      const claim = CLAIMS.find(c => c.claim_id === cid);
      if (claim) {
        state.pendingSiteTarget = { siteId: claim.site_id, kind: "claim", id: cid };
        openSitePage(claim.site_id);
      }
      return;
    }
    if (h.startsWith("#site/")) {
      const rest = decodeURIComponent(h.slice(6));
      const parts = rest.split("/");
      openSitePage(parts[0]);
      if (parts[1] === "claim" && parts[2]) state.pendingSiteTarget = { siteId: parts[0], kind: "claim", id: parts.slice(2).join("/") };
      if (parts[1] === "dates") {
        const fold = document.getElementById("site-dates-section");
        if (fold) fold.open = true;
      }
      return;
    }
    if (h.startsWith("#sources/")) {
      state.activeSourceId = decodeURIComponent(h.slice(9));
      switchView("sources", false);
      return;
    }
    if (h.startsWith("#unsure")) {
      const tab = h.split("/")[1];
      if (tab) state.unsureTab = tab;
      switchView("unsure", false);
      return;
    }
    if (h === "#sites" || h === "#sources" || h === "#method") {
      switchView(h.slice(1), false);
      return;
    }
    if (h.startsWith("#explore?")) {
      const p = new URLSearchParams(h.slice(9));
      state.search = p.get("q") || "";
      state.county = p.get("county") || "";
      state.period = p.get("period") || "";
      state.material = p.get("material") || "";
      state.method = p.get("method") || "";
      state.certainty = p.get("certainty") || "";
      state.verdict = p.get("verdict") || "";
      state.check = p.get("check") || "";
      state.model = p.get("model") || "";
      state.site = p.get("site") || "";
      state.showUndated = p.get("undated") === "1";
      if (p.get("span")) {
        state.timelineSpan = p.get("span");
        document.querySelectorAll(".preset-btn").forEach(x => x.classList.toggle("is-active", x.dataset.span === state.timelineSpan));
      }
      if (p.get("from") && p.get("to")) {
        state.winStart = Number(p.get("from"));
        state.winEnd = Number(p.get("to"));
      } else if (p.get("span") === "all") {
        state.winStart = null;
        state.winEnd = null;
      }
      syncFilterInputs();
      updateTimelineLabel();
    }
    switchView("explore", false);
  }

  function syncFilterInputs() {
    const undatedToggle = document.getElementById("show-undated-sites");
    if (undatedToggle) undatedToggle.checked = !!state.showUndated;
    document.getElementById("filter-search").value = state.search;
    document.getElementById("filter-county").value = state.county;
    document.getElementById("filter-period").value = state.period;
    document.getElementById("filter-material").value = state.material;
    document.getElementById("filter-method").value = state.method;
    document.getElementById("filter-certainty").value = state.certainty;
    document.getElementById("filter-verdict").value = state.verdict;
    document.getElementById("filter-check").value = state.check;
    if (document.getElementById("filter-model")) document.getElementById("filter-model").value = state.model;
    document.getElementById("filter-site").value = state.site;
  }

  // ==================== DOWNLOADS ====================
  function triggerDownload(filename, mime, content) {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 200);
  }

  function downloadFilteredCsv() {
    if (!filteredDates.length) return;
    const cols = ["lab_code", "site_name", "county", "dating_method", "uncal_age_bp", "uncal_error", "cal_95_range", "cal_median", "period", "material", "species", "measurement_certainty", "verdicts", "first_source_citation", "first_source_page", "context_description", "sample_relation", "sample_relation_source"];
    const escCsv = v => {
      const s = v === undefined || v === null ? "" : String(v);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const lines = [cols.join(",")].concat(filteredDates.map(d => cols.map(c => escCsv(d[c])).join(",")));
    triggerDownload("wessex-neolithic-dates-filtered.csv", "text/csv;charset=utf-8", lines.join("\n"));
  }

  // ==================== BOOTSTRAP ====================
  function populateSelect(id, values) {
    const sel = document.getElementById(id);
    if (!sel) return;
    for (const v of values) {
      const opt = document.createElement("option");
      opt.value = v;
      opt.textContent = v;
      sel.appendChild(opt);
    }
  }

  function init() {
    const C = META.counts || {};
    const mc = META.measurement_certainty || {};
    const vc = META.verdict_counts || {};
    const unsureTotal = (mc["Published values conflict"] || 0) + (mc["Misprint resolved"] || 0) + (mc["Known second-hand or compilation only"] || 0) + (mc["Incomplete or open-ended"] || 0) + (vc["Cannot tell"] || 0) + (C.dates_unassessed || 0);

    document.getElementById("nav-sites-count").textContent = String(C.sites || SITES.length);
    document.getElementById("nav-unsure-count").textContent = String(unsureTotal);
    document.getElementById("nav-sources-count").textContent = String(C.sources || SOURCES.length);

    document.getElementById("opening-summary-strip").innerHTML =
      "<span><strong>" + (C.dates || 0).toLocaleString() + "</strong> dates from " + (C.sites_with_dates || 0) + " sites (" + (C.sites_with_dates_mapped || 0) + " of them mapped)</span>" +
      "<span><strong>" + (C.sites || 0).toLocaleString() + "</strong> sites in the catalogue, " + (C.sites_mapped || 0) + " with a grid reference</span>" +
      "<span><strong>" + (C.claims || 0).toLocaleString() + "</strong> claims (" + (C.claims_unassessed || 0) + " with no date assessed)</span>" +
      "<span><strong>" + (C.pairings || 0).toLocaleString() + "</strong> assessments</span>" +
      "<span><strong>" + (C.sources || 0).toLocaleString() + "</strong> sources (" + (C.sources_linked || 0) + " linked to a date, claim or assessment)</span>";

    document.getElementById("unmapped-sites-note").textContent =
      (C.sites_unmapped || 0) + " sites without a published grid reference are included in the catalogue and Sites view.";

    // Featured monument pills
    const featuredIds = ["STONEHENGE", "AVE-AVEBURY_HENGE", "DUR-DURRINGTON_WALLS", "SILBURY_HILL", "WKL-WEST_KENNET_LONG_BARROW"];
    const pillsHost = document.getElementById("featured-site-pills");
    const featuredSites = [];
    for (const fid of featuredIds) {
      let s = siteById.get(fid);
      if (!s) {
        const kw = fid.split("-").pop().replace(/_/g, " ").toLowerCase();
        s = SITES.find(x => x.site_name.toLowerCase().includes(kw.split(" ")[0]));
      }
      if (s && !featuredSites.includes(s)) featuredSites.push(s);
    }
    pillsHost.innerHTML = featuredSites.map(s =>
      '<button type="button" class="featured-pill" data-site-id="' + esc(s.site_id) + '">' +
      esc(s.site_name) + '<span class="pill-n">' + s.date_count + "</span></button>"
    ).join("");
    pillsHost.querySelectorAll(".featured-pill").forEach(b => {
      b.addEventListener("click", () => openSitePage(b.dataset.siteId));
    });

    // Populate filter dropdowns
    const counties = Array.from(new Set(DATES.map(d => countyGroup(d.county)).filter(Boolean))).sort();
    populateSelect("filter-county", counties);
    populateSelect("sites-county-filter", Array.from(new Set(SITES.map(s => countyGroup(s.county)).filter(Boolean))).sort());
    populateSelect("filter-period", [
      "Pre-Neolithic (before 4000 BC)",
      "Early Neolithic (4000–3400 BC)",
      "Middle Neolithic (3400–2900 BC)",
      "Late Neolithic (2900–2450 BC)",
      "Chalcolithic / Beaker (2450–2200 BC)",
      "Bronze Age (2200–800 BC)",
      "Iron Age or later (after 800 BC)",
      "Undated / open-ended",
    ]);
    populateSelect("filter-material", Array.from(new Set(DATES.map(d => d.material_group).filter(Boolean))).sort());
    populateSelect("filter-method", Array.from(new Set(DATES.map(d => d.dating_method).filter(Boolean))).sort());
    populateSelect("filter-certainty", [
      "Read in full-text source",
      "Misprint resolved",
      "Published values conflict",
      "Known second-hand or compilation only",
      "Incomplete or open-ended",
    ]);
    const siteSel = document.getElementById("filter-site");
    SITES.slice().sort((a, b) => a.site_name.localeCompare(b.site_name)).forEach(s => {
      const o = document.createElement("option");
      o.value = s.site_id;
      o.textContent = s.site_name + " (" + s.date_count + ")";
      siteSel.appendChild(o);
    });

    // Wire nav tabs
    document.querySelectorAll(".nav-tab").forEach(btn => {
      btn.addEventListener("click", () => {
        stopPlay();
        state.activeSourceId = null;
        switchView(btn.dataset.view, true);
      });
    });
    document.getElementById("brand-home").addEventListener("click", e => {
      e.preventDefault();
      stopPlay();
      switchView("explore", true);
    });
    document.getElementById("btn-back-from-site").addEventListener("click", () => {
      switchView(state.prevView || "explore", true);
    });

    // Map controls
    document.querySelectorAll(".layer-btn").forEach(b => {
      b.addEventListener("click", () => switchMapLayer(b.dataset.layer));
    });
    document.getElementById("btn-fit-wessex").addEventListener("click", () => {
      if (leafletMap) leafletMap.setView([51.22, -1.92], 9);
    });

    // Timeline controls
    document.getElementById("btn-play-timeline").addEventListener("click", togglePlay);
    document.querySelectorAll(".preset-btn").forEach(b => {
      b.addEventListener("click", () => {
        stopPlay();
        state.timelineSpan = b.dataset.span;
        document.querySelectorAll(".preset-btn").forEach(x => x.classList.toggle("is-active", x === b));
        if (b.dataset.span === "neolithic") { state.winStart = -4000; state.winEnd = -2200; }
        else if (b.dataset.span === "early") { state.winStart = -4000; state.winEnd = -3400; }
        else if (b.dataset.span === "middle") { state.winStart = -3400; state.winEnd = -2900; }
        else if (b.dataset.span === "late") { state.winStart = -2900; state.winEnd = -2450; }
        else if (b.dataset.span === "beaker") { state.winStart = -2450; state.winEnd = -2200; }
        else { state.winStart = null; state.winEnd = null; }
        updateTimelineLabel();
        state.page = 1;
        applyFiltersAndRender(true);
      });
    });
    document.getElementById("btn-clear-window").addEventListener("click", () => {
      stopPlay();
      if (state.timelineSpan === "neolithic") { state.winStart = -4000; state.winEnd = -2200; }
      else if (state.timelineSpan === "early") { state.winStart = -4000; state.winEnd = -3400; }
      else if (state.timelineSpan === "middle") { state.winStart = -3400; state.winEnd = -2900; }
      else if (state.timelineSpan === "late") { state.winStart = -2900; state.winEnd = -2450; }
      else if (state.timelineSpan === "beaker") { state.winStart = -2450; state.winEnd = -2200; }
      else { state.winStart = null; state.winEnd = null; }
      updateTimelineLabel();
      state.page = 1;
      applyFiltersAndRender(true);
    });

    // Filters & search
    let searchTimer = null;
    document.getElementById("filter-search").addEventListener("input", e => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        state.search = e.target.value;
        state.page = 1;
        applyFiltersAndRender(true);
      }, 150);
    });

    const bindSel = (id, key) => {
      document.getElementById(id).addEventListener("change", e => {
        state[key] = e.target.value;
        state.page = 1;
        applyFiltersAndRender(true);
      });
    };
    bindSel("filter-county", "county");
    bindSel("filter-period", "period");
    bindSel("filter-material", "material");
    bindSel("filter-method", "method");
    bindSel("filter-certainty", "certainty");
    bindSel("filter-verdict", "verdict");
    bindSel("filter-check", "check");
    bindSel("filter-model", "model");
    bindSel("filter-site", "site");

    document.getElementById("btn-toggle-filters").addEventListener("click", () => {
      const dr = document.getElementById("filters-drawer");
      const open = dr.hidden;
      dr.hidden = !open;
      document.getElementById("btn-toggle-filters").setAttribute("aria-expanded", String(open));
    });
    document.getElementById("btn-reset-filters").addEventListener("click", () => {
      stopPlay();
      state.search = ""; state.county = ""; state.period = ""; state.material = "";
      state.method = ""; state.certainty = ""; state.verdict = ""; state.check = ""; state.model = ""; state.site = "";
      state.timelineSpan = "neolithic";
      state.winStart = -4000; state.winEnd = -2200; state.page = 1;
      document.querySelectorAll(".preset-btn").forEach(x => x.classList.toggle("is-active", x.dataset.span === "neolithic"));
      syncFilterInputs();
      updateTimelineLabel();
      applyFiltersAndRender(true);
    });
    document.getElementById("btn-copy-link").addEventListener("click", () => {
      updateUrlHash();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(window.location.href).catch(() => {});
      }
      const b = document.getElementById("btn-copy-link");
      b.textContent = "Link copied";
      setTimeout(() => { b.textContent = "Copy link"; }, 1400);
    });

    // Download menu
    const dlBtn = document.getElementById("btn-download-menu");
    const dlMenu = document.getElementById("download-dropdown");
    dlBtn.addEventListener("click", e => {
      e.stopPropagation();
      const open = dlMenu.hidden;
      dlMenu.hidden = !open;
      dlBtn.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", () => {
      dlMenu.hidden = true;
      dlBtn.setAttribute("aria-expanded", "false");
    });
    document.getElementById("dl-filtered-csv").addEventListener("click", downloadFilteredCsv);
    document.getElementById("dl-filtered-json").addEventListener("click", () => {
      triggerDownload("wessex-neolithic-dates-filtered.json", "application/json", JSON.stringify(filteredDates, null, 2));
    });

    // Sortable table headers
    document.querySelectorAll("#dates-table th.sortable").forEach(th => {
      th.addEventListener("click", () => {
        const col = th.dataset.sort;
        if (state.sortCol === col) state.sortDir *= -1;
        else { state.sortCol = col; state.sortDir = 1; }
        applyFiltersAndRender(false);
      });
    });

    // Sites & Sources search
    document.getElementById("sites-search").addEventListener("input", renderSitesIndex);
    document.getElementById("sites-county-filter").addEventListener("change", renderSitesIndex);
    document.getElementById("sites-map-filter").addEventListener("change", renderSitesIndex);
    document.getElementById("sources-search").addEventListener("input", () => { state.activeSourceId = null; renderSourcesView(); });
    document.getElementById("sources-access-filter").addEventListener("change", () => { state.activeSourceId = null; renderSourcesView(); });

    // Drawer close & keyboard shortcuts
    document.getElementById("btn-close-drawer").addEventListener("click", closeDateDrawer);
    document.getElementById("date-drawer-backdrop").addEventListener("click", closeDateDrawer);
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && !document.getElementById("date-drawer").hidden) {
        closeDateDrawer();
      } else if (e.key === "/" && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "SELECT") {
        e.preventDefault();
        document.getElementById("filter-search").focus();
      }
    });

    document.getElementById("show-undated-sites").addEventListener("change", e => {
      state.showUndated = e.target.checked;
      renderMapMarkers();
      updateUrlHash();
    });
    wireTimelineDrag();
    renderMethodView();
    initMap();
    window.addEventListener("hashchange", () => {
      if (suppressHashChange && Date.now() - suppressHashChange < 1000) {
        suppressHashChange = 0;
        return;
      }
      suppressHashChange = 0;
      applyHash();
    });
    applyHash();
    applyFiltersAndRender(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

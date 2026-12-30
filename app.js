/* ==========================================================================
   Thailand Feb 2027 v3 — 6-Tab Tour Guide, 11 PDF Audits, 519 Verified Places
   ========================================================================== */

(() => {
  "use strict";

  const STORAGE_KEY = "thailand_trip_2027_v3_state";
  const LEGACY_KEY = "thailand_trip_2027_v2_state";
  const D = window.TOUR_DATA;

  const COLORS = {
    r1: "#0e7c86",
    r2: "#b87318",
    r3: "#2a6396",
    r4: "#2c7a57",
    r5: "#7b4ca0",
    bkk: "#b8422a",
    isl: "#526478",
    eat: "#c75d2c",
    scn: "#c97218",
    mkt: "#9b3b6a",
    spa: "#1d7a73",
    ot: "#8c5e14",
    disc: "#2f6b47"
  };

  const GROUP_NAMES = {
    r1: "01 · Восток",
    r2: "02 · Олд-Таун",
    r3: "03 · Самуи",
    r4: "04 · Бычий перевал",
    r5: "05 · Краби",
    bkk: "Бангкок",
    isl: "Пхукет / Острова",
    eat: "ГДЕ_ПОЕСТЬ",
    scn: "Видовые кафе",
    mkt: "Ночные рынки",
    spa: "Спа и бани",
    ot: "Олд-Таун+",
    disc: "Скидки / Пирсы"
  };

  const STATUS_LABELS = {
    idea: "Идея",
    want: "Хочу",
    planned: "В плане",
    visited: "Был"
  };

  const DAYS_SHORT = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

  const TILE_LAYERS = {
    streets: {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
      attribution: "Tiles &copy; Esri &mdash; Source: Esri, HERE, Garmin, OpenStreetMap contributors",
      maxZoom: 18
    },
    topo: {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
      attribution: "Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ, TomTom, Intermap",
      maxZoom: 18
    },
    satellite: {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      attribution: "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics",
      maxZoom: 18
    }
  };

  const MAP_REGIONS = {
    phuket: { center: [7.91, 98.35], zoom: 11 },
    oldtown: { center: [7.8848, 98.3890], zoom: 16 },
    krabi: { center: [8.065, 98.845], zoom: 11 },
    samui: { center: [8.92, 99.18], zoom: 8 },
    bangkok: { center: [13.747, 100.542], zoom: 13 },
    all: { center: [10.45, 99.35], zoom: 6 }
  };

  const ROUTE_LINES = [
    {
      route: "r4",
      color: COLORS.r4,
      dash: null,
      pts: [[7.777, 98.3065], [7.7778, 98.2972], [7.7761, 98.2887], [7.7829, 98.2976], [7.7895, 98.2988], [7.7973, 98.3021]]
    },
    {
      route: "r1",
      color: COLORS.r1,
      dash: "6 5",
      pts: [[8.0339, 98.3377], [8.0393, 98.3913], [8.0691, 98.4447], [7.9366, 98.41], [7.8802, 98.4259], [7.8346, 98.3836], [7.8116, 98.3902], [7.804, 98.4075], [7.8431, 98.372]]
    },
    {
      route: "r3",
      color: COLORS.r3,
      dash: "6 5",
      pts: [[8.2021, 98.2981], [8.2361, 98.4444], [8.9725, 98.8057], [9.0651, 99.2322], [9.1451, 99.3303], [9.3149, 99.6839], [9.318, 99.736], [9.5382, 99.9308]]
    },
    {
      route: "r5",
      color: COLORS.r5,
      dash: "6 5",
      pts: [[8.2021, 98.2981], [8.4666, 98.5328], [8.5270, 98.7197], [8.2151, 98.7776], [8.1728, 98.7526], [8.0973, 98.7494], [8.0313, 98.8217], [8.0059, 98.8375], [8.1259, 98.9247], [7.9251, 99.2682]]
    },
    {
      route: "bkk",
      color: COLORS.bkk,
      dash: "8 6",
      pts: [[8.1132, 98.3169], [10.9, 99.2], [13.7367, 100.5231]]
    }
  ];

  /* -------------------- Build Normalized Indexes -------------------- */
  // 1. Route & Anchor places (194 GPS pins)
  const ROUTE_PLACES = D.p.map((p) => ({
    id: p[0],
    g: p[1],
    n: p[2],
    name: p[3],
    cat: p[4],
    meal: p[5],
    mich: p[6],
    lat: p[7],
    lng: p[8],
    approx: p[9],
    rt: p[10],
    hr: p[11],
    pr: p[12],
    st: p[13],
    ds: p[14],
    u: p[15],
    district:
      p[1] === "r1" ? "Панва / Восток" :
      p[1] === "r2" ? "Пхукет-Таун" :
      p[1] === "r3" ? "Самуи / Материк" :
      p[1] === "r4" ? "Раваи" :
      p[1] === "r5" ? "Краби" :
      p[1] === "bkk" ? "Бангкок" : "Пхукет",
    isCustom: false
  }));

  // 2. ГДЕ_ПОЕСТЬ (168 unique venues)
  const EAT_PLACES = D.eat.map((e) => ({
    id: e[0],
    g: "eat",
    n: e[1],
    district: e[2],
    cat: e[3],
    name: e[4],
    pdfName: e[5],
    st: e[6], // ok | move | temp | closed | unv
    mich: e[7],
    pick: !!e[8],
    lat: e[9],
    lng: e[10],
    approx: 0,
    rt: e[11],
    hr: e[12],
    pr: e[13],
    ds: e[14],
    u: e[15],
    isFood: true,
    isSunset: e[3].includes("Видовые"),
    isCustom: false
  }));

  // 3. Scenic Cafes (50 verified GPS venues)
  const SCN_PLACES = D.scn.map((s) => ({
    id: s[0],
    g: "scn",
    n: s[1],
    isPdf: !!s[2],
    district: s[3],
    name: s[4],
    cat: s[5],
    isSunset: !!s[6],
    rt: s[7],
    hr: s[8],
    dep: s[9],
    pr: s[10],
    st: s[11],
    lat: s[12],
    lng: s[13],
    approx: 0,
    mich: s[14],
    pick: !!s[15],
    ds: s[16],
    u: s[17],
    isFood: true,
    isCustom: false
  }));

  // 4. Night Markets (32 verified GPS markets w/ Mon-Sun bitmask)
  const MKT_PLACES = D.mkt.map((m) => ({
    id: m[0],
    g: "mkt",
    n: m[1],
    isPdf: !!m[2],
    district: m[3],
    name: m[4],
    cat: "Ночной рынок",
    daysMask: m[5],
    hr: m[6],
    rt: m[7],
    pr: "40–150 THB",
    st: m[8],
    lat: m[9],
    lng: m[10],
    approx: 0,
    mich: "",
    ds: m[11],
    u: m[12],
    isCustom: false
  }));

  // 5. Spa, Massage & Banya (39 verified GPS venues)
  const SPA_PLACES = D.spa.map((s) => ({
    id: s[0],
    g: "spa",
    n: s[1],
    isPdf: !!s[2],
    district: s[3],
    cat: s[4],
    name: s[5],
    rt: s[6],
    hr: s[7],
    pr: s[8],
    st: s[9],
    lat: s[10],
    lng: s[11],
    approx: 0,
    mich: "",
    ds: s[12],
    u: s[13],
    isCustom: false
  }));

  // 6. Old Town Table Supplements (36 verified venues)
  const OT_PLACES = D.ot.map((o) => ({
    id: o[0],
    g: "ot",
    n: o[1],
    isPdf: !!o[2],
    district: "Пхукет-Таун",
    cat: o[3],
    isFood: !!o[4],
    name: o[5],
    mich: o[6],
    rt: o[7],
    hr: o[8],
    pr: o[9],
    st: o[10],
    lat: o[11],
    lng: o[12],
    approx: 0,
    ds: o[13],
    u: o[14],
    isCustom: false
  }));

  // 7. Discount GPS anchors (Boomerang + 3 Phang Nga piers)
  const DISC_GPS_PLACES = [
    {
      id: "disc_1",
      g: "disc",
      n: "PDF",
      district: "Банг Тао",
      cat: "Аренда авто (-5%)",
      name: D.disc.partners[0].name,
      rt: "4.7★ (169)",
      hr: "Пн–Сб 08:00–20:00, Вс 09:00–18:00",
      pr: "-5% от Макса Проводника",
      st: "ok",
      lat: D.disc.partners[0].lat,
      lng: D.disc.partners[0].lng,
      approx: 0,
      mich: "",
      ds: `${D.disc.partners[0].prices}. ${D.disc.partners[0].rules}`,
      u: D.disc.partners[0].contacts[2][2],
      isCustom: false
    },
    ...D.disc.piers.map((pr, idx) => ({
      id: `pier_${idx + 1}`,
      g: "disc",
      n: `P${idx + 1}`,
      district: "Пханг Нга",
      cat: "Пирс залива Пханг Нга",
      name: pr[0],
      rt: "Пирс",
      hr: "08:00–17:00",
      pr: "Лонгтейл",
      st: "ok",
      lat: pr[1],
      lng: pr[2],
      approx: 0,
      mich: "",
      ds: pr[3],
      u: pr[4],
      isCustom: false
    }))
  ];

  // Unified catalog of ALL GPS-mappable entries (zero null coords!)
  const ALL_BASE_ITEMS = [
    ...ROUTE_PLACES,
    ...EAT_PLACES,
    ...SCN_PLACES,
    ...MKT_PLACES,
    ...SPA_PLACES,
    ...OT_PLACES,
    ...DISC_GPS_PLACES
  ];
  const BASE_BY_ID = Object.fromEntries(ALL_BASE_ITEMS.map((x) => [x.id, x]));

  // Unified Food Directory (ГДЕ_ПОЕСТЬ 168 + Видовые 50 + Маршруты food + Олд-Таун+ food)
  const ROUTE_FOOD = ROUTE_PLACES.filter((p) => !!p.meal).map((p) => ({
    ...p,
    foodSrc: "route",
    isFood: true,
    isSunset: p.meal.includes("br")
  }));
  const UNIFIED_FOOD = [
    ...EAT_PLACES.map((x) => ({ ...x, foodSrc: "eat" })),
    ...SCN_PLACES.map((x) => ({ ...x, foodSrc: "scn" })),
    ...OT_PLACES.filter((x) => x.isFood).map((x) => ({ ...x, foodSrc: "ot" })),
    ...ROUTE_FOOD
  ];

  function normDistrict(raw) {
    const s = String(raw || "").toLowerCase();
    if (s.includes("рава") || s.includes("найхарн") || s.includes("най харн") || s.includes("промтеп") || s.includes("януи")) return "Раваи / Най Харн";
    if (s.includes("будд")) return "Путь к Будде";
    if (s.includes("чалонг")) return "Чалонг";
    if (s.includes("таун") || s.includes("олд") || s.includes("као ранг")) return "Пхукет-Таун";
    if (s.includes("кату")) return "Кату";
    if (s.includes("ката")) return "Ката / Ката Ной";
    if (s.includes("карон") || s.includes("лем сай")) return "Карон / Лем Сай";
    if (s.includes("патонг") || s.includes("калим") || s.includes("три транг")) return "Патонг / Калим";
    if (s.includes("камал")) return "Камала";
    if (s.includes("сурин") || s.includes("панси")) return "Сурин / Панси";
    if (s.includes("банг тао") || s.includes("лайян") || s.includes("чернгталай") || s.includes("лагун")) return "Банг Тао / Лайян";
    if (s.includes("панв") || s.includes("восток") || s.includes("сирей") || s.includes("таланг") || s.includes("вичит")) return "Панва / Восток / Центр";
    if (s.includes("краб") || s.includes("ао нанг") || s.includes("рейли") || s.includes("тубкаек") || s.includes("пханг")) return "Краби";
    if (s.includes("самуи") || s.includes("материк")) return "Самуи / Материк";
    return raw || "Пхукет";
  }

  /* -------------------- State -------------------- */
  let persisted = loadState();
  const S = {
    tab: "plan",
    planMode: "core", // core | ext | krabi
    mapRegion: "phuket",
    mapFilter: "routes",
    mapLayer: "streets",
    selectedId: null,
    dropMode: false,
    pendingCoords: null,
    // Tab 3: Food
    foodQuery: "",
    foodMode: "open", // open | eat | scn | mich | pick | route | ot | closed
    foodDistrict: "all",
    foodLimit: 48,
    // Tab 4: Life (Markets / Spa / Discounts)
    lifeTab: "mkt", // mkt | spa | disc
    mktDay: "all", // all | 0..6
    mktDistrict: "all",
    mktQuery: "",
    spaType: "all", // all | pdf | Массаж / Дневной СПА | Баня / Сауна | Онсэн / Термы | Люкс-СПА
    spaDistrict: "all",
    spaQuery: "",
    // Tab 5: 11 PDFs & Tides
    pdfKey: "r4",
    pdfLimit: 40,
    tideIdx: 4,
    // Tab 6: Closed
    closedFilter: "all", // all | perm | temp | move | rule
    closedQuery: ""
  };

  /* -------------------- DOM Refs -------------------- */
  const els = {
    body: document.body,
    navTabs: document.querySelectorAll("#main-nav [data-tab]"),
    navMapCount: document.getElementById("nav-map-count"),
    navFoodCount: document.getElementById("nav-food-count"),
    navClosedCount: document.getElementById("nav-closed-count"),
    content: document.getElementById("content-area"),
    mapView: document.getElementById("map-view"),
    mapCanvas: document.getElementById("map"),
    mapRegionBtns: document.querySelectorAll("#map-regions [data-mv]"),
    mapLayerBtns: document.querySelectorAll("#map-layers [data-layer]"),
    mapFilterBtns: document.querySelectorAll("#map-filters [data-mf]"),
    mapShownCount: document.getElementById("map-shown-count"),
    btnFitBounds: document.getElementById("btn-fit-bounds"),
    btnAddMode: document.getElementById("btn-add-mode"),
    btnCancelDrop: document.getElementById("btn-cancel-drop"),
    dropBanner: document.getElementById("drop-banner"),
    drawer: document.getElementById("detail-drawer"),
    detailBadges: document.getElementById("detail-badges"),
    detailClose: document.getElementById("detail-close"),
    detailTitle: document.getElementById("detail-title"),
    detailMeta: document.getElementById("detail-meta"),
    detailDesc: document.getElementById("detail-desc"),
    detailCoords: document.getElementById("detail-coords"),
    detailStatusPicker: document.getElementById("detail-status-picker"),
    detailNotes: document.getElementById("detail-notes"),
    saveIndicator: document.getElementById("save-indicator"),
    detailGmaps: document.getElementById("detail-gmaps"),
    detailDelete: document.getElementById("detail-delete"),
    addModal: document.getElementById("add-modal"),
    modalClose: document.getElementById("modal-close"),
    modalCancel: document.getElementById("modal-cancel"),
    addForm: document.getElementById("add-place-form"),
    newTitle: document.getElementById("new-title"),
    newRoute: document.getElementById("new-route"),
    newPrice: document.getElementById("new-price"),
    newCoords: document.getElementById("new-coords"),
    newDesc: document.getElementById("new-desc"),
    btnExport: document.getElementById("btn-export"),
    importFile: document.getElementById("import-file"),
    toast: document.getElementById("toast")
  };

  /* -------------------- Persistence -------------------- */
  function mapLegacyRoute(r) {
    if (typeof r === "string") return r;
    return { 1: "r1", 2: "r2", 3: "r3", 4: "r4", 5: "bkk", 6: "isl" }[r] || "isl";
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
      if (!raw) return { overrides: {}, customPlaces: [] };
      const p = JSON.parse(raw);
      const custom = Array.isArray(p.customPlaces)
        ? p.customPlaces.map((c) => ({ ...c, g: c.g || mapLegacyRoute(c.r), isCustom: true }))
        : [];
      return {
        overrides: p.overrides && typeof p.overrides === "object" ? p.overrides : {},
        customPlaces: custom
      };
    } catch {
      return { overrides: {}, customPlaces: [] };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      showToast("Не удалось сохранить в браузере");
    }
  }

  function enrichPlace(p, isCustom) {
    const ov = persisted.overrides[p.id] || {};
    return {
      ...p,
      isCustom,
      userStatus: ov.status || (p.g === "bkk" ? "planned" : "idea"),
      notes: typeof ov.notes === "string" ? ov.notes : ""
    };
  }

  function getAllMappablePlaces() {
    const customs = persisted.customPlaces.filter((p) => p.lat != null && p.lng != null).map((p) => enrichPlace(p, true));
    const bases = ALL_BASE_ITEMS.filter((p) => p.lat != null && p.lng != null).map((p) => enrichPlace(p, false));
    return [...customs, ...bases];
  }

  function getPlaceById(id) {
    const c = persisted.customPlaces.find((p) => p.id === id);
    if (c) return enrichPlace(c, true);
    const b = BASE_BY_ID[id];
    return b ? enrichPlace(b, false) : null;
  }

  /* -------------------- Helpers -------------------- */
  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[c]);

  function shortWords(str, maxLen) {
    const s = String(str || "").trim();
    if (s.length <= maxLen) return s;
    let cut = s.slice(0, maxLen);
    if (cut.includes(" ")) cut = cut.slice(0, cut.lastIndexOf(" "));
    cut = cut.replace(/[\s,&/\-—–·(|:]+$/g, "").trim();
    return cut || s.split(" ")[0];
  }

  function statusBadge(st) {
    if (st === "closed") return '<span class="badge badge-err">Закрыто навсегда</span>';
    if (st === "temp") return '<span class="badge badge-warn">Временно закрыто</span>';
    if (st === "unv") return '<span class="badge badge-warn">Проверить статус</span>';
    if (st === "move") return '<span class="badge badge-move">Переезд / Ребрендинг</span>';
    if (st === "warn") return '<span class="badge badge-warn">Нюанс</span>';
    return '<span class="badge badge-ok">Открыто</span>';
  }

  function pdfStatusBadge(badge) {
    if (badge === "ПОЛНЫЙ") return '<span class="badge badge-ok">ПОЛНЫЙ</span>';
    if (badge === "ЧАСТИЧНЫЙ") return '<span class="badge badge-pri">ЧАСТИЧНЫЙ</span>';
    return '<span class="badge badge-warn">ДЕМО</span>';
  }

  let toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 2600);
  }

  /* -------------------- Leaflet Lazy Init & Hybrid Rendering -------------------- */
  let map = null;
  let activeTileLayer = null;
  let markersLayer = null;
  let linesLayer = null;

  function ensureMap() {
    if (map) return;
    map = L.map("map", {
      center: MAP_REGIONS.phuket.center,
      zoom: MAP_REGIONS.phuket.zoom,
      zoomControl: false,
      preferCanvas: true
    });
    L.control.zoom({ position: "bottomleft" }).addTo(map);
    activeTileLayer = createTileLayer(S.mapLayer).addTo(map);
    linesLayer = L.layerGroup().addTo(map);
    markersLayer = L.layerGroup().addTo(map);

    map.on("click", (e) => {
      if (S.dropMode) {
        setDropMode(false);
        openAddModal(e.latlng.lat, e.latlng.lng);
        return;
      }
      if (S.selectedId && window.innerWidth <= 720) {
        S.selectedId = null;
        els.drawer.hidden = true;
        renderMapPins();
      }
    });
  }

  function createTileLayer(key) {
    const cfg = TILE_LAYERS[key] || TILE_LAYERS.streets;
    return L.tileLayer(cfg.url, { attribution: cfg.attribution, maxZoom: cfg.maxZoom });
  }

  function getFilteredMapPlaces() {
    const all = getAllMappablePlaces();
    let list = all.filter((p) => {
      if (p.isCustom) return true;
      const mf = S.mapFilter;
      if (mf === "all") return true;
      if (mf === "routes") return ["r1", "r2", "r3", "r4", "r5", "bkk", "isl"].includes(p.g);
      if (mf === "food") return p.g === "eat" || p.g === "scn" || !!p.meal || (p.g === "ot" && p.isFood);
      if (mf === "mich") return p.mich && p.mich.includes("MICHELIN");
      if (mf === "ex") return p.g === "bkk" || p.g === "isl" || p.g === "disc";
      return p.g === mf;
    });

    // Deduplicate stacked identical coordinates in multi-source modes ("all" / "food" / "mich")
    if (["all", "food", "mich"].includes(S.mapFilter)) {
      const seen = new Set();
      list = list.filter((p) => {
        if (p.id === S.selectedId || p.isCustom) return true;
        const k = `${p.lat.toFixed(4)}_${p.lng.toFixed(4)}_${p.name.toLowerCase().slice(0, 10)}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    }
    return list;
  }

  function makeTeardropMarker(p, isSel) {
    const color = p.st === "closed" ? "#b83b2c" : COLORS[p.g] || "#0b5d69";
    const glyph =
      p.userStatus === "visited" ? "✓" :
      p.mich ? "★" :
      p.g === "mkt" ? "M" :
      p.g === "spa" ? "S" :
      p.g === "scn" ? "☀" :
      p.g === "eat" ? "•" :
      String(p.n || "•").replace(/^#/, "").slice(0, 2);

    const cls = ["map-pin"];
    if (isSel) cls.push("is-active");
    if (p.userStatus === "visited") cls.push("is-visited");

    const icon = L.divIcon({
      className: "pin-wrap",
      html: `<div class="${cls.join(" ")}" style="background:${color}"><span class="map-pin-inner">${esc(glyph)}</span></div>`,
      iconSize: [26, 26],
      iconAnchor: [13, 26],
      tooltipAnchor: [0, -24]
    });

    const m = L.marker([p.lat, p.lng], {
      icon,
      zIndexOffset: isSel ? 1500 : p.mich ? 600 : p.g === "bkk" ? 450 : 0
    });
    m.bindTooltip(p.name, { direction: "top", offset: [0, -4], className: "map-tip" });
    m.on("click", (ev) => {
      L.DomEvent.stopPropagation(ev);
      if (S.dropMode) return;
      selectMapPlace(p.id, { pan: false });
    });
    return m;
  }

  function renderMapPins() {
    if (!map) return;
    const list = getFilteredMapPlaces();
    els.mapShownCount.textContent = `${list.length} точек`;
    els.navMapCount.textContent = String(getAllMappablePlaces().length);

    linesLayer.clearLayers();
    ROUTE_LINES.forEach((rl) => {
      const showLine =
        S.mapFilter === "all" ||
        S.mapFilter === "routes" ||
        S.mapFilter === rl.route ||
        (S.mapFilter === "ex" && rl.route === "bkk");
      if (!showLine) return;
      L.polyline(rl.pts, {
        color: rl.color,
        weight: 2.6,
        opacity: 0.72,
        dashArray: rl.dash || undefined
      }).addTo(linesLayer);
    });

    markersLayer.clearLayers();
    const useCanvasDots = list.length > 90;

    list.forEach((p) => {
      const isSel = p.id === S.selectedId;
      if (!useCanvasDots || isSel || p.isCustom) {
        makeTeardropMarker(p, isSel).addTo(markersLayer);
        return;
      }
      const color = p.st === "closed" ? "#b83b2c" : COLORS[p.g] || "#0b5d69";
      const cm = L.circleMarker([p.lat, p.lng], {
        radius: p.mich ? 7.5 : 6,
        fillColor: color,
        color: "#ffffff",
        weight: 2,
        opacity: 1,
        fillOpacity: p.userStatus === "visited" ? 0.55 : 0.92
      });
      cm.bindTooltip(p.name, { direction: "top", offset: [0, -6], className: "map-tip" });
      cm.on("click", (ev) => {
        L.DomEvent.stopPropagation(ev);
        if (S.dropMode) return;
        selectMapPlace(p.id, { pan: false });
      });
      cm.addTo(markersLayer);
    });
  }

  function selectMapPlace(id, { pan = true } = {}) {
    const p = getPlaceById(id);
    if (!p || p.lat == null || p.lng == null) return;
    S.selectedId = id;
    renderMapPins();
    renderDetailDrawer(p);
    if (pan && map) {
      const z = p.g === "r2" || p.g === "ot" ? 16 : p.g === "bkk" ? 13 : p.g === "r3" ? 11 : 13;
      map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), z), { duration: 0.65 });
    }
  }

  function renderDetailDrawer(p) {
    if (!p) {
      els.drawer.hidden = true;
      return;
    }

    els.detailBadges.innerHTML = `
      <span class="badge badge-${esc(p.g)}">${esc(GROUP_NAMES[p.g] || "Точка")}</span>
      <span class="badge badge-neutral">${esc(p.cat || "Локация")}</span>
      ${statusBadge(p.st)}
      ${p.mich ? `<span class="badge badge-pri">★ ${esc(p.mich)}</span>` : ""}
      ${p.pick ? '<span class="badge badge-gold">★ Выбор PDF</span>' : ""}
    `;

    els.detailTitle.textContent = p.name;

    const meta = [
      { k: "Рейтинг", v: p.rt || "—" },
      { k: "Чек / вход", v: p.pr || "—" },
      { k: "Часы работы", v: p.hr || "Уточнять", full: true }
    ];
    if (p.dep) {
      meta.push({ k: "Депозит / бронь", v: p.dep, full: true });
    }
    els.detailMeta.innerHTML = meta
      .map(
        (m) => `
        <div class="meta-tile${m.full ? " meta-tile--full" : ""}">
          <span class="meta-k">${esc(m.k)}</span>
          <span class="meta-v">${esc(m.v)}</span>
        </div>`
      )
      .join("");

    els.detailDesc.textContent = p.ds || "Пользовательская точка на карте.";
    els.detailCoords.textContent = `GPS: ${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}${p.approx ? " (ориентир; ссылка по FTID/PlaceID)" : ""}`;

    els.detailStatusPicker.querySelectorAll(".pick-btn").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.setStatus === p.userStatus);
    });
    els.detailNotes.value = p.notes || "";
    els.saveIndicator.classList.remove("is-visible");
    els.detailGmaps.href = p.u || `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`;
    els.detailDelete.hidden = !p.isCustom;
    els.drawer.hidden = false;
  }

  function fitMapToFiltered() {
    if (!map) return;
    const list = getFilteredMapPlaces();
    if (!list.length) return;
    if (list.length === 1) {
      map.flyTo([list[0].lat, list[0].lng], 13, { duration: 0.65 });
      return;
    }
    const bounds = L.latLngBounds(list.map((p) => [p.lat, p.lng]));
    map.flyToBounds(bounds, {
      paddingTopLeft: [44, 120],
      paddingBottomRight: [44, 44],
      maxZoom: 14,
      duration: 0.65
    });
  }

  function openPlaceOnMap(id) {
    const p = getPlaceById(id);
    if (!p || p.lat == null || p.lng == null) {
      showToast("У точки нет GPS — откройте напрямую в Google Maps");
      return;
    }
    // Switch filter so this place is guaranteed visible
    const targetFilter = ["r1", "r2", "r3", "r4", "r5", "bkk", "isl"].includes(p.g)
      ? "routes"
      : ["eat", "scn", "mkt", "spa"].includes(p.g)
        ? p.g
        : "all";
    S.mapFilter = targetFilter;
    els.mapFilterBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.mf === S.mapFilter));
    S.selectedId = id;
    switchTab("map");
    setTimeout(() => {
      selectMapPlace(id, { pan: true });
    }, 80);
  }

  /* ==========================================================================
     TAB 1 — План тура (9–10d / 12–14d + Самуи / Опция Краби 05)
     ========================================================================== */
  function renderPlan() {
    const mode = S.planMode;
    const days =
      mode === "ext" ? D.ic.slice(0, 7).concat(D.ie) :
      mode === "krabi" ? D.ik :
      D.ic;

    return `
      <div class="stack-md">
        <section class="card hero-card">
          <div class="hero-top">
            <div>
              <h2 class="hero-title">План тура: Пхукет + материк/Краби/Самуи + Бангкок</h2>
              <p class="hero-sub">6–18 февраля 2027 · Интегрированы все <b>11 PDF</b>: 5 маршрутов, 168 мест «Где поесть», 50 видовых кафе, 32 ночных рынка, 39 СПА/бань, скидки и официальные приливы ВМС.</p>
            </div>
            <div class="kpi-row">
              <button type="button" class="kpi-chip" data-gm="a_bkk1">Бангкок · встреча: <b>100 000 ₽</b></button>
              <button type="button" class="kpi-chip" data-gm="a_bkk2">MacBook M4 Pro 16": <b>150–170k ₽</b></button>
              <button type="button" class="kpi-chip" data-jt="1">Отлив трека 04: <b>8–13 фев</b></button>
              <button type="button" class="kpi-chip" data-go-tab="life">Naka 2027: <b>Пт–Вс!</b></button>
            </div>
          </div>
          <div class="audit-banner">
            <div>
              <strong>Честный аудит всех 11 PDF:</strong>
              <span class="badge badge-ok">2 ПОЛНЫХ</span> (<code>ГДЕ_ПОЕСТЬ</code> 168 мест, <code>СКИДКИ</code> 3 партнёра) ·
              <span class="badge badge-pri">4 ЧАСТИЧНЫХ</span> (рынки, СПА, Олд-Таун, видовые) ·
              <span class="badge badge-warn">5 ДЕМО</span> (маршруты <code>01–05</code>, заглушки <code>CONFIDENTIAL</code> заменены проверенными локациями Google Maps).
            </div>
            <button type="button" class="btn-outline btn-xs" data-go-tab="routes">Аудит всех 11 PDF →</button>
          </div>
        </section>

        <section class="card toolbar-card">
          <div class="toolbar-row">
            <div class="pill-strip">
              <button type="button" class="pill-btn ${mode === "core" ? "is-active" : ""}" data-pm="core">9–10 дней (база + Чео Лан)</button>
              <button type="button" class="pill-btn ${mode === "ext" ? "is-active" : ""}" data-pm="ext">12–14 дней (+ полный Самуи)</button>
              <button type="button" class="pill-btn ${mode === "krabi" ? "is-active" : ""}" data-pm="krabi">Опция Краби · Маршрут 05 (2–3 дня)</button>
            </div>
            <button type="button" class="btn-outline btn-xs" data-jt="1">Приливы ВМС 6–18 фев →</button>
          </div>
          <div class="tag-row">
            <span class="badge badge-warn">6 фев · КНГ (Огненная Коза)</span>
            <span class="badge badge-ok">8–13 фев · Отлив 0.7–1.1 м</span>
            <span class="badge badge-mkt">Пт 12 фев · Naka открыт по пятницам!</span>
            <span class="badge badge-r2">Вс 14 фев · Lard Yai Олд-Таун</span>
            <span class="badge badge-err">НЕ 15 фев · Mor Mu Dong вых.</span>
            <span class="badge badge-bkk">Бангкок: Пн 8 / Пт 12 / Пн 15</span>
          </div>
        </section>

        ${
          mode === "krabi"
            ? `<div class="audit-banner audit-banner--teal">
                <div>
                  <strong>Модуль Краби (Маршрут 05 · альтернатива Чео Лан / Самуи на 2–3 дня без паромов):</strong>
                  2.5 ч на авто по трассе 4 или 1–1.5 ч спидботом с Rassada Pier.
                  <b>Критично на фев. 2027:</b> <code>The Grotto</code> (Rayavadee) закрыт для не-гостей до 30 апр. 2027; <code>Centara Reserve</code> открывается только 1 мар. 2027; вход на <code>Dragon Crest</code> строго 08:00–14:00; <code>Blue Pool</code> открыт 10:00–15:30 без купания; в Краби <b>0</b> ресторанов MICHELIN (пит-стоп <code>Khanom Chin Pa Son</code> по пути в Пхангнга, Ср–Вс!).
                </div>
                <button type="button" class="btn-primary btn-xs" data-open-pdf="r5">Все 59 пинов Краби →</button>
              </div>`
            : ""
        }

        <div class="grid-2">
          ${days
            .map(
              (d) => `
            <article class="card item-card">
              <div class="stack-sm">
                <div class="item-head">
                  <div class="tag-row">
                    <span class="badge badge-${esc(d[3])}">${esc(d[0])}</span>
                    <span class="badge badge-neutral">${esc(d[1])}</span>
                  </div>
                  <span style="font-size:11.5px;color:var(--ink-3);font-weight:600">${esc(d[2])}</span>
                </div>
                <h3 class="item-title">${esc(d[4])}</h3>
                <div class="tag-row">
                  ${d[5].map((b) => `<span class="badge badge-neutral">${esc(b)}</span>`).join("")}
                </div>
                <p class="item-desc">${esc(d[6])}</p>
              </div>
              <div class="item-foot">
                <div class="tag-row">
                  ${d[7]
                    .filter((id) => BASE_BY_ID[id] && BASE_BY_ID[id].lat != null)
                    .map(
                      (id) =>
                        `<button type="button" class="jump-chip" data-gm="${id}">📍 ${esc(shortWords(BASE_BY_ID[id].name.split("(")[0].trim(), 24))}</button>`
                    )
                    .join("")}
                </div>
              </div>
            </article>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  /* ==========================================================================
     TAB 3 — Еда и кафе (168 ГДЕ_ПОЕСТЬ + 50 Видовые + Олд-Таун+ + Маршруты)
     ========================================================================== */
  function isFoodOpen(p) {
    return p.st === "ok" || p.st === "warn" || p.st === "move";
  }

  function getFilteredFood() {
    const q = S.foodQuery.trim().toLowerCase();
    return UNIFIED_FOOD.filter((p) => {
      if (S.foodMode === "open" && !isFoodOpen(p)) return false;
      if (S.foodMode === "eat" && p.foodSrc !== "eat") return false;
      if (S.foodMode === "scn" && p.foodSrc !== "scn" && !p.isSunset) return false;
      if (S.foodMode === "mich" && !(p.mich && p.mich.includes("MICHELIN"))) return false;
      if (S.foodMode === "pick" && !p.pick) return false;
      if (S.foodMode === "route" && p.foodSrc !== "route") return false;
      if (S.foodMode === "ot" && p.foodSrc !== "ot") return false;
      if (S.foodMode === "closed" && p.st !== "closed" && p.st !== "temp" && p.st !== "unv" && p.st !== "move") return false;

      if (S.foodDistrict !== "all" && normDistrict(p.district) !== S.foodDistrict) return false;

      if (q) {
        const hay = `${p.name} ${p.pdfName || ""} ${p.district} ${p.cat} ${p.mich} ${p.ds} ${p.hr} ${p.dep || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderFoodCards(list) {
    if (!list.length) {
      return '<div class="card item-card" style="text-align:center;color:var(--ink-3)">Ничего не нашлось — сбросьте фильтр или измените запрос.</div>';
    }
    const visible = list.slice(0, S.foodLimit);
    const remaining = list.length - visible.length;

    return `
      <div class="grid-2">
        ${visible
          .map(
            (p) => `
          <article class="card item-card">
            <div class="stack-sm">
              <div class="tag-row">
                <span class="badge badge-${esc(p.g)}">${esc(GROUP_NAMES[p.g] || "Еда")}</span>
                <span class="badge badge-neutral">${esc(p.district)}</span>
                ${p.cat ? `<span class="badge badge-neutral">${esc(shortWords(p.cat, 36))}</span>` : ""}
                ${p.mich ? `<span class="badge badge-pri">★ ${esc(p.mich)}</span>` : ""}
                ${p.pick ? '<span class="badge badge-gold">★ Выбор автора PDF</span>' : ""}
                ${p.isSunset && p.g === "scn" ? '<span class="badge badge-scn">☀ Закат</span>' : ""}
                ${p.st !== "ok" ? statusBadge(p.st) : ""}
              </div>
              <div class="item-head">
                <h3 class="item-title">${p.n && p.g === "eat" ? `<span style="color:var(--ink-3);font-size:12px;font-family:monospace">${esc(p.n)}</span> ` : ""}${esc(p.name)}</h3>
                <span style="font-size:12.5px;font-weight:700;white-space:nowrap">${esc(p.rt)}</span>
              </div>
              <div class="item-meta">
                <span>🕒 ${esc(p.hr)}</span>
                ${p.pr ? `<span>💰 <b>${esc(p.pr)}</b></span>` : ""}
                ${p.dep ? `<span>🎟 ${esc(p.dep)}</span>` : ""}
              </div>
              <p class="item-desc">${esc(p.ds)}</p>
            </div>
            <div class="item-foot">
              ${
                p.lat != null && p.lng != null
                  ? `<button type="button" class="jump-chip" data-gm="${p.id}">📍 На карте</button>`
                  : '<span class="ftid-note">Точный FTID в Google Maps</span>'
              }
              <a href="${esc(p.u)}" target="_blank" rel="noopener noreferrer" class="btn-primary btn-xs">Google Maps ↗</a>
            </div>
          </article>`
          )
          .join("")}
      </div>
      ${
        remaining > 0
          ? `<div class="load-more-wrap"><button type="button" class="btn-outline" data-more-food="48">Показать ещё (${remaining} осталось)</button></div>`
          : ""
      }
    `;
  }

  function renderFood() {
    const list = getFilteredFood();
    const districts = [...new Set(UNIFIED_FOOD.map((x) => normDistrict(x.district)))].sort();
    const michCount = UNIFIED_FOOD.filter((x) => x.mich && x.mich.includes("MICHELIN")).length;
    const pickCount = UNIFIED_FOOD.filter((x) => x.pick).length;
    const closedCount = UNIFIED_FOOD.filter((x) => ["closed", "temp", "unv", "move"].includes(x.st)).length;

    const modes = [
      ["open", `Только открытые (${UNIFIED_FOOD.filter(isFoodOpen).length})`],
      ["eat", `ГДЕ_ПОЕСТЬ (${EAT_PLACES.length})`],
      ["scn", `Видовые / Закат (${SCN_PLACES.length}+)`],
      ["mich", `★ MICHELIN 2027 (${michCount})`],
      ["pick", `Выбор автора PDF (${pickCount})`],
      ["route", `Из маршрутов 01–05 (${ROUTE_FOOD.length})`],
      ["ot", `Олд-Таун+ (${OT_PLACES.filter((x) => x.isFood).length})`],
      ["closed", `Закрыто / Переезд (${closedCount})`]
    ];

    return `
      <div class="stack-md">
        <section class="card toolbar-card">
          <div class="toolbar-row">
            <input type="search" id="food-search" class="search-input" value="${esc(S.foodQuery)}" placeholder="Поиск по ${UNIFIED_FOOD.length} местам: Jaras, Phaka Krong, краб, матча, закат, сырники..." />
            <select id="food-district" class="select-input" aria-label="Район">
              <option value="all"${S.foodDistrict === "all" ? " selected" : ""}>Все районы (${districts.length})</option>
              ${districts.map((d) => `<option value="${esc(d)}"${S.foodDistrict === d ? " selected" : ""}>${esc(d)}</option>`).join("")}
            </select>
            <span id="food-count" style="font-size:12.5px;color:var(--ink-2)">Показано: <b>${list.length}</b></span>
          </div>
          <div class="pill-strip">
            ${modes.map(([k, l]) => `<button type="button" class="pill-btn ${S.foodMode === k ? "is-active" : ""}" data-fm="${k}">${l}</button>`).join("")}
          </div>
        </section>
        <div id="food-list">${renderFoodCards(list)}</div>
      </div>
    `;
  }

  /* ==========================================================================
     TAB 4 — Рынки, Спа, Скидки (3-way Sub-Switcher)
     ========================================================================== */
  function getFilteredMarkets() {
    const q = S.mktQuery.trim().toLowerCase();
    return MKT_PLACES.filter((m) => {
      if (S.mktDay !== "all") {
        const bit = 1 << Number(S.mktDay);
        if ((m.daysMask & bit) === 0) return false;
      }
      if (S.mktDistrict !== "all" && m.district !== S.mktDistrict) return false;
      if (q) {
        const hay = `${m.name} ${m.district} ${m.hr} ${m.ds}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderMarketsSub() {
    const list = getFilteredMarkets();
    const districts = [...new Set(MKT_PLACES.map((m) => m.district))];

    return `
      <div class="stack-md">
        <div class="audit-banner audit-banner--ok">
          <div>
            <strong>Обновление 2027:</strong> с <b>1 января 2027</b> крупнейший <b>Naka Weekend Market</b> официально открыт и по <b>ПЯТНИЦАМ</b> (<code>Пт–Вс 16:00–23:00</code>)!
            Плюс на даты поездки попадают ярмарка <b>Wat Chalong Fair</b> (~5–12 фев) и <b>Phuket Old Town Festival</b> (~11–14 фев).
          </div>
        </div>

        <section class="card toolbar-card">
          <div class="toolbar-row">
            <div class="weekday-strip" role="group" aria-label="Фильтр по дню недели">
              <button type="button" class="day-pill ${S.mktDay === "all" ? "is-active" : ""}" data-md="all">Все дни (${MKT_PLACES.length})</button>
              ${DAYS_SHORT.map((lbl, idx) => {
                const cnt = MKT_PLACES.filter((m) => (m.daysMask & (1 << idx)) !== 0).length;
                return `<button type="button" class="day-pill ${String(S.mktDay) === String(idx) ? "is-active" : ""}" data-md="${idx}">${lbl} (${cnt})</button>`;
              }).join("")}
            </div>
          </div>
          <div class="toolbar-row">
            <input type="search" id="mkt-search" class="search-input" value="${esc(S.mktQuery)}" placeholder="Поиск по 32 рынкам: Lard Yai, Naka, Chillva, халяль, сифуд..." />
            <select id="mkt-district" class="select-input" aria-label="Район рынка">
              <option value="all"${S.mktDistrict === "all" ? " selected" : ""}>Все 12 районов</option>
              ${districts.map((d) => `<option value="${esc(d)}"${S.mktDistrict === d ? " selected" : ""}>${esc(d)}</option>`).join("")}
            </select>
            <span id="mkt-count" style="font-size:12.5px;color:var(--ink-2)">Найдено: <b>${list.length}</b></span>
          </div>
        </section>

        <div id="mkt-list" class="grid-2">
          ${list
            .map(
              (m) => `
            <article class="card item-card">
              <div class="stack-sm">
                <div class="tag-row">
                  <span class="badge badge-mkt">${esc(m.district)}</span>
                  ${m.isPdf ? '<span class="badge badge-pri">Из PDF</span>' : '<span class="badge badge-neutral">Независимо</span>'}
                  ${m.n === 7 ? '<span class="badge badge-warn">НОВИНКА Пт 2027!</span>' : ""}
                </div>
                <div class="item-head">
                  <h3 class="item-title">${esc(m.name)}</h3>
                  <span style="font-size:12.5px;font-weight:700">${esc(m.rt)}</span>
                </div>
                <div class="wd-row" aria-label="Дни работы">
                  ${DAYS_SHORT.map((lbl, idx) => {
                    const open = (m.daysMask & (1 << idx)) !== 0;
                    const cls = open ? (m.n === 7 && idx === 4 ? "wd-chip is-fri27" : "wd-chip is-open") : "wd-chip";
                    return `<span class="${cls}">${lbl}</span>`;
                  }).join("")}
                </div>
                <div class="item-meta"><span>🕒 ${esc(m.hr)}</span></div>
                <p class="item-desc">${esc(m.ds)}</p>
              </div>
              <div class="item-foot">
                <button type="button" class="jump-chip" data-gm="${m.id}">📍 На карте</button>
                <a href="${esc(m.u)}" target="_blank" rel="noopener noreferrer" class="btn-primary btn-xs">Google Maps ↗</a>
              </div>
            </article>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  function getFilteredSpa() {
    const q = S.spaQuery.trim().toLowerCase();
    return SPA_PLACES.filter((s) => {
      if (S.spaType === "pdf" && !s.isPdf) return false;
      if (S.spaType !== "all" && S.spaType !== "pdf" && s.cat !== S.spaType) return false;
      if (S.spaDistrict !== "all" && s.district !== S.spaDistrict) return false;
      if (q) {
        const hay = `${s.name} ${s.district} ${s.cat} ${s.pr} ${s.ds} ${s.hr}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderSpaSub() {
    const list = getFilteredSpa();
    const districts = [...new Set(SPA_PLACES.map((s) => s.district))];
    const types = [
      ["all", `Все (${SPA_PLACES.length})`],
      ["pdf", "Из PDF (7)"],
      ["Массаж / Дневной СПА", "Массаж / Дневной СПА"],
      ["Баня / Сауна", "Бани и сауны"],
      ["Онсэн / Термы", "Онсэн / Термы"],
      ["Люкс-СПА", "Люкс-СПА"]
    ];

    return `
      <div class="stack-md">
        <div class="audit-banner audit-banner--teal">
          <div>
            <strong>Лучшее восстановление после трека «Бычий перевал» (Ср, 10 фев):</strong>
            <b>Ton Mai Spa</b> (массаж 400 + сауна -50%), <b>ZIMA</b> (вход до 16:00 — 650 THB, Пн вых.!), <b>Nua Thai Massage</b> (-15% онлайн) или <b>Dalha Blind Massage</b>.
            Помните про налог <code>++</code> (+17.7%) в 5★ СПА (Coqoon, Oasis, Amatara) и комиссию карт +2.5–3%.
          </div>
        </div>

        <section class="card toolbar-card">
          <div class="toolbar-row">
            <input type="search" id="spa-search" class="search-input" value="${esc(S.spaQuery)}" placeholder="Поиск по 39 СПА/баням: KEDR, Nua, ZIMA, онсэн, хаммам, аэропорт..." />
            <select id="spa-district" class="select-input" aria-label="Район СПА">
              <option value="all"${S.spaDistrict === "all" ? " selected" : ""}>Все районы (${districts.length})</option>
              ${districts.map((d) => `<option value="${esc(d)}"${S.spaDistrict === d ? " selected" : ""}>${esc(d)}</option>`).join("")}
            </select>
            <span id="spa-count" style="font-size:12.5px;color:var(--ink-2)">Найдено: <b>${list.length}</b></span>
          </div>
          <div class="pill-strip">
            ${types.map(([k, l]) => `<button type="button" class="pill-btn ${S.spaType === k ? "is-active" : ""}" data-st="${esc(k)}">${esc(l)}</button>`).join("")}
          </div>
        </section>

        <div id="spa-list" class="grid-2">
          ${list
            .map(
              (s) => `
            <article class="card item-card">
              <div class="stack-sm">
                <div class="tag-row">
                  <span class="badge badge-spa">${esc(s.cat)}</span>
                  <span class="badge badge-neutral">${esc(s.district)}</span>
                  ${s.isPdf ? '<span class="badge badge-pri">Из PDF</span>' : ""}
                  ${s.st !== "ok" ? statusBadge(s.st) : ""}
                </div>
                <div class="item-head">
                  <h3 class="item-title">${esc(s.name)}</h3>
                  <span style="font-size:12.5px;font-weight:700">${esc(s.rt)}</span>
                </div>
                <div class="item-meta">
                  <span>🕒 ${esc(s.hr)}</span>
                  ${s.pr ? `<span>💰 <b>${esc(s.pr)}</b></span>` : ""}
                </div>
                <p class="item-desc">${esc(s.ds)}</p>
              </div>
              <div class="item-foot">
                <button type="button" class="jump-chip" data-gm="${s.id}">📍 На карте</button>
                <a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer" class="btn-primary btn-xs">Google Maps ↗</a>
              </div>
            </article>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  function renderDiscountsSub() {
    const disc = D.disc;
    return `
      <div class="stack-md">
        <div class="audit-banner audit-banner--ok">
          <div>
            <strong><code>СКИДКИ.pdf</code> — ПОЛНАЯ ВЕРСИЯ (0 заглушек):</strong> все 3 партнёра открыты и независимо проверены на конец 2026 года, плюс добавлены официальные правила <b>VAT Refund P.P.10</b> (для покупок/нового MacBook), обмена валют, такси HKT и eSIM.
          </div>
        </div>

        <div class="grid-3">
          ${disc.partners
            .map(
              (pt) => `
            <article class="card item-card">
              <div class="stack-sm">
                <div class="tag-row">
                  <span class="badge badge-disc">${esc(pt.cat)}</span>
                  <span class="badge ${pt.status === "ok" ? "badge-ok" : "badge-warn"}">${esc(pt.discount)}</span>
                </div>
                <h3 class="item-title">${esc(pt.name)}</h3>
                <div class="promo-box">
                  <span>Промокод:</span>
                  <span class="promo-code">${esc(pt.promo)}</span>
                </div>
                <p class="item-desc"><strong>Статус:</strong> ${esc(pt.statusText)}</p>
                <p class="item-desc"><strong>Цены:</strong> ${esc(pt.prices)}</p>
                <p class="item-desc"><strong>Важно:</strong> ${esc(pt.rules)}</p>
                <p class="item-desc" style="font-family:monospace;font-size:11.5px;color:var(--ink)">☎ ${esc(pt.phone)}</p>
              </div>
              <div class="item-foot">
                <div class="tag-row">
                  ${pt.lat != null ? `<button type="button" class="jump-chip" data-gm="${pt.id}">📍 Офис на карте</button>` : ""}
                  ${pt.contacts
                    .map(
                      ([lbl, sub, url]) =>
                        `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="btn-outline btn-xs">${esc(lbl)} ↗</a>`
                    )
                    .join("")}
                </div>
              </div>
            </article>`
            )
            .join("")}
        </div>

        <section class="card hero-card">
          <h3 class="item-title">Материковые пирсы залива Пханг Нга (для приватного лонгтейла Aum / Модуля A)</h3>
          <div class="grid-3">
            ${disc.piers
              .map(
                (pr, idx) => `
              <div class="box" style="padding:10px 12px;display:flex;flex-direction:column;gap:6px">
                <strong style="font-size:13px">${esc(pr[0])}</strong>
                <span style="font-size:12px;color:var(--ink-2)">${esc(pr[3])}</span>
                <div class="tag-row" style="margin-top:auto">
                  <button type="button" class="jump-chip" data-gm="pier_${idx + 1}">📍 На карте</button>
                  <a href="${esc(pr[4])}" target="_blank" rel="noopener noreferrer" class="btn-outline btn-xs">Maps ↗</a>
                </div>
              </div>`
              )
              .join("")}
          </div>
        </section>

        <section class="card hero-card">
          <div class="item-head">
            <h3 class="item-title">Официальная таблица VAT Refund P.P.10 (Revenue Department Thailand)</h3>
            <span class="badge badge-pri">Реальный возврат 4.0% – 6.1%</span>
          </div>
          <p class="item-desc" style="color:var(--ink)">${esc(disc.vatNote)}</p>
          <div class="table-scroll">
            <table class="vat-table">
              <thead>
                <tr>
                  <th>Сумма покупки (с НДС 7%)</th>
                  <th>Возврат (THB)</th>
                  <th>Ставка</th>
                  <th>Требования контроля в аэропорту вылета</th>
                </tr>
              </thead>
              <tbody>
                ${disc.vat
                  .map(
                    (r) => `
                  <tr>
                    <td><strong>${esc(r[0])}</strong></td>
                    <td><strong style="color:var(--ok)">${esc(r[1])}</strong></td>
                    <td>${esc(r[2])}</td>
                    <td>${esc(r[3])}</td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </section>

        <div class="grid-2">
          ${disc.tips
            .map(
              (tp) => `
            <article class="card item-card">
              <div class="stack-sm">
                <h3 class="item-title">${esc(tp.title)}</h3>
                ${tp.items.map((it) => `<p class="item-desc">• ${esc(it)}</p>`).join("")}
              </div>
              <div class="item-foot">
                <div class="tag-row">
                  ${tp.links
                    .map(
                      ([lbl, url]) =>
                        `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="btn-outline btn-xs">${esc(lbl)} ↗</a>`
                    )
                    .join("")}
                </div>
              </div>
            </article>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  function renderLife() {
    return `
      <div class="stack-md">
        <div class="subtabs" role="tablist" aria-label="Подразделы">
          <button type="button" class="subtab-btn ${S.lifeTab === "mkt" ? "is-active" : ""}" data-lt="mkt">Ночные рынки (${MKT_PLACES.length})</button>
          <button type="button" class="subtab-btn ${S.lifeTab === "spa" ? "is-active" : ""}" data-lt="spa">Массаж, Спа и Бани (${SPA_PLACES.length})</button>
          <button type="button" class="subtab-btn ${S.lifeTab === "disc" ? "is-active" : ""}" data-lt="disc">Скидки и VAT Refund</button>
        </div>
        ${S.lifeTab === "mkt" ? renderMarketsSub() : S.lifeTab === "spa" ? renderSpaSub() : renderDiscountsSub()}
      </div>
    `;
  }

  /* ==========================================================================
     TAB 5 — 11 PDF и приливы (All 11 Forensic Audits + Fixed RTN Tide Chart)
     ========================================================================== */
  function renderTideWidget() {
    const W = 780, H = 228, pL = 40, pR = 14, pT = 30, pB = 34;
    const bw = (W - pL - pR) / D.t.length;
    const yO = (v) => pT + (1 - v / 3.2) * (H - pT - pB);
    const sel = D.t[S.tideIdx] || D.t[4];

    const grid = [0, 1, 2, 3]
      .map(
        (g) =>
          `<line x1="${pL}" x2="${W - pR}" y1="${yO(g).toFixed(1)}" y2="${yO(g).toFixed(1)}" stroke="rgba(23,33,38,0.1)"/>` +
          `<text x="${pL - 7}" y="${(yO(g) + 4).toFixed(1)}" font-size="11.5" fill="#72808a" text-anchor="end">${g}м</text>`
      )
      .join("");

    const bars = D.t
      .map((t, i) => {
        const x = pL + i * bw;
        const on = i === S.tideIdx;
        const col = t[7] === "ok" ? "#1e7350" : t[7] === "warn" ? "#b35c1e" : "#b83b2c";
        const y7 = yO(t[3]), y12 = yO(t[6]), b0 = yO(0);
        const dayNum = t[0].match(/\d+/)[0];
        const leftX = x + bw * 0.11;
        const barW = bw * 0.35;
        const rightX = x + bw * 0.54;
        const leftCenter = leftX + barW / 2;
        return `
          <g class="tide-bar-g" data-ti="${i}">
            <rect x="${(x + 1).toFixed(1)}" y="${pT - 8}" width="${(bw - 2).toFixed(1)}" height="${H - pT + 4}" rx="6" fill="${on ? "rgba(11,93,105,0.11)" : "transparent"}" stroke="${on ? "#0b5d69" : "none"}" stroke-width="${on ? "1.4" : "0"}"/>
            <rect x="${leftX.toFixed(1)}" y="${y7.toFixed(1)}" width="${barW.toFixed(1)}" height="${(b0 - y7).toFixed(1)}" rx="3" fill="${col}"/>
            <rect x="${rightX.toFixed(1)}" y="${y12.toFixed(1)}" width="${barW.toFixed(1)}" height="${(b0 - y12).toFixed(1)}" rx="3" fill="#2a6396" opacity="0.72"/>
            <text x="${leftCenter.toFixed(1)}" y="${(y7 - 6).toFixed(1)}" font-size="10.5" font-weight="700" fill="#172126" stroke="#ffffff" stroke-width="3" paint-order="stroke" text-anchor="middle">${t[3].toFixed(1)}</text>
            <text x="${(x + bw / 2).toFixed(1)}" y="${H - 10}" font-size="12" font-weight="${on ? "800" : "600"}" fill="${on ? "#0b5d69" : "#4b5963"}" text-anchor="middle">${dayNum}</text>
          </g>`;
      })
      .join("");

    const bc = sel[7] === "ok" ? "badge-ok" : sel[7] === "warn" ? "badge-warn" : "badge-err";
    const bt = sel[7] === "ok" ? "Золотое окно" : sel[7] === "warn" ? "Осторожно" : "Не идти по камням!";

    return `
      <section class="card tide-card" id="tide-widget">
        <div class="toolbar-row">
          <div>
            <h3 class="item-title">Официальные приливы ВМС Таиланда · 6–18 фев. 2027 (Ko Thaphao Noi)</h3>
            <p class="item-desc">Кликни день: левый столбец (подписан) — 07:00 (береговые камни), правый синий — 12:00 (купание на Най Харне). Пунктир 1.2 м — порог сухого прохода.</p>
          </div>
          <a href="https://royalphuketmarina.com/wp-content/uploads/2026/12/RPM-Tide-Tables_FEB_2027_rev3.pdf" target="_blank" rel="noopener noreferrer" class="btn-outline btn-xs">PDF ВМС Таиланда ↗</a>
        </div>
        <div class="tide-svg-wrap">
          <svg viewBox="0 0 ${W} ${H}" style="width:100%;min-width:560px;height:auto;display:block" role="img" aria-label="График приливов 6-18 февраля 2027">
            ${grid}
            <line x1="${pL}" x2="${W - pR}" y1="${yO(1.2).toFixed(1)}" y2="${yO(1.2).toFixed(1)}" stroke="#1e7350" stroke-width="1.3" stroke-dasharray="5 4"/>
            ${bars}
          </svg>
        </div>
        <div class="box" style="padding:11px 13px;display:flex;flex-direction:column;gap:8px">
          <div class="item-head">
            <strong style="font-size:14px">${esc(sel[0])} · ${esc(sel[1])}</strong>
            <span class="badge ${bc}">${bt}</span>
          </div>
          <div class="tide-day-grid">
            ${[["06:00", sel[2]], ["07:00", sel[3]], ["08:00", sel[4]], ["09:00", sel[5]], ["12:00", sel[6]]]
              .map(([h, v]) => `<div class="tide-cell"><span>${h}</span><b>${v} м</b></div>`)
              .join("")}
          </div>
          <p class="item-desc" style="color:var(--ink)">${esc(sel[8])}</p>
        </div>
      </section>
    `;
  }

  function getPdfItems(key) {
    if (["r1", "r2", "r3", "r4", "r5"].includes(key)) return ROUTE_PLACES.filter((p) => p.g === key);
    if (key === "eat") return EAT_PLACES;
    if (key === "scn") return SCN_PLACES;
    if (key === "mkt") return MKT_PLACES;
    if (key === "spa") return SPA_PLACES;
    if (key === "ot") return OT_PLACES;
    if (key === "disc") return DISC_GPS_PLACES;
    return [];
  }

  function renderRoutes() {
    const pm = D.pdfs.find((x) => x[0] === S.pdfKey) || D.pdfs[3];
    const pts = getPdfItems(pm[0]);
    const visible = pts.slice(0, S.pdfLimit);
    const rem = pts.length - visible.length;
    const totalPdfLinks = D.pdfs.reduce((acc, x) => acc + x[12], 0);
    const totalVerified = D.pdfs.reduce((acc, x) => acc + x[13], 0);

    return `
      <div class="stack-md">
        <section class="card toolbar-card">
          <div class="toolbar-row">
            <div class="tag-row">
              <span class="badge badge-neutral">Всего: 11 PDF</span>
              <span class="badge badge-ok">2 ПОЛНЫХ</span>
              <span class="badge badge-pri">4 ЧАСТИЧНЫХ</span>
              <span class="badge badge-warn">5 ДЕМО</span>
              <span class="badge badge-neutral">Ссылок в PDF: ${totalPdfLinks} → Проверено мест: ${totalVerified}</span>
            </div>
            <button type="button" class="btn-outline btn-xs" data-open-pdf="r4">Приливы ВМС (Маршрут 04)</button>
          </div>
        </section>

        <div class="grid-pdf">
          ${D.pdfs
            .map(
              (r) => `
            <button type="button" class="pdf-card ${S.pdfKey === r[0] ? "is-active" : ""}" data-pdf="${r[0]}">
              <div class="item-head">
                ${pdfStatusBadge(r[3])}
                <span class="badge badge-${r[0]}">${r[13]} мест</span>
              </div>
              <div class="pdf-title">${esc(r[4])}</div>
              <div class="pdf-filename">${esc(r[5])}</div>
              <div class="pdf-stat">Ссылок в PDF: <b>${r[12]}</b></div>
            </button>`
            )
            .join("")}
        </div>

        <section class="card hero-card">
          <div class="item-head">
            <div class="tag-row" style="align-items:center">
              <h2 class="hero-title">${esc(pm[4])}</h2>
              ${pdfStatusBadge(pm[3])}
            </div>
            <span class="badge badge-${pm[0]}">${pm[12]} ссылок PDF → ${pts.length} проверено</span>
          </div>
          <div class="box" style="padding:10px 12px;font-size:12.8px;line-height:1.5">
            <strong>Форензик-аудит <code>${esc(pm[5])}</code> (${esc(pm[6])}):</strong> ${esc(pm[7])}
          </div>
          <div class="box" style="padding:10px 12px;font-size:12.8px;line-height:1.5">
            <strong>Что реально было в PDF:</strong> ${esc(pm[8])}
          </div>
          <div class="audit-banner audit-banner--teal">
            <div><strong>Интеграция под февраль 2027:</strong> ${esc(pm[9])}</div>
            <div class="tag-row">
              ${pm[10] ? `<a href="${esc(pm[11])}" target="_blank" rel="noopener noreferrer" class="btn-primary btn-xs">${esc(pm[10])} ↗</a>` : ""}
              ${pm[0] === "eat" || pm[0] === "scn" || pm[0] === "ot" ? `<button type="button" class="btn-outline btn-xs" data-jump-food="${pm[0]}">Открыть в Еда и кафе →</button>` : ""}
              ${pm[0] === "mkt" || pm[0] === "spa" || pm[0] === "disc" ? `<button type="button" class="btn-outline btn-xs" data-jump-life="${pm[0]}">Открыть в Рынки/Спа/Скидки →</button>` : ""}
            </div>
          </div>
        </section>

        ${pm[0] === "r4" ? renderTideWidget() : ""}

        <section class="card route-table">
          <div class="route-table-head">
            <span>Проверенные объекты (${pts.length}) — показано ${visible.length}</span>
            ${pm[0] === "disc" ? '<button type="button" class="btn-outline btn-xs" data-jump-life="disc">Полная таблица скидок и P.P.10 →</button>' : ""}
          </div>
          <div>
            ${visible
              .map(
                (p) => `
              <div class="route-row">
                <div class="route-row-main">
                  <div class="tag-row" style="align-items:center">
                    <span style="font-family:monospace;font-size:11.5px;color:var(--ink-3)">${esc(String(p.n).startsWith("#") ? p.n : `#${p.n}`)}</span>
                    <strong style="font-size:14px">${esc(p.name)}</strong>
                    ${p.mich ? `<span class="badge badge-pri">★ ${esc(p.mich)}</span>` : ""}
                    ${p.pick ? '<span class="badge badge-gold">★ Выбор PDF</span>' : ""}
                    ${p.st !== "ok" ? statusBadge(p.st) : ""}
                  </div>
                  <div class="item-meta">
                    <span>${esc(p.district || "")}${p.cat ? ` · ${esc(p.cat)}` : ""}</span>
                    <span>${esc(p.rt)}</span>
                    <span>🕒 ${esc(p.hr)}</span>
                    ${p.pr ? `<span>💰 <b>${esc(p.pr)}</b></span>` : ""}
                  </div>
                  <p class="item-desc">${esc(p.ds)}</p>
                </div>
                <div class="route-row-actions">
                  ${p.lat != null && p.lng != null ? `<button type="button" class="btn-outline btn-xs" data-gm="${p.id}">На карте</button>` : ""}
                  <a href="${esc(p.u)}" target="_blank" rel="noopener noreferrer" class="btn-primary btn-xs">Maps ↗</a>
                </div>
              </div>`
              )
              .join("")}
          </div>
          ${
            rem > 0
              ? `<div class="load-more-wrap" style="padding:12px"><button type="button" class="btn-outline btn-xs" data-more-pdf="60">Показать ещё (${rem} осталось)</button></div>`
              : ""
          }
        </section>
      </div>
    `;
  }

  /* ==========================================================================
     TAB 6 — Закрыто (Master 4-Category Filterable Blacklist across 11 PDFs)
     ========================================================================== */
  function getFilteredClosed() {
    const q = S.closedQuery.trim().toLowerCase();
    return D.c.filter((c) => {
      if (S.closedFilter !== "all" && c[1] !== S.closedFilter) return false;
      if (q) {
        const hay = `${GROUP_NAMES[c[0]] || ""} ${c[2]} ${c[3]} ${c[4]}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderClosedCards(list) {
    if (!list.length) {
      return '<div class="card item-card" style="text-align:center;color:var(--ink-3)">По вашему запросу предупреждений нет.</div>';
    }
    const badgeMap = {
      perm: ["badge-err", "Закрыто навсегда"],
      temp: ["badge-warn", "Временно / стройка"],
      move: ["badge-move", "Ребрендинг / переезд"],
      rule: ["badge-pri", "Критичное правило"]
    };
    return `
      <div class="grid-2">
        ${list
          .map((c) => {
            const [cls, lbl] = badgeMap[c[1]] || ["badge-warn", "Внимание"];
            return `
            <article class="card item-card">
              <div class="stack-sm">
                <div class="tag-row">
                  <span class="badge badge-${esc(c[0])}">${esc(GROUP_NAMES[c[0]] || c[0])}</span>
                  <span class="badge ${cls}">${lbl}</span>
                </div>
                <h3 class="item-title">${esc(c[2])}</h3>
                <p class="item-desc"><strong>Статус:</strong> ${esc(c[3])}</p>
              </div>
              <div class="box" style="padding:9px 11px;font-size:12.5px;line-height:1.45">
                <strong>Что делать / альтернатива:</strong> ${esc(c[4])}
              </div>
            </article>`;
          })
          .join("")}
      </div>
    `;
  }

  function renderClosed() {
    const list = getFilteredClosed();
    const cnt = (k) => D.c.filter((x) => x[1] === k).length;
    const filters = [
      ["all", `Все (${D.c.length})`],
      ["perm", `Закрыто навсегда (${cnt("perm")})`],
      ["temp", `Временно / стройка (${cnt("temp")})`],
      ["move", `Ребрендинг / переезд (${cnt("move")})`],
      ["rule", `Критичные правила (${cnt("rule")})`]
    ];

    return `
      <div class="stack-md">
        <section class="card toolbar-card">
          <div class="toolbar-row">
            <input type="search" id="closed-search" class="search-input" value="${esc(S.closedQuery)}" placeholder="Проверить место: Чехов, Grotto, Thum, Wassa, Beyond, Natural, EV, 15 фев..." />
            <span id="closed-count" style="font-size:12.5px;color:var(--ink-2)">Показано: <b>${list.length}</b> из ${D.c.length}</span>
          </div>
          <div class="pill-strip">
            ${filters.map(([k, l]) => `<button type="button" class="pill-btn ${S.closedFilter === k ? "is-active" : ""}" data-cf="${k}">${l}</button>`).join("")}
          </div>
        </section>
        <div id="closed-list">${renderClosedCards(list)}</div>
      </div>
    `;
  }

  /* -------------------- Tab Switching -------------------- */
  function switchTab(tab) {
    S.tab = tab;
    els.navTabs.forEach((b) => {
      const on = b.dataset.tab === tab;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });

    const isMap = tab === "map";
    els.body.classList.toggle("is-map-mode", isMap);
    els.content.hidden = isMap;
    els.mapView.hidden = !isMap;

    if (isMap) {
      ensureMap();
      renderMapPins();
      setTimeout(() => map.invalidateSize(), 60);
    } else {
      setDropMode(false);
      renderContentView();
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }

  function renderContentView() {
    if (S.tab === "plan") els.content.innerHTML = renderPlan();
    else if (S.tab === "food") els.content.innerHTML = renderFood();
    else if (S.tab === "life") els.content.innerHTML = renderLife();
    else if (S.tab === "routes") els.content.innerHTML = renderRoutes();
    else if (S.tab === "closed") els.content.innerHTML = renderClosed();
  }

  /* -------------------- Custom Pin Mode -------------------- */
  function setDropMode(enabled) {
    S.dropMode = enabled;
    els.mapCanvas.classList.toggle("is-drop-mode", enabled);
    els.dropBanner.hidden = !enabled;
    els.btnAddMode.classList.toggle("is-active", enabled);
    els.btnAddMode.textContent = enabled ? "Кликни карту..." : "+ Точка";
  }

  function openAddModal(lat, lng) {
    S.pendingCoords = { lat, lng };
    els.newTitle.value = "";
    els.newPrice.value = "";
    els.newDesc.value = "";
    els.newRoute.value = lat > 12.5 ? "bkk" : lng > 99.1 ? "r3" : lng > 98.65 ? "r5" : "isl";
    els.newCoords.value = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    els.addModal.hidden = false;
    setTimeout(() => els.newTitle.focus(), 40);
  }

  function closeAddModal() {
    els.addModal.hidden = true;
    S.pendingCoords = null;
  }

  /* -------------------- Event Delegation -------------------- */
  document.addEventListener("click", (e) => {
    const t = e.target.closest(
      "[data-tab],[data-go-tab],[data-pm],[data-gm],[data-fm],[data-more-food],[data-lt],[data-md],[data-st],[data-pdf],[data-open-pdf],[data-more-pdf],[data-jump-food],[data-jump-life],[data-ti],[data-cf],[data-jt],[data-mv],[data-mf],[data-layer],[data-set-status]"
    );
    if (!t) return;

    if (t.dataset.tab) { switchTab(t.dataset.tab); return; }
    if (t.dataset.goTab) { switchTab(t.dataset.goTab); return; }
    if (t.dataset.pm) { S.planMode = t.dataset.pm; renderContentView(); return; }
    if (t.dataset.gm) { openPlaceOnMap(t.dataset.gm); return; }

    if (t.dataset.fm) { S.foodMode = t.dataset.fm; S.foodLimit = 48; renderContentView(); return; }
    if (t.dataset.moreFood) { S.foodLimit += Number(t.dataset.moreFood); renderContentView(); return; }

    if (t.dataset.lt) { S.lifeTab = t.dataset.lt; renderContentView(); return; }
    if (t.dataset.md != null) { S.mktDay = t.dataset.md; renderContentView(); return; }
    if (t.dataset.st) { S.spaType = t.dataset.st; renderContentView(); return; }

    if (t.dataset.pdf) { S.pdfKey = t.dataset.pdf; S.pdfLimit = 40; renderContentView(); return; }
    if (t.dataset.openPdf) { S.pdfKey = t.dataset.openPdf; S.pdfLimit = 40; switchTab("routes"); return; }
    if (t.dataset.morePdf) { S.pdfLimit += Number(t.dataset.morePdf); renderContentView(); return; }

    if (t.dataset.jumpFood) { S.foodMode = t.dataset.jumpFood; S.foodDistrict = "all"; S.foodQuery = ""; S.foodLimit = 48; switchTab("food"); return; }
    if (t.dataset.jumpLife) { S.lifeTab = t.dataset.jumpLife; switchTab("life"); return; }

    if (t.dataset.ti != null) { S.tideIdx = Number(t.dataset.ti); renderContentView(); return; }
    if (t.dataset.cf) { S.closedFilter = t.dataset.cf; renderContentView(); return; }
    if (t.dataset.jt) {
      S.pdfKey = "r4";
      switchTab("routes");
      setTimeout(() => {
        const tw = document.getElementById("tide-widget");
        if (tw) tw.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
      return;
    }

    if (t.dataset.mv) {
      S.mapRegion = t.dataset.mv;
      els.mapRegionBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.mv === S.mapRegion));
      ensureMap();
      const v = MAP_REGIONS[S.mapRegion];
      if (v) map.flyTo(v.center, v.zoom, { duration: 0.65 });
      return;
    }

    if (t.dataset.mf) {
      S.mapFilter = t.dataset.mf;
      els.mapFilterBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.mf === S.mapFilter));
      renderMapPins();
      fitMapToFiltered();
      return;
    }

    if (t.dataset.layer) {
      const k = t.dataset.layer;
      if (k === S.mapLayer || !map) return;
      S.mapLayer = k;
      els.mapLayerBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.layer === k));
      map.removeLayer(activeTileLayer);
      activeTileLayer = createTileLayer(k).addTo(map);
      return;
    }

    if (t.dataset.setStatus && S.selectedId) {
      const st = t.dataset.setStatus;
      persisted.overrides[S.selectedId] = {
        ...(persisted.overrides[S.selectedId] || {}),
        status: st
      };
      saveState();
      renderMapPins();
      renderDetailDrawer(getPlaceById(S.selectedId));
      showToast(`Статус: «${STATUS_LABELS[st]}»`);
    }
  });

  document.addEventListener("input", (e) => {
    const id = e.target && e.target.id;
    if (id === "food-search") {
      S.foodQuery = e.target.value;
      S.foodLimit = 48;
      const list = getFilteredFood();
      const fl = document.getElementById("food-list");
      const fc = document.getElementById("food-count");
      if (fl) fl.innerHTML = renderFoodCards(list);
      if (fc) fc.innerHTML = `Показано: <b>${list.length}</b>`;
    } else if (id === "mkt-search") {
      S.mktQuery = e.target.value;
      const list = getFilteredMarkets();
      const ml = document.getElementById("mkt-list");
      const mc = document.getElementById("mkt-count");
      if (ml) {
        const tmp = document.createElement("div");
        tmp.innerHTML = renderMarketsSub();
        const fresh = tmp.querySelector("#mkt-list");
        if (fresh) ml.innerHTML = fresh.innerHTML;
      }
      if (mc) mc.innerHTML = `Найдено: <b>${list.length}</b>`;
    } else if (id === "spa-search") {
      S.spaQuery = e.target.value;
      const list = getFilteredSpa();
      const sl = document.getElementById("spa-list");
      const sc = document.getElementById("spa-count");
      if (sl) {
        const tmp = document.createElement("div");
        tmp.innerHTML = renderSpaSub();
        const fresh = tmp.querySelector("#spa-list");
        if (fresh) sl.innerHTML = fresh.innerHTML;
      }
      if (sc) sc.innerHTML = `Найдено: <b>${list.length}</b>`;
    } else if (id === "closed-search") {
      S.closedQuery = e.target.value;
      const list = getFilteredClosed();
      const cl = document.getElementById("closed-list");
      const cc = document.getElementById("closed-count");
      if (cl) cl.innerHTML = renderClosedCards(list);
      if (cc) cc.innerHTML = `Показано: <b>${list.length}</b> из ${D.c.length}`;
    }
  });

  document.addEventListener("change", (e) => {
    const id = e.target && e.target.id;
    if (id === "food-district") {
      S.foodDistrict = e.target.value;
      S.foodLimit = 48;
      renderContentView();
    } else if (id === "mkt-district") {
      S.mktDistrict = e.target.value;
      renderContentView();
    } else if (id === "spa-district") {
      S.spaDistrict = e.target.value;
      renderContentView();
    }
  });

  let notesTimer = null;
  els.detailNotes.addEventListener("input", () => {
    if (!S.selectedId) return;
    const text = els.detailNotes.value;
    clearTimeout(notesTimer);
    notesTimer = setTimeout(() => {
      persisted.overrides[S.selectedId] = {
        ...(persisted.overrides[S.selectedId] || {}),
        notes: text
      };
      saveState();
      els.saveIndicator.classList.add("is-visible");
    }, 250);
  });

  els.detailClose.addEventListener("click", () => {
    S.selectedId = null;
    els.drawer.hidden = true;
    renderMapPins();
  });

  els.detailDelete.addEventListener("click", () => {
    if (!S.selectedId) return;
    const idx = persisted.customPlaces.findIndex((p) => p.id === S.selectedId);
    if (idx === -1) return;
    persisted.customPlaces.splice(idx, 1);
    delete persisted.overrides[S.selectedId];
    saveState();
    S.selectedId = null;
    els.drawer.hidden = true;
    renderMapPins();
    showToast("Точка удалена");
  });

  els.btnFitBounds.addEventListener("click", fitMapToFiltered);
  els.btnAddMode.addEventListener("click", () => setDropMode(!S.dropMode));
  els.btnCancelDrop.addEventListener("click", () => setDropMode(false));
  els.modalClose.addEventListener("click", closeAddModal);
  els.modalCancel.addEventListener("click", closeAddModal);
  els.addModal.addEventListener("click", (e) => {
    if (e.target === els.addModal) closeAddModal();
  });

  els.addForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!S.pendingCoords) return;
    const title = els.newTitle.value.trim();
    if (!title) return;
    const place = {
      id: `custom-${Date.now()}`,
      g: els.newRoute.value,
      n: "★",
      name: title,
      cat: "Моя точка",
      district: "Личная",
      meal: "",
      mich: "",
      lat: S.pendingCoords.lat,
      lng: S.pendingCoords.lng,
      approx: 0,
      rt: "Личная",
      hr: "—",
      pr: els.newPrice.value.trim() || "—",
      st: "ok",
      ds: els.newDesc.value.trim() || "Добавлено вручную на карте.",
      u: `https://www.google.com/maps/search/?api=1&query=${S.pendingCoords.lat},${S.pendingCoords.lng}`
    };
    persisted.customPlaces.unshift(place);
    saveState();
    closeAddModal();
    selectMapPlace(place.id, { pan: true });
    showToast("Точка сохранена");
  });

  els.btnExport.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), ...persisted }, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "thailand-trip-2027-v3-notes.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Резервная копия скачана");
  });

  els.importFile.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const d = JSON.parse(String(reader.result));
        persisted = {
          overrides: d.overrides && typeof d.overrides === "object" ? d.overrides : {},
          customPlaces: Array.isArray(d.customPlaces)
            ? d.customPlaces.map((c) => ({ ...c, g: c.g || mapLegacyRoute(c.r), isCustom: true }))
            : []
        };
        saveState();
        if (S.tab === "map") renderMapPins();
        showToast("Заметки и точки загружены");
      } catch {
        showToast("Ошибка чтения JSON");
      } finally {
        els.importFile.value = "";
      }
    };
    reader.readAsText(file);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!els.addModal.hidden) closeAddModal();
    else if (S.dropMode) setDropMode(false);
    else if (!els.drawer.hidden) {
      S.selectedId = null;
      els.drawer.hidden = true;
      renderMapPins();
    }
  });

  /* -------------------- Boot -------------------- */
  els.navMapCount.textContent = String(getAllMappablePlaces().length);
  els.navFoodCount.textContent = String(UNIFIED_FOOD.length);
  els.navClosedCount.textContent = String(D.c.length);
  renderContentView();
})();

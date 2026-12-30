/* ==========================================================================
   Thailand Feb 2027 v2 — Tour Planner, 4 PDF Audits, 68 Cafes & Live Map
   ========================================================================== */

(() => {
  "use strict";

  const STORAGE_KEY = "thailand_trip_2027_v2_state";
  const D = window.TOUR_DATA;

  const ROUTE_COLORS = {
    1: "#0e7c86",
    2: "#b87318",
    3: "#2a6396",
    4: "#2c7a57",
    5: "#b8422a",
    6: "#526478"
  };

  const ROUTE_NAMES = {
    1: "01 · Восток",
    2: "02 · Олд-Таун",
    3: "03 · Самуи",
    4: "04 · Бычий перевал",
    5: "Бангкок",
    6: "Пхукет / Острова"
  };

  const MEAL_LABELS = {
    bf: "Завтрак / кофе",
    ln: "Обед",
    dn: "Ужин",
    br: "Бар / закат",
    mk: "Рынок"
  };

  const STATUS_LABELS = {
    idea: "Идея",
    want: "Хочу",
    planned: "В плане",
    visited: "Был"
  };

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
    phuket: { center: [7.93, 98.37], zoom: 11 },
    oldtown: { center: [7.8855, 98.3885], zoom: 16 },
    samui: { center: [8.92, 99.18], zoom: 8 },
    bangkok: { center: [13.747, 100.542], zoom: 13 },
    all: { center: [10.65, 99.45], zoom: 6 }
  };

  const ROUTE_LINES = [
    {
      route: 4,
      color: ROUTE_COLORS[4],
      dash: null,
      pts: [[7.777, 98.3065], [7.7778, 98.2972], [7.7761, 98.2887], [7.7829, 98.2976], [7.7895, 98.2988], [7.7973, 98.3021]]
    },
    {
      route: 1,
      color: ROUTE_COLORS[1],
      dash: "6 5",
      pts: [[8.0339, 98.3377], [8.0393, 98.3913], [8.0691, 98.4447], [7.9366, 98.41], [7.8802, 98.4259], [7.8346, 98.3836], [7.8116, 98.3902], [7.804, 98.4075], [7.8431, 98.372]]
    },
    {
      route: 3,
      color: ROUTE_COLORS[3],
      dash: "6 5",
      pts: [[8.2021, 98.2981], [8.2361, 98.4444], [8.9725, 98.8057], [9.0651, 99.2322], [9.1451, 99.3303], [9.3149, 99.6839], [9.318, 99.736], [9.5382, 99.9308]]
    },
    {
      route: 5,
      color: ROUTE_COLORS[5],
      dash: "8 6",
      pts: [[8.1132, 98.3169], [10.9, 99.2], [13.7367, 100.5231]]
    }
  ];

  const BASE_PLACES = D.p.map((p) => ({
    id: p[0],
    r: p[1],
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
    isCustom: false
  }));

  /* -------------------- State -------------------- */
  let persisted = loadState();
  const S = {
    tab: "plan",
    planMode: "core",
    mapRegion: "phuket",
    mapFilter: "all",
    mapLayer: "streets",
    selectedId: null,
    dropMode: false,
    pendingCoords: null,
    foodQuery: "",
    foodRoute: "all",
    foodMeal: "all",
    routeId: 4,
    tideIdx: 4,
    closedFilter: "all"
  };

  /* -------------------- DOM Refs -------------------- */
  const els = {
    body: document.body,
    navTabs: document.querySelectorAll("#main-nav [data-tab]"),
    navMapCount: document.getElementById("nav-map-count"),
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
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { overrides: {}, customPlaces: [] };
      const p = JSON.parse(raw);
      return {
        overrides: p.overrides && typeof p.overrides === "object" ? p.overrides : {},
        customPlaces: Array.isArray(p.customPlaces) ? p.customPlaces : []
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

  function getAllPlaces() {
    const mapOv = (p, isCustom) => {
      const ov = persisted.overrides[p.id] || {};
      return {
        ...p,
        isCustom,
        userStatus: ov.status || (p.r === 5 ? "planned" : "idea"),
        notes: typeof ov.notes === "string" ? ov.notes : ""
      };
    };
    return [
      ...persisted.customPlaces.map((p) => mapOv(p, true)),
      ...BASE_PLACES.map((p) => mapOv(p, false))
    ];
  }

  function getPlaceById(id) {
    return getAllPlaces().find((p) => p.id === id) || null;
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

  function statusBadge(st) {
    if (st === "closed") return '<span class="badge badge-err">Закрыто</span>';
    if (st === "warn") return '<span class="badge badge-warn">Нюанс</span>';
    return '<span class="badge badge-ok">Открыто</span>';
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

  /* -------------------- Leaflet Lazy Init -------------------- */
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
    return getAllPlaces().filter((p) => {
      if (S.mapFilter === "all") return true;
      if (S.mapFilter === "food") return !!p.meal;
      if (S.mapFilter === "mich") return p.mich && p.mich.includes("MICHELIN");
      if (S.mapFilter === "ex") return p.r >= 5;
      return String(p.r) === S.mapFilter;
    });
  }

  function renderMapPins() {
    if (!map) return;
    const list = getFilteredMapPlaces();
    els.mapShownCount.textContent = `${list.length} точек`;
    els.navMapCount.textContent = String(getAllPlaces().length);

    linesLayer.clearLayers();
    ROUTE_LINES.forEach((rl) => {
      if (S.mapFilter !== "all" && S.mapFilter !== String(rl.route) && !(S.mapFilter === "ex" && rl.route >= 5)) {
        return;
      }
      L.polyline(rl.pts, {
        color: rl.color,
        weight: 2.6,
        opacity: 0.7,
        dashArray: rl.dash || undefined
      }).addTo(linesLayer);
    });

    markersLayer.clearLayers();
    list.forEach((p) => {
      const isSel = p.id === S.selectedId;
      const color = p.st === "closed" ? "#b83b2c" : ROUTE_COLORS[p.r] || "#0b5d69";
      const glyph = p.userStatus === "visited" ? "✓" : p.mich ? "★" : p.meal ? "•" : String(p.n || "•");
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
        zIndexOffset: isSel ? 1200 : p.mich ? 500 : p.r === 5 ? 400 : 0
      });

      m.bindTooltip(p.name, { direction: "top", offset: [0, -4], className: "map-tip" });
      m.on("click", (ev) => {
        L.DomEvent.stopPropagation(ev);
        if (S.dropMode) return;
        selectMapPlace(p.id, { pan: false });
      });
      m.addTo(markersLayer);
    });
  }

  function selectMapPlace(id, { pan = true } = {}) {
    const p = getPlaceById(id);
    if (!p) return;
    S.selectedId = id;
    renderMapPins();
    renderDetailDrawer(p);
    if (pan && map) {
      const z = p.r === 2 ? 16 : p.r === 5 ? 13 : p.r === 3 ? 11 : 13;
      map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), z), { duration: 0.7 });
    }
  }

  function renderDetailDrawer(p) {
    if (!p) {
      els.drawer.hidden = true;
      return;
    }

    els.detailBadges.innerHTML = `
      <span class="badge badge-r${p.r}">${esc(ROUTE_NAMES[p.r] || "Точка")}</span>
      <span class="badge badge-neutral">${esc(p.cat || "Локация")}</span>
      ${statusBadge(p.st)}
      ${p.mich ? `<span class="badge badge-pri">★ ${esc(p.mich)}</span>` : ""}
    `;

    els.detailTitle.textContent = p.name;

    const meta = [
      { k: "Рейтинг", v: p.rt || "—" },
      { k: "Чек / вход", v: p.pr || "—" },
      { k: "Часы работы", v: p.hr || "Уточнять", full: true }
    ];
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
      map.flyTo([list[0].lat, list[0].lng], 13, { duration: 0.7 });
      return;
    }
    const bounds = L.latLngBounds(list.map((p) => [p.lat, p.lng]));
    map.flyToBounds(bounds, {
      paddingTopLeft: [44, 124],
      paddingBottomRight: [44, 44],
      maxZoom: 14,
      duration: 0.7
    });
  }

  function openPlaceOnMap(id) {
    const p = getPlaceById(id);
    if (!p) return;
    S.mapFilter = "all";
    els.mapFilterBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.mf === "all"));
    S.selectedId = id;
    switchTab("map");
    setTimeout(() => {
      selectMapPlace(id, { pan: true });
    }, 80);
  }

  /* -------------------- Render Views -------------------- */
  function renderPlan() {
    const ext = S.planMode === "ext";
    const days = ext ? D.ic.slice(0, 7).concat(D.ie) : D.ic;
    const pMap = Object.fromEntries(getAllPlaces().map((p) => [p.id, p]));

    return `
      <div class="stack-md">
        <section class="card hero-card">
          <div class="hero-top">
            <div>
              <h2 class="hero-title">План тура: Пхукет + выезды + Бангкок</h2>
              <p class="hero-sub">6–18 февраля 2027 · 4 разобранных маршрута, 127 проверенных точек Google Maps, 68 кафе и официальные приливы ВМС Таиланда.</p>
            </div>
            <div class="kpi-row">
              <button type="button" class="kpi-chip" data-gm="a_bkk1">Бангкок · встреча: <b>100 000 ₽</b></button>
              <button type="button" class="kpi-chip" data-gm="a_bkk2">MacBook M4 Pro 16": <b>150–170k ₽</b></button>
              <button type="button" class="kpi-chip" data-jt="1">Отлив для трека: <b>8–13 фев</b></button>
            </div>
          </div>
          <div class="audit-banner">
            <div>
              <strong>Что оказалось в 4 PDF:</strong> все 4 загруженных файла — демо-версии (<code>CONFIDENTIAL / В ПОЛНОЙ ВЕРСИИ</code> со 2-й страницы, <b>0</b> ссылок Google Maps, <b>1</b> YouTube-ссылка в №6 «Макс Проводник»). Параметры стр. 1 сохранены, а все <b>127 точек и 68 кафе</b> собраны и проверены нами независимо.
            </div>
            <button type="button" class="btn-outline btn-xs" data-go-tab="routes">Смотреть разбор PDF →</button>
          </div>
        </section>

        <section class="card toolbar-card">
          <div class="toolbar-row">
            <div class="pill-strip">
              <button type="button" class="pill-btn ${!ext ? "is-active" : ""}" data-pm="core">9–10 дней (база + Модуль A Чео Лан)</button>
              <button type="button" class="pill-btn ${ext ? "is-active" : ""}" data-pm="ext">12–14 дней (+ полный Ко Самуи)</button>
            </div>
            <button type="button" class="btn-outline btn-xs" data-jt="1">График приливов 6–18 фев →</button>
          </div>
          <div class="tag-row">
            <span class="badge badge-warn">6 фев · Китайский Новый год</span>
            <span class="badge badge-ok">8–13 фев · Золотой отлив 0.7–1.1 м</span>
            <span class="badge badge-r2">Вс 14 фев · Lard Yai Олд-Таун</span>
            <span class="badge badge-err">НЕ 15 фев · Mor Mu Dong выходной</span>
            <span class="badge badge-r5">Бангкок: Пн 8 / Пт 12 / Пн 15</span>
          </div>
        </section>

        <div class="grid-2">
          ${days
            .map(
              (d) => `
            <article class="card item-card">
              <div class="stack-sm">
                <div class="item-head">
                  <div class="tag-row">
                    <span class="badge badge-r${d[3]}">${esc(d[0])}</span>
                    <span class="badge badge-neutral">${esc(d[1])}</span>
                  </div>
                  <span style="font-size:12px;color:var(--ink-3);font-weight:600">${esc(d[2])}</span>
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
                    .filter((id) => pMap[id])
                    .map(
                      (id) =>
                        `<button type="button" class="jump-chip" data-gm="${id}">📍 ${esc(pMap[id].name.split("(")[0].trim().slice(0, 22))}</button>`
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

  function getFilteredFood() {
    const q = S.foodQuery.trim().toLowerCase();
    return getAllPlaces()
      .filter((p) => !!p.meal)
      .filter((p) => {
        if (S.foodRoute !== "all" && String(p.r) !== S.foodRoute) return false;
        if (S.foodMeal === "mich" && !(p.mich && p.mich.includes("MICHELIN"))) return false;
        if (S.foodMeal !== "all" && S.foodMeal !== "mich" && !p.meal.split(",").includes(S.foodMeal)) return false;
        if (q) {
          const hay = `${p.name} ${p.ds} ${p.cat} ${p.mich} ${ROUTE_NAMES[p.r] || ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }

  function renderFoodCards(list) {
    if (!list.length) {
      return '<div class="card item-card" style="text-align:center;color:var(--ink-3)">Ничего не нашлось — сбросьте фильтр или измените запрос.</div>';
    }
    return `
      <div class="grid-2">
        ${list
          .map(
            (p) => `
          <article class="card item-card">
            <div class="stack-sm">
              <div class="tag-row">
                <span class="badge badge-r${p.r}">${esc(ROUTE_NAMES[p.r])}</span>
                ${p.mich ? `<span class="badge badge-pri">★ ${esc(p.mich)}</span>` : ""}
                ${p.st !== "ok" ? statusBadge(p.st) : ""}
                ${p.meal
                  .split(",")
                  .map((m) => `<span class="badge badge-neutral">${esc(MEAL_LABELS[m] || m)}</span>`)
                  .join("")}
              </div>
              <div class="item-head">
                <h3 class="item-title">${esc(p.name)}</h3>
                <span style="font-size:13px;font-weight:700">${esc(p.rt)}</span>
              </div>
              <div class="item-meta">
                <span>🕒 ${esc(p.hr)}</span>
                ${p.pr ? `<span>💰 <b>${esc(p.pr)}</b></span>` : ""}
              </div>
              <p class="item-desc">${esc(p.ds)}</p>
            </div>
            <div class="item-foot">
              <button type="button" class="jump-chip" data-gm="${p.id}">📍 Показать на карте</button>
              <a href="${esc(p.u)}" target="_blank" rel="noopener noreferrer" class="btn-primary btn-xs">Google Maps ↗</a>
            </div>
          </article>`
          )
          .join("")}
      </div>
    `;
  }

  function renderFood() {
    const list = getFilteredFood();
    const totalFood = getAllPlaces().filter((p) => !!p.meal).length;
    const routes = [
      ["all", `Все (${totalFood})`],
      ["1", "01 Восток (15)"],
      ["2", "02 Олд-Таун (18)"],
      ["3", "03 Самуи (17)"],
      ["4", "04 Бычий перевал / Юг (18)"]
    ];
    const meals = [
      ["all", "Любой формат"],
      ["mich", "★ MICHELIN (16)"],
      ["bf", "Завтрак / кофе"],
      ["ln", "Обед"],
      ["dn", "Ужин"],
      ["br", "Бары / закат"],
      ["mk", "Рынки"]
    ];

    return `
      <div class="stack-md">
        <section class="card toolbar-card">
          <div class="toolbar-row">
            <input type="search" id="food-search" class="search-input" value="${esc(S.foodQuery)}" placeholder="Поиск по 68 кафе: краб, матча, MICHELIN, кофе, 15-е..." />
            <span id="food-count" style="font-size:13px;color:var(--ink-2)">Показано: <b>${list.length}</b> из ${totalFood}</span>
          </div>
          <div class="pill-strip">
            ${routes.map(([k, l]) => `<button type="button" class="pill-btn ${S.foodRoute === k ? "is-active" : ""}" data-fr="${k}">${l}</button>`).join("")}
          </div>
          <div class="pill-strip">
            ${meals.map(([k, l]) => `<button type="button" class="pill-btn ${S.foodMeal === k ? "is-active" : ""}" data-fm="${k}">${l}</button>`).join("")}
          </div>
        </section>
        <div id="food-list">${renderFoodCards(list)}</div>
      </div>
    `;
  }

  function renderTideWidget() {
    const W = 720, H = 215, pL = 38, pR = 14, pT = 24, pB = 34;
    const bw = (W - pL - pR) / D.t.length;
    const yO = (v) => pT + (1 - v / 3.2) * (H - pT - pB);
    const sel = D.t[S.tideIdx] || D.t[4];

    const grid = [0, 1, 2, 3]
      .map(
        (g) =>
          `<line x1="${pL}" x2="${W - pR}" y1="${yO(g).toFixed(1)}" y2="${yO(g).toFixed(1)}" stroke="rgba(23,33,38,0.1)"/>` +
          `<text x="${pL - 6}" y="${(yO(g) + 4).toFixed(1)}" font-size="12" fill="#77858f" text-anchor="end">${g}м</text>`
      )
      .join("");

    const bars = D.t
      .map((t, i) => {
        const x = pL + i * bw;
        const on = i === S.tideIdx;
        const col = t[7] === "ok" ? "#1e7350" : t[7] === "warn" ? "#b35c1e" : "#b83b2c";
        const y7 = yO(t[3]), y12 = yO(t[6]), b0 = yO(0);
        const dayNum = t[0].match(/\d+/)[0];
        return `
          <g class="tide-bar-g" data-ti="${i}">
            ${on ? `<rect x="${(x + 2).toFixed(1)}" y="${pT - 6}" width="${(bw - 4).toFixed(1)}" height="${H - pT - pB + 10}" rx="6" fill="rgba(11,93,105,0.11)" stroke="#0b5d69" stroke-width="1.4"/>` : ""}
            <rect x="${(x + bw * 0.14).toFixed(1)}" y="${y7.toFixed(1)}" width="${(bw * 0.33).toFixed(1)}" height="${(b0 - y7).toFixed(1)}" rx="3" fill="${col}"/>
            <rect x="${(x + bw * 0.52).toFixed(1)}" y="${y12.toFixed(1)}" width="${(bw * 0.33).toFixed(1)}" height="${(b0 - y12).toFixed(1)}" rx="3" fill="#2a6396" opacity="0.72"/>
            <text x="${(x + bw * 0.305).toFixed(1)}" y="${(y7 - 5).toFixed(1)}" font-size="11.5" font-weight="700" fill="#172126" text-anchor="middle">${t[3].toFixed(1)}</text>
            <text x="${(x + bw / 2).toFixed(1)}" y="${H - 10}" font-size="12" font-weight="${on ? "800" : "600"}" fill="${on ? "#0b5d69" : "#4b5963"}" text-anchor="middle">${dayNum}</text>
          </g>`;
      })
      .join("");

    const bc = sel[7] === "ok" ? "badge-ok" : sel[7] === "warn" ? "badge-warn" : "badge-err";
    const bt = sel[7] === "ok" ? "Золотое окно" : sel[7] === "warn" ? "Осторожно" : "Не идти по камням!";

    return `
      <section class="card tide-card">
        <div class="toolbar-row">
          <div>
            <h3 class="item-title">Официальные приливы ВМС Таиланда · 6–18 фев. 2027 (Ko Thaphao Noi)</h3>
            <p class="item-desc">Кликни день: левый столбец — 07:00 (камни берега), правый синий — 12:00 (купание на Най Харне). Пунктир 1.2 м — порог сухого прохода.</p>
          </div>
          <a href="https://royalphuketmarina.com/wp-content/uploads/2026/12/RPM-Tide-Tables_FEB_2027_rev3.pdf" target="_blank" rel="noopener noreferrer" class="btn-outline btn-xs">PDF ВМС Таиланда ↗</a>
        </div>
        <div class="tide-svg-wrap">
          <svg viewBox="0 0 ${W} ${H}" style="width:100%;min-width:540px;height:auto;display:block" role="img" aria-label="График приливов 6-18 февраля 2027">
            ${grid}
            <line x1="${pL}" x2="${W - pR}" y1="${yO(1.2).toFixed(1)}" y2="${yO(1.2).toFixed(1)}" stroke="#1e7350" stroke-width="1.3" stroke-dasharray="5 4"/>
            ${bars}
          </svg>
        </div>
        <div class="box" style="padding:12px 14px;display:flex;flex-direction:column;gap:9px">
          <div class="item-head">
            <strong style="font-size:14.5px">${esc(sel[0])} · ${esc(sel[1])}</strong>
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

  function renderRoutes() {
    const rm = D.r.find((x) => x[0] === S.routeId) || D.r[0];
    const pts = getAllPlaces().filter((p) => p.r === rm[0] && !p.isCustom);

    return `
      <div class="stack-md">
        <div class="grid-4">
          ${D.r
            .map((r) => {
              const cnt = BASE_PLACES.filter((p) => p.r === r[0]).length;
              return `
              <button type="button" class="pdf-card ${S.routeId === r[0] ? "is-active" : ""}" data-rid="${r[0]}">
                <div class="item-head">
                  <span class="badge badge-r${r[0]}">${cnt} точек Maps</span>
                  <span class="badge badge-warn">Демо-PDF</span>
                </div>
                <div class="pdf-title">${esc(r[1])}</div>
                <div class="pdf-filename">${esc(r[2])}</div>
              </button>`;
            })
            .join("")}
        </div>

        <section class="card hero-card">
          <div class="item-head">
            <h2 class="hero-title">${esc(rm[1])}</h2>
            <span class="badge badge-r${rm[0]}">${pts.length} проверенных точек</span>
          </div>
          <div class="box" style="padding:11px 13px;font-size:13px;line-height:1.5">
            <strong>Аудит файла <code>${esc(rm[2])}</code>:</strong> ${esc(rm[3])}
          </div>
          <div class="box" style="padding:11px 13px;font-size:13px;line-height:1.5">
            <strong>Что было на стр. 1 PDF:</strong> ${esc(rm[4])}
          </div>
          <div class="audit-banner" style="background:var(--teal-soft);border-color:rgba(11,93,105,0.25);color:var(--ink)">
            <div><strong>Интеграция под февраль 2027 и бюджет:</strong> ${esc(rm[5])}</div>
            ${rm[6] ? `<a href="${esc(rm[7])}" target="_blank" rel="noopener noreferrer" class="btn-primary btn-xs">${esc(rm[6])} ↗</a>` : ""}
          </div>
        </section>

        ${rm[0] === 4 ? renderTideWidget() : ""}

        <section class="card route-table">
          <div class="route-table-head">Все ${pts.length} проверенных точек и кафе маршрута</div>
          <div>
            ${pts
              .map(
                (p) => `
              <div class="route-row">
                <div class="route-row-main">
                  <div class="tag-row" style="align-items:center">
                    <span style="font-family:monospace;font-size:12px;color:var(--ink-3)">#${p.n}</span>
                    <strong style="font-size:14.5px">${esc(p.name)}</strong>
                    ${p.mich ? `<span class="badge badge-pri">★ ${esc(p.mich)}</span>` : ""}
                    ${p.st !== "ok" ? statusBadge(p.st) : ""}
                  </div>
                  <div class="item-meta">
                    <span>${esc(p.cat)}</span>
                    <span>${esc(p.rt)}</span>
                    <span>🕒 ${esc(p.hr)}</span>
                    ${p.pr ? `<span>💰 <b>${esc(p.pr)}</b></span>` : ""}
                  </div>
                  <p class="item-desc">${esc(p.ds)}</p>
                </div>
                <div class="route-row-actions">
                  <button type="button" class="btn-outline btn-xs" data-gm="${p.id}">На карте</button>
                  <a href="${esc(p.u)}" target="_blank" rel="noopener noreferrer" class="btn-primary btn-xs">Maps ↗</a>
                </div>
              </div>`
              )
              .join("")}
          </div>
        </section>
      </div>
    `;
  }

  function renderClosed() {
    const list = D.c.filter((c) => S.closedFilter === "all" || c[1] === S.closedFilter);
    const filters = [
      ["all", `Все (${D.c.length})`],
      ["perm", "Закрыто навсегда"],
      ["temp", "Временно / стройка"],
      ["rule", "Критичные правила и даты"]
    ];

    return `
      <div class="stack-md">
        <section class="card toolbar-card">
          <div class="toolbar-row">
            <div class="pill-strip">
              ${filters.map(([k, l]) => `<button type="button" class="pill-btn ${S.closedFilter === k ? "is-active" : ""}" data-cf="${k}">${l}</button>`).join("")}
            </div>
            <span style="font-size:12.5px;color:var(--ink-3)">Проверено на конец 2026 — не трать время на закрытые точки</span>
          </div>
        </section>

        <div class="grid-2">
          ${list
            .map(
              (c) => `
            <article class="card item-card">
              <div class="stack-sm">
                <div class="tag-row">
                  <span class="badge badge-r${c[0]}">${esc(ROUTE_NAMES[c[0]])}</span>
                  <span class="badge ${c[1] === "perm" ? "badge-err" : "badge-warn"}">
                    ${c[1] === "perm" ? "Закрыто навсегда" : c[1] === "temp" ? "Временно / нестабильно" : "Критичное правило"}
                  </span>
                </div>
                <h3 class="item-title">${esc(c[2])}</h3>
                <p class="item-desc"><strong>Статус:</strong> ${esc(c[3])}</p>
              </div>
              <div class="box" style="padding:9px 11px;font-size:12.5px;line-height:1.45">
                <strong>Что делать / альтернатива:</strong> ${esc(c[4])}
              </div>
            </article>`
            )
            .join("")}
        </div>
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
    els.newRoute.value = lat > 12.5 ? "5" : lat > 8.6 && lng > 99 ? "3" : "6";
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
    const t = e.target.closest("[data-tab],[data-go-tab],[data-pm],[data-gm],[data-fr],[data-fm],[data-rid],[data-ti],[data-cf],[data-jt],[data-mv],[data-mf],[data-layer],[data-set-status]");
    if (!t) return;

    if (t.dataset.tab) { switchTab(t.dataset.tab); return; }
    if (t.dataset.goTab) { switchTab(t.dataset.goTab); return; }
    if (t.dataset.pm) { S.planMode = t.dataset.pm; renderContentView(); return; }
    if (t.dataset.gm) { openPlaceOnMap(t.dataset.gm); return; }
    if (t.dataset.fr) { S.foodRoute = t.dataset.fr; renderContentView(); return; }
    if (t.dataset.fm) { S.foodMeal = t.dataset.fm; renderContentView(); return; }
    if (t.dataset.rid) { S.routeId = Number(t.dataset.rid); renderContentView(); return; }
    if (t.dataset.ti != null) { S.tideIdx = Number(t.dataset.ti); renderContentView(); return; }
    if (t.dataset.cf) { S.closedFilter = t.dataset.cf; renderContentView(); return; }
    if (t.dataset.jt) { S.routeId = 4; switchTab("routes"); return; }

    if (t.dataset.mv) {
      S.mapRegion = t.dataset.mv;
      els.mapRegionBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.mv === S.mapRegion));
      ensureMap();
      const v = MAP_REGIONS[S.mapRegion];
      if (v) map.flyTo(v.center, v.zoom, { duration: 0.7 });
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
    if (e.target && e.target.id === "food-search") {
      S.foodQuery = e.target.value;
      const list = getFilteredFood();
      const total = getAllPlaces().filter((p) => !!p.meal).length;
      const fl = document.getElementById("food-list");
      const fc = document.getElementById("food-count");
      if (fl) fl.innerHTML = renderFoodCards(list);
      if (fc) fc.innerHTML = `Показано: <b>${list.length}</b> из ${total}`;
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
      r: Number(els.newRoute.value),
      n: "★",
      name: title,
      cat: "Моя точка",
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
    S.mapFilter = "all";
    els.mapFilterBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.mf === "all"));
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
    a.download = "thailand-trip-2027-notes.json";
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
          customPlaces: Array.isArray(d.customPlaces) ? d.customPlaces : []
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
  els.navMapCount.textContent = String(getAllPlaces().length);
  renderContentView();
})();

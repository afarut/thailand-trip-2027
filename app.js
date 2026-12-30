/* ==========================================================================
   Thailand Trip Interactive Map — Application Logic
   ========================================================================== */

(() => {
  "use strict";

  const STORAGE_KEY = "thailand_trip_2027_state_v1";

  const STATUS_LABELS = {
    idea: "Идея",
    want: "Хочу",
    planned: "В плане",
    visited: "Был"
  };

  const REGION_VIEWS = {
    all: { center: [10.6, 99.4], zoom: 6 },
    phuket: { center: [7.89, 98.34], zoom: 11 },
    daytrips: { center: [8.25, 98.35], zoom: 9 },
    bangkok: { center: [13.748, 100.545], zoom: 13 }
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

  /* -------------------- State -------------------- */
  const defaultState = {
    overrides: {}, // { [placeId]: { status, notes } }
    customPlaces: []
  };

  let persisted = loadState();
  let activeRegion = "all";
  let activeCategory = "all";
  let activeStatus = "all";
  let searchQuery = "";
  let selectedId = null;
  let isDropMode = false;
  let pendingCoords = null;
  let currentLayerKey = "streets";

  /* -------------------- DOM Refs -------------------- */
  const els = {
    shell: document.getElementById("app-shell"),
    sidebar: document.getElementById("sidebar"),
    mobileOpenBtn: document.getElementById("mobile-open-sidebar"),
    mobileCloseBtn: document.getElementById("mobile-close-sidebar"),
    desktopToggleBtn: document.getElementById("desktop-toggle-sidebar"),
    mobileCount: document.getElementById("mobile-count"),
    regionBtns: document.querySelectorAll(".region-btn"),
    summaryChips: document.querySelectorAll(".summary-chip"),
    searchInput: document.getElementById("search-input"),
    searchClear: document.getElementById("search-clear"),
    categoryFilters: document.getElementById("category-filters"),
    statusBtns: document.querySelectorAll(".status-tab"),
    placesCount: document.getElementById("places-count"),
    placesList: document.getElementById("places-list"),
    mapCanvas: document.getElementById("map"),
    layerBtns: document.querySelectorAll(".seg-btn"),
    btnFitBounds: document.getElementById("btn-fit-bounds"),
    btnAddMode: document.getElementById("btn-add-mode"),
    btnCancelDrop: document.getElementById("btn-cancel-drop"),
    dropBanner: document.getElementById("drop-banner"),
    btnExport: document.getElementById("btn-export"),
    importFile: document.getElementById("import-file"),

    // Detail drawer
    drawer: document.getElementById("detail-drawer"),
    detailClose: document.getElementById("detail-close"),
    detailCategory: document.getElementById("detail-category"),
    detailRegion: document.getElementById("detail-region"),
    detailTitle: document.getElementById("detail-title"),
    detailSubtitle: document.getElementById("detail-subtitle"),
    detailMeta: document.getElementById("detail-meta"),
    detailDescription: document.getElementById("detail-description"),
    detailTipBox: document.getElementById("detail-tip-box"),
    detailTip: document.getElementById("detail-tip"),
    detailStatusPicker: document.getElementById("detail-status-picker"),
    detailNotes: document.getElementById("detail-notes"),
    saveIndicator: document.getElementById("save-indicator"),
    detailGmaps: document.getElementById("detail-gmaps"),
    detailDelete: document.getElementById("detail-delete"),

    // Modal
    addModal: document.getElementById("add-modal"),
    modalClose: document.getElementById("modal-close"),
    modalCancel: document.getElementById("modal-cancel"),
    addForm: document.getElementById("add-place-form"),
    newTitle: document.getElementById("new-title"),
    newCategory: document.getElementById("new-category"),
    newRegion: document.getElementById("new-region"),
    newBudget: document.getElementById("new-budget"),
    newStatus: document.getElementById("new-status"),
    newCoords: document.getElementById("new-coords"),
    newDescription: document.getElementById("new-description"),

    toast: document.getElementById("toast")
  };

  /* -------------------- Map Init -------------------- */
  const map = L.map("map", {
    center: [8.6, 98.8],
    zoom: 7,
    zoomControl: false,
    preferCanvas: true
  });

  L.control.zoom({ position: "bottomleft" }).addTo(map);

  let activeTileLayer = createTileLayer(currentLayerKey).addTo(map);
  const markersLayer = L.layerGroup().addTo(map);
  const markerMap = new Map();

  function createTileLayer(key) {
    const cfg = TILE_LAYERS[key] || TILE_LAYERS.streets;
    return L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom
    });
  }

  /* -------------------- Persistence -------------------- */
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      const parsed = JSON.parse(raw);
      return {
        overrides: parsed.overrides && typeof parsed.overrides === "object" ? parsed.overrides : {},
        customPlaces: Array.isArray(parsed.customPlaces) ? parsed.customPlaces : []
      };
    } catch {
      return structuredClone(defaultState);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      showToast("Не удалось сохранить в браузере (проверь настройки приватности)");
    }
  }

  /* -------------------- Data Helpers -------------------- */
  function getAllPlaces() {
    const base = window.THAILAND_PLACES.map((p) => {
      const ov = persisted.overrides[p.id] || {};
      return {
        ...p,
        status: ov.status || p.status || "idea",
        notes: typeof ov.notes === "string" ? ov.notes : "",
        isCustom: false
      };
    });

    const custom = persisted.customPlaces.map((p) => {
      const ov = persisted.overrides[p.id] || {};
      return {
        ...p,
        status: ov.status || p.status || "want",
        notes: typeof ov.notes === "string" ? ov.notes : p.notes || "",
        isCustom: true
      };
    });

    return [...custom, ...base];
  }

  function getFilteredPlaces() {
    const q = searchQuery.trim().toLowerCase();
    return getAllPlaces().filter((p) => {
      if (activeRegion !== "all" && p.region !== activeRegion) return false;
      if (activeCategory !== "all" && p.category !== activeCategory) return false;
      if (activeStatus !== "all" && p.status !== activeStatus) return false;
      if (q) {
        const hay = [
          p.title,
          p.subtitle,
          p.description,
          p.febTip,
          p.budget,
          p.logistics,
          p.notes,
          window.THAILAND_CATEGORIES[p.category]?.label,
          window.THAILAND_REGIONS[p.region]
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function pluralizePlaces(n) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return `${n} место`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} места`;
    return `${n} мест`;
  }

  /* -------------------- Render Category Filters -------------------- */
  function renderCategoryFilters() {
    const scoped = getAllPlaces().filter(
      (p) => activeRegion === "all" || p.region === activeRegion
    );
    const counts = { all: scoped.length };
    scoped.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });

    const frag = document.createDocumentFragment();

    const allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = `cat-pill${activeCategory === "all" ? " is-active" : ""}`;
    allBtn.dataset.category = "all";
    allBtn.textContent = `Все (${counts.all})`;
    frag.appendChild(allBtn);

    Object.values(window.THAILAND_CATEGORIES).forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `cat-pill${activeCategory === cat.id ? " is-active" : ""}`;
      btn.dataset.category = cat.id;

      const dot = document.createElement("span");
      dot.className = "cat-dot";
      dot.style.background = cat.color;

      const label = document.createElement("span");
      label.textContent = `${cat.label} (${counts[cat.id] || 0})`;

      btn.append(dot, label);
      frag.appendChild(btn);
    });

    els.categoryFilters.innerHTML = "";
    els.categoryFilters.appendChild(frag);
  }

  /* -------------------- Render Markers -------------------- */
  function buildMarkerIcon(place, isSelected) {
    const cat = window.THAILAND_CATEGORIES[place.category] || window.THAILAND_CATEGORIES.beaches;
    const classes = ["custom-pin"];
    if (isSelected) classes.push("is-active");
    if (place.status === "planned") classes.push("is-planned");
    if (place.status === "visited") classes.push("is-visited");

    const html = `
      <div class="${classes.join(" ")}" style="background:${cat.color}">
        <span class="custom-pin-inner">${place.status === "visited" ? "✓" : cat.icon}</span>
      </div>
    `;

    return L.divIcon({
      className: "custom-pin-wrap",
      html,
      iconSize: [32, 32],
      iconAnchor: [16, 32],
      tooltipAnchor: [0, -30]
    });
  }

  function renderMarkers(places) {
    markersLayer.clearLayers();
    markerMap.clear();

    places.forEach((place) => {
      const isSelected = place.id === selectedId;
      const marker = L.marker([place.lat, place.lng], {
        icon: buildMarkerIcon(place, isSelected),
        zIndexOffset: isSelected ? 1000 : place.category === "business" ? 400 : 0
      });

      marker.bindTooltip(place.title, {
        direction: "top",
        offset: [0, -4],
        className: "map-label-tooltip"
      });

      marker.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        if (isDropMode) return;
        selectPlace(place.id, { pan: true, openDrawer: true });
      });

      marker.addTo(markersLayer);
      markerMap.set(place.id, marker);
    });
  }

  /* -------------------- Render Sidebar List -------------------- */
  function renderList(places) {
    els.placesCount.textContent = pluralizePlaces(places.length);
    els.mobileCount.textContent = String(places.length);

    if (!places.length) {
      els.placesList.innerHTML = `
        <div class="empty-state">
          По этим фильтрам пока ничего не нашлось.<br/>
          Попробуй сбросить категорию или добавить свою точку на карте.
        </div>
      `;
      return;
    }

    const frag = document.createDocumentFragment();
    places.forEach((place) => {
      const cat = window.THAILAND_CATEGORIES[place.category] || window.THAILAND_CATEGORIES.beaches;
      const card = document.createElement("button");
      card.type = "button";
      card.role = "listitem";
      card.className = `place-card${place.id === selectedId ? " is-selected" : ""}`;
      card.dataset.placeId = place.id;

      card.innerHTML = `
        <div class="place-card-top">
          <span class="place-card-cat">
            <span class="cat-dot" style="background:${cat.color}"></span>
            <span>${escapeHtml(cat.label)}</span>
          </span>
          <span class="status-pill status-pill--${place.status}">${STATUS_LABELS[place.status] || "Идея"}</span>
        </div>
        <h3 class="place-card-title">${escapeHtml(place.title)}</h3>
        <p class="place-card-desc">${escapeHtml(place.description || place.subtitle || "")}</p>
        <div class="place-card-meta">
          <span>${escapeHtml(window.THAILAND_REGIONS[place.region] || "Таиланд")}</span>
          ${place.budget ? `<span class="place-card-budget">· ${escapeHtml(place.budget)}</span>` : ""}
          ${place.notes ? `<span>· есть заметка</span>` : ""}
        </div>
      `;

      card.addEventListener("click", () => {
        selectPlace(place.id, { pan: true, openDrawer: true });
        if (window.innerWidth <= 860) {
          els.sidebar.classList.remove("is-mobile-open");
        }
      });

      frag.appendChild(card);
    });

    els.placesList.innerHTML = "";
    els.placesList.appendChild(frag);
  }

  /* -------------------- Detail Drawer -------------------- */
  function renderDetailDrawer(place) {
    if (!place) {
      els.drawer.hidden = true;
      return;
    }

    const cat = window.THAILAND_CATEGORIES[place.category] || window.THAILAND_CATEGORIES.beaches;
    els.detailCategory.textContent = cat.label;
    els.detailCategory.style.background = cat.color;
    els.detailRegion.textContent = window.THAILAND_REGIONS[place.region] || "Таиланд";

    els.detailTitle.textContent = place.title;
    els.detailSubtitle.textContent = place.subtitle || `${place.lat.toFixed(4)}, ${place.lng.toFixed(4)}`;

    const metaItems = [];
    if (place.budget) metaItems.push({ label: "Бюджет", val: place.budget });
    if (place.duration) metaItems.push({ label: "Время", val: place.duration });
    if (place.logistics) metaItems.push({ label: "Как добраться", val: place.logistics });
    if (!metaItems.length) {
      metaItems.push({
        label: "Координаты",
        val: `${place.lat.toFixed(4)}, ${place.lng.toFixed(4)}`
      });
    }

    els.detailMeta.innerHTML = metaItems
      .map(
        (m, idx) => `
        <div class="meta-tile${metaItems.length % 2 === 1 && idx === metaItems.length - 1 ? " meta-tile--full" : ""}">
          <span class="meta-tile-label">${escapeHtml(m.label)}</span>
          <span class="meta-tile-val">${escapeHtml(m.val)}</span>
        </div>
      `
      )
      .join("");

    els.detailDescription.textContent = place.description || "Пользовательская точка на карте.";

    if (place.febTip) {
      els.detailTip.textContent = place.febTip;
      els.detailTipBox.hidden = false;
    } else {
      els.detailTipBox.hidden = true;
    }

    els.detailStatusPicker.querySelectorAll(".pick-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.setStatus === place.status);
    });

    els.detailNotes.value = place.notes || "";
    els.saveIndicator.classList.remove("is-visible");

    els.detailGmaps.href = `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`;
    els.detailDelete.hidden = !place.isCustom;

    els.drawer.hidden = false;
  }

  function selectPlace(id, { pan = false, openDrawer = true } = {}) {
    const place = getAllPlaces().find((p) => p.id === id);
    if (!place) return;

    selectedId = id;
    renderAll();

    if (openDrawer) {
      renderDetailDrawer(place);
    }

    if (pan) {
      const targetZoom = place.region === "bangkok" ? 14 : place.region === "daytrips" ? 10 : 13;
      map.flyTo([place.lat, place.lng], Math.max(map.getZoom(), targetZoom), {
        duration: 0.75
      });
    }

    const card = els.placesList.querySelector(`[data-place-id="${CSS.escape(id)}"]`);
    if (card) {
      card.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  /* -------------------- Master Render -------------------- */
  function renderAll() {
    renderCategoryFilters();
    const filtered = getFilteredPlaces();
    renderList(filtered);
    renderMarkers(filtered);
  }

  function fitToPlaces(places) {
    if (!places.length) return;
    if (places.length === 1) {
      map.flyTo([places[0].lat, places[0].lng], 13, { duration: 0.7 });
      return;
    }
    const bounds = L.latLngBounds(places.map((p) => [p.lat, p.lng]));
    map.flyToBounds(bounds, {
      paddingTopLeft: [60, 72],
      paddingBottomRight: [60, 60],
      maxZoom: 13,
      duration: 0.75
    });
  }

  /* -------------------- Drop Mode & Custom Places -------------------- */
  function setDropMode(enabled) {
    isDropMode = enabled;
    els.mapCanvas.classList.toggle("is-drop-mode", enabled);
    els.dropBanner.hidden = !enabled;
    els.btnAddMode.classList.toggle("is-active", enabled);
    els.btnAddMode.querySelector("span").textContent = enabled ? "Кликни по карте..." : "Добавить точку";

    if (enabled && window.innerWidth <= 860) {
      els.sidebar.classList.remove("is-mobile-open");
    }
  }

  function openAddModal(lat, lng) {
    pendingCoords = { lat, lng };
    els.newTitle.value = "";
    els.newBudget.value = "";
    els.newDescription.value = "";
    els.newStatus.value = "want";
    els.newCategory.value = activeCategory !== "all" ? activeCategory : "beaches";

    // Auto-guess region by latitude
    if (lat > 12.5) {
      els.newRegion.value = "bangkok";
    } else if (lat > 7.73 && lat < 8.18 && lng > 98.24 && lng < 98.45) {
      els.newRegion.value = "phuket";
    } else {
      els.newRegion.value = "daytrips";
    }

    els.newCoords.value = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    els.addModal.hidden = false;
    setTimeout(() => els.newTitle.focus(), 50);
  }

  function closeAddModal() {
    els.addModal.hidden = true;
    pendingCoords = null;
  }

  /* -------------------- Toast -------------------- */
  let toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 2800);
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  /* -------------------- Event Listeners -------------------- */

  // Region tabs
  els.regionBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeRegion = btn.dataset.region;
      activeCategory = "all";
      els.regionBtns.forEach((b) => b.classList.toggle("is-active", b === btn));

      // Close drawer if selected place is outside the new region
      if (selectedId && activeRegion !== "all") {
        const cur = getAllPlaces().find((p) => p.id === selectedId);
        if (cur && cur.region !== activeRegion) {
          selectedId = null;
          els.drawer.hidden = true;
        }
      }

      renderAll();

      const filtered = getFilteredPlaces();
      if (filtered.length) {
        fitToPlaces(filtered);
      } else if (REGION_VIEWS[activeRegion]) {
        map.flyTo(REGION_VIEWS[activeRegion].center, REGION_VIEWS[activeRegion].zoom, {
          duration: 0.75
        });
      }
    });
  });

  // Summary quick jumps
  els.summaryChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const targetId = chip.dataset.jump;
      activeRegion = "all";
      activeCategory = "all";
      activeStatus = "all";
      searchQuery = "";
      els.searchInput.value = "";
      els.searchClear.hidden = true;
      els.regionBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.region === "all"));
      els.statusBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.status === "all"));
      selectPlace(targetId, { pan: true, openDrawer: true });
      if (window.innerWidth <= 860) {
        els.sidebar.classList.remove("is-mobile-open");
      }
    });
  });

  // Category filter delegation
  els.categoryFilters.addEventListener("click", (e) => {
    const pill = e.target.closest(".cat-pill");
    if (!pill) return;
    activeCategory = pill.dataset.category;
    renderAll();
  });

  // Status filter tabs
  els.statusBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeStatus = btn.dataset.status;
      els.statusBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      renderAll();
    });
  });

  // Search
  els.searchInput.addEventListener("input", () => {
    searchQuery = els.searchInput.value;
    els.searchClear.hidden = !searchQuery;
    renderAll();
  });

  els.searchClear.addEventListener("click", () => {
    searchQuery = "";
    els.searchInput.value = "";
    els.searchClear.hidden = true;
    renderAll();
    els.searchInput.focus();
  });

  // Map layer switcher
  els.layerBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.layer;
      if (key === currentLayerKey) return;
      currentLayerKey = key;
      els.layerBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      map.removeLayer(activeTileLayer);
      activeTileLayer = createTileLayer(key).addTo(map);
    });
  });

  // Fit bounds
  els.btnFitBounds.addEventListener("click", () => {
    fitToPlaces(getFilteredPlaces());
  });

  // Sidebar toggles
  els.mobileOpenBtn.addEventListener("click", () => {
    els.sidebar.classList.add("is-mobile-open");
  });

  els.mobileCloseBtn.addEventListener("click", () => {
    els.sidebar.classList.remove("is-mobile-open");
  });

  els.desktopToggleBtn.addEventListener("click", () => {
    els.shell.classList.toggle("is-sidebar-collapsed");
    setTimeout(() => map.invalidateSize(), 300);
  });

  // Detail drawer events
  els.detailClose.addEventListener("click", () => {
    selectedId = null;
    els.drawer.hidden = true;
    renderAll();
  });

  els.detailStatusPicker.addEventListener("click", (e) => {
    const btn = e.target.closest(".pick-btn");
    if (!btn || !selectedId) return;
    const newStatus = btn.dataset.setStatus;
    persisted.overrides[selectedId] = {
      ...(persisted.overrides[selectedId] || {}),
      status: newStatus
    };
    saveState();
    renderAll();
    const updated = getAllPlaces().find((p) => p.id === selectedId);
    renderDetailDrawer(updated);
    showToast(`Статус обновлён: «${STATUS_LABELS[newStatus]}»`);
  });

  let notesTimer = null;
  els.detailNotes.addEventListener("input", () => {
    if (!selectedId) return;
    const text = els.detailNotes.value;
    clearTimeout(notesTimer);
    notesTimer = setTimeout(() => {
      persisted.overrides[selectedId] = {
        ...(persisted.overrides[selectedId] || {}),
        notes: text
      };
      saveState();
      els.saveIndicator.classList.add("is-visible");
      renderList(getFilteredPlaces());
    }, 250);
  });

  els.detailDelete.addEventListener("click", () => {
    if (!selectedId) return;
    const idx = persisted.customPlaces.findIndex((p) => p.id === selectedId);
    if (idx === -1) return;
    persisted.customPlaces.splice(idx, 1);
    delete persisted.overrides[selectedId];
    saveState();
    selectedId = null;
    els.drawer.hidden = true;
    renderAll();
    showToast("Точка удалена");
  });

  // Add place mode
  els.btnAddMode.addEventListener("click", () => {
    setDropMode(!isDropMode);
  });

  els.btnCancelDrop.addEventListener("click", () => {
    setDropMode(false);
  });

  map.on("click", (e) => {
    if (isDropMode) {
      setDropMode(false);
      openAddModal(e.latlng.lat, e.latlng.lng);
      return;
    }
    if (selectedId && window.innerWidth <= 860) {
      selectedId = null;
      els.drawer.hidden = true;
      renderAll();
    }
  });

  els.modalClose.addEventListener("click", closeAddModal);
  els.modalCancel.addEventListener("click", closeAddModal);
  els.addModal.addEventListener("click", (e) => {
    if (e.target === els.addModal) closeAddModal();
  });

  els.addForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!pendingCoords) return;

    const title = els.newTitle.value.trim();
    if (!title) return;

    const place = {
      id: `custom-${Date.now()}`,
      title,
      subtitle: "Добавлено вручную",
      category: els.newCategory.value,
      region: els.newRegion.value,
      lat: pendingCoords.lat,
      lng: pendingCoords.lng,
      budget: els.newBudget.value.trim(),
      status: els.newStatus.value,
      description: els.newDescription.value.trim() || "Личная точка на карте маршрута.",
      notes: ""
    };

    persisted.customPlaces.unshift(place);
    saveState();
    closeAddModal();

    activeRegion = "all";
    activeCategory = "all";
    activeStatus = "all";
    els.regionBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.region === "all"));
    els.statusBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.status === "all"));

    selectPlace(place.id, { pan: true, openDrawer: true });
    showToast("Точка добавлена на карту");
  });

  // Export / Import JSON
  els.btnExport.addEventListener("click", () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      ...persisted
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "thailand-trip-2027-backup.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Файл резервной копии сохранён");
  });

  els.importFile.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (typeof data !== "object" || !data) throw new Error("bad json");
        persisted = {
          overrides: data.overrides && typeof data.overrides === "object" ? data.overrides : {},
          customPlaces: Array.isArray(data.customPlaces) ? data.customPlaces : []
        };
        saveState();
        renderAll();
        showToast("Точки и заметки успешно загружены");
      } catch {
        showToast("Ошибка чтения JSON-файла");
      } finally {
        els.importFile.value = "";
      }
    };
    reader.readAsText(file);
  });

  // Escape key closes modal/drawer/drop-mode
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!els.addModal.hidden) {
      closeAddModal();
    } else if (isDropMode) {
      setDropMode(false);
    } else if (!els.drawer.hidden) {
      selectedId = null;
      els.drawer.hidden = true;
      renderAll();
    }
  });

  /* -------------------- Initial Render -------------------- */
  renderAll();
  fitToPlaces(getFilteredPlaces());
})();

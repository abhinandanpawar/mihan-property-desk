(function () {
  'use strict';

  const Engine = window.MihanCatalogEngine;
  const InquiryService = window.MihanInquiryService;
  const WizardEngine = window.MihanPostPropertyEngine;

  const SHORTLIST_STORAGE_KEY = 'mihan_property_desk_shortlist_v1';

  const VERIFIED_ICON_SVG =
    '<svg class="badge-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">' +
    '<path d="M10 1.75L12.1 3.35L14.75 3.15L15.6 5.65L17.85 7.05L17.25 9.65L18.25 12.1L16.3 13.9L15.95 16.5L13.35 16.95L11.55 18.85L9.15 17.85L6.55 18.45L5.15 16.2L2.65 15.35L2.85 12.7L1.25 10.6L2.75 8.4L2.55 5.75L5.05 4.9L6.45 2.65L9.05 3.25L10 1.75Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>' +
    '<path d="M7.2 10.2L9.1 12.1L13.1 8.1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';

  const EXTERNAL_LINK_SVG =
    '<svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true">' +
    '<path d="M11 3.5H16.5V9M16.5 3.5L9.5 10.5M14.5 11.5V15.5C14.5 16.0523 14.0523 16.5 13.5 16.5H4.5C3.94772 16.5 3.5 16.0523 3.5 15.5V6.5C3.5 5.94772 3.94772 5.5 4.5 5.5H8.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';

  const INFO_ICON_SVG =
    '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true" style="flex-shrink:0;margin-top:2px;">' +
    '<circle cx="10" cy="10" r="8" stroke="currentColor" stroke-width="1.5"/>' +
    '<path d="M10 9V14M10 6.5H10.01" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
    '</svg>';

  const FOCUSABLE_SELECTOR = [
    'a[href]:not([tabindex="-1"])',
    'button:not([disabled]):not([tabindex="-1"])',
    'input:not([disabled]):not([type="hidden"]):not([tabindex="-1"])',
    'select:not([disabled]):not([tabindex="-1"])',
    'textarea:not([disabled]):not([tabindex="-1"])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(', ');

  let catalog = [];
  let state = Engine.parseQueryToState(window.location.search);
  let shortlistedIds = loadShortlist();
  let openPopoverId = null;
  let lastOverlayTrigger = null;
  let toastTimer = null;
  let activeView = 'listings';

  // DOM Cache
  const els = {
    viewNavBtns: document.querySelectorAll('[data-view-nav]'),
    viewPanels: document.querySelectorAll('[data-view-panel]'),
    navQueueCount: document.getElementById('nav-queue-count'),
    brandResetLink: document.getElementById('brand-reset-link'),
    benchmarkSummary: document.getElementById('corridor-benchmark-summary'),

    // Filter bar
    intentBtns: document.querySelectorAll('.intent-btn'),
    searchInput: document.getElementById('search-input'),
    searchClearBtn: document.getElementById('search-clear-btn'),
    typeTabs: document.querySelectorAll('.type-tab'),
    btnLocality: document.getElementById('btn-locality'),
    labelLocality: document.getElementById('label-locality'),
    localityOptions: document.getElementById('locality-options'),
    btnBudget: document.getElementById('btn-budget'),
    labelBudget: document.getElementById('label-budget'),
    budgetOptions: document.getElementById('budget-options'),
    budgetPopoverTitle: document.getElementById('budget-popover-title'),
    btnBhk: document.getElementById('btn-bhk'),
    labelBhk: document.getElementById('label-bhk'),
    bhkOptions: document.getElementById('bhk-options'),
    btnPossession: document.getElementById('btn-possession'),
    labelPossession: document.getElementById('label-possession'),
    possessionOptions: document.getElementById('possession-options'),
    btnMore: document.getElementById('btn-more'),
    labelMore: document.getElementById('label-more'),
    furnishingOptions: document.getElementById('furnishing-options'),
    filterParking: document.getElementById('filter-parking'),
    filterRera: document.getElementById('filter-rera'),

    // Catalog & Empty state
    resultsHeading: document.getElementById('results-heading'),
    activeChips: document.getElementById('active-chips'),
    clearAllBtn: document.getElementById('clear-all-btn'),
    sortSelect: document.getElementById('sort-select'),
    propertyGrid: document.getElementById('property-grid'),
    emptyState: document.getElementById('empty-state'),
    emptyActiveFilters: document.getElementById('empty-active-filters'),
    emptySuggestions: document.getElementById('empty-suggestions'),
    emptyClearAllBtn: document.getElementById('empty-clear-all-btn'),

    // Drawers & Info Modal
    backdrop: document.getElementById('backdrop'),
    detailDrawer: document.getElementById('property-detail-drawer'),
    detailDrawerBadgeSlot: document.getElementById('detail-drawer-badge-slot'),
    detailDrawerTitle: document.getElementById('detail-drawer-title'),
    detailDrawerLocality: document.getElementById('detail-drawer-locality'),
    detailDrawerBody: document.getElementById('detail-drawer-body'),
    detailDrawerFooter: document.getElementById('detail-drawer-footer'),
    closeDetailDrawerBtn: document.getElementById('close-detail-drawer-btn'),

    shortlistBtn: document.getElementById('shortlist-btn'),
    shortlistCount: document.getElementById('shortlist-count'),
    drawerShortlistCount: document.getElementById('drawer-shortlist-count'),
    shortlistDrawer: document.getElementById('shortlist-drawer'),
    shortlistItems: document.getElementById('shortlist-items'),
    closeShortlistBtn: document.getElementById('close-shortlist-btn'),
    clearShortlistBtn: document.getElementById('clear-shortlist-btn'),
    copyShareLinkBtn: document.getElementById('copy-share-link-btn'),

    infoModal: document.getElementById('info-modal'),
    infoModalTitle: document.getElementById('info-modal-title'),
    infoModalBody: document.getElementById('info-modal-body'),
    closeInfoModalBtn: document.getElementById('close-info-modal-btn'),
    infoModalOkBtn: document.getElementById('info-modal-ok-btn'),
    footerGuideBtn: document.getElementById('footer-guide-btn'),
    footerReraBtn: document.getElementById('footer-rera-btn'),

    toast: document.getElementById('toast'),
  };

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 2800);
  }

  // ==================== VIEW NAVIGATION ====================
  function switchView(viewName) {
    const valid = ['listings', 'post', 'queue'];
    const target = valid.includes(viewName) ? viewName : 'listings';
    activeView = target;
    closeAllPopovers();

    els.viewPanels.forEach((panel) => {
      panel.hidden = panel.dataset.viewPanel !== target;
    });

    els.viewNavBtns.forEach((btn) => {
      const isMatch = btn.dataset.viewNav === target;
      if (btn.classList.contains('nav-link')) {
        btn.classList.toggle('is-active', isMatch);
        if (isMatch) {
          btn.setAttribute('aria-current', 'page');
        } else {
          btn.removeAttribute('aria-current');
        }
      }
    });

    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  // ==================== SHORTLIST STORAGE ====================
  function loadShortlist() {
    try {
      const raw = window.localStorage.getItem(SHORTLIST_STORAGE_KEY);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? new Set(parsed.filter((id) => typeof id === 'string')) : new Set();
    } catch (_err) {
      return new Set();
    }
  }

  function saveShortlist() {
    try {
      window.localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(Array.from(shortlistedIds)));
    } catch (_err) {
      // Ignore private mode / quota errors
    }
  }

  // ==================== URL SYNC & STATE ====================
  function syncUrlFromState() {
    const query = Engine.serializeStateToQuery(state);
    const nextUrl = `${window.location.pathname}${query}${window.location.hash || ''}`;
    if (window.location.search !== query) {
      window.history.replaceState(null, '', nextUrl);
    }
  }

  function updateState(patch, options) {
    const next = Object.assign({}, state, patch);
    if (patch.intent && patch.intent !== state.intent && !('budget' in patch)) {
      next.budget = '';
    }
    state = Engine.normalizeState(next);
    if (!options || !options.skipUrlSync) {
      syncUrlFromState();
    }
    renderCatalogAll();
  }

  function resetAllFilters() {
    updateState({
      type: 'all',
      q: '',
      localities: [],
      budget: '',
      bhk: [],
      possession: '',
      furnishing: '',
      parking: false,
      reraOnly: false,
      sort: 'relevance',
    });
  }

  // ==================== POPOVERS ====================
  function closeAllPopovers() {
    document.querySelectorAll('.popover').forEach((p) => {
      p.hidden = true;
    });
    document.querySelectorAll('.facet-btn[aria-expanded]').forEach((b) => {
      b.setAttribute('aria-expanded', 'false');
    });
    openPopoverId = null;
  }

  function togglePopover(popoverId, triggerBtn) {
    const wasOpen = openPopoverId === popoverId;
    closeAllPopovers();
    if (!wasOpen) {
      const popover = document.getElementById(popoverId);
      if (popover) {
        popover.hidden = false;
        triggerBtn.setAttribute('aria-expanded', 'true');
        openPopoverId = popoverId;
      }
    }
  }

  // ==================== BADGE & CARD RENDERING ====================
  function renderReraBadge(item, detailed) {
    if (Engine.isMahaReraVerified(item)) {
      const label = detailed
        ? `MahaRERA Verified · ${escapeHtml(item.reraId)}`
        : `MahaRERA: ${escapeHtml(item.reraId)}`;
      return `<span class="badge-rera tabular-nums">${VERIFIED_ICON_SVG}<span>${label}</span></span>`;
    }
    return '<span class="badge-resale">Resale / Unregistered</span>';
  }

  function typeDisplayName(type, count) {
    const map = {
      all: count === 1 ? 'Property' : 'Properties',
      plots: count === 1 ? 'Plot' : 'Plots',
      flats: count === 1 ? 'Flat' : 'Flats',
      villas: count === 1 ? 'Villa' : 'Villas',
      commercial: count === 1 ? 'Commercial Space' : 'Commercial Spaces',
    };
    return map[type] || 'Properties';
  }

  function heartSvg(filled) {
    if (filled) {
      return '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
    }
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
  }

  const PIN_ICON_SVG =
    '<svg class="inline-pin-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>' +
    '<circle cx="12" cy="10" r="3"/>' +
    '</svg>';

  function buildCardSpecs(item) {
    const col1Label = item.type === 'plots' ? 'Plot Area' : 'Area';
    const col1Val = `${Number(item.areaSqFt || 0).toLocaleString('en-IN')} sq.ft.`;
    const col2Label = 'Possession';
    const col2Val = item.possession || '—';
    let col3Label = 'Furnishing';
    let col3Val = item.furnishing || '—';
    if (item.type === 'plots') {
      col3Label = item.roadWidthFt ? 'Road / Facing' : 'Facing';
      const shortFacing = (item.facing || '—').replace(' Facing', '');
      col3Val = item.roadWidthFt
        ? `${item.roadWidthFt}ft · ${shortFacing}`
        : shortFacing || 'Freehold';
    }
    return [
      { label: col1Label, value: col1Val },
      { label: col2Label, value: col2Val },
      { label: col3Label, value: col3Val },
    ];
  }

  function renderFacetOptions() {
    els.localityOptions.innerHTML = Engine.LOCALITIES.map((loc) => {
      const checked = state.localities.includes(loc) ? 'checked' : '';
      return `<label class="check-option">
        <input type="checkbox" value="${escapeHtml(loc)}" data-locality-check ${checked} />
        <span>${escapeHtml(loc)}</span>
      </label>`;
    }).join('');

    const bands = Engine.BUDGET_BANDS[state.intent] || Engine.BUDGET_BANDS.buy;
    els.budgetPopoverTitle.textContent = state.intent === 'rent' ? 'Monthly Rent Band' : 'Buy Budget Band';
    els.budgetOptions.innerHTML = bands
      .map((band) => {
        const selected = state.budget === band.id ? 'is-selected' : '';
        return `<button type="button" class="pill-option ${selected}" data-budget-band="${escapeHtml(band.id)}" aria-pressed="${state.budget === band.id}">${escapeHtml(band.label)}</button>`;
      })
      .join('');

    els.bhkOptions.innerHTML = Engine.BHK_OPTIONS.map((bhk) => {
      const active = state.bhk.includes(bhk);
      return `<button type="button" class="pill-option ${active ? 'is-selected' : ''}" data-bhk-opt="${escapeHtml(bhk)}" aria-pressed="${active}">${escapeHtml(bhk)}</button>`;
    }).join('');

    els.possessionOptions.innerHTML = Engine.POSSESSION_OPTIONS.map((pos) => {
      const active = state.possession === pos;
      return `<button type="button" class="pill-option ${active ? 'is-selected' : ''}" data-possession-opt="${escapeHtml(pos)}" aria-pressed="${active}">${escapeHtml(pos)}</button>`;
    }).join('');

    els.furnishingOptions.innerHTML = Engine.FURNISHING_OPTIONS.map((furn) => {
      const active = state.furnishing === furn;
      return `<button type="button" class="pill-option ${active ? 'is-selected' : ''}" data-furnishing-opt="${escapeHtml(furn)}" aria-pressed="${active}">${escapeHtml(furn)}</button>`;
    }).join('');

    els.filterParking.checked = state.parking;
    els.filterRera.checked = state.reraOnly;
  }

  function renderFilterChrome() {
    els.intentBtns.forEach((btn) => {
      const active = btn.dataset.intent === state.intent;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (els.searchInput.value !== state.q) {
      els.searchInput.value = state.q;
    }
    els.searchClearBtn.hidden = !state.q;

    const counts = Engine.computeTypeCounts(catalog, state);
    els.typeTabs.forEach((tab) => {
      const active = tab.dataset.type === state.type;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      const countEl = tab.querySelector('[data-count-for]');
      if (countEl) {
        countEl.textContent = counts[tab.dataset.type] || 0;
      }
    });

    if (state.localities.length > 0) {
      const locText =
        state.localities.length <= 2
          ? state.localities.join(', ')
          : `${state.localities[0]} +${state.localities.length - 1}`;
      els.labelLocality.textContent = `Locality: ${locText}`;
      els.btnLocality.classList.add('is-active');
    } else {
      els.labelLocality.textContent = 'Locality';
      els.btnLocality.classList.remove('is-active');
    }

    const activeBand = Engine.getBudgetBand(state.intent, state.budget);
    if (activeBand) {
      els.labelBudget.textContent = `Budget: ${activeBand.label}`;
      els.btnBudget.classList.add('is-active');
    } else {
      els.labelBudget.textContent = 'Budget';
      els.btnBudget.classList.remove('is-active');
    }

    if (state.bhk.length > 0) {
      els.labelBhk.textContent = `BHK: ${state.bhk.join(', ')}`;
      els.btnBhk.classList.add('is-active');
    } else {
      els.labelBhk.textContent = 'BHK';
      els.btnBhk.classList.remove('is-active');
    }

    if (state.possession) {
      els.labelPossession.textContent = `Possession: ${state.possession}`;
      els.btnPossession.classList.add('is-active');
    } else {
      els.labelPossession.textContent = 'Possession';
      els.btnPossession.classList.remove('is-active');
    }

    const moreCount = (state.furnishing ? 1 : 0) + (state.parking ? 1 : 0) + (state.reraOnly ? 1 : 0);
    if (moreCount > 0) {
      els.labelMore.textContent = `More Filters (${moreCount})`;
      els.btnMore.classList.add('is-active');
    } else {
      els.labelMore.textContent = 'More Filters';
      els.btnMore.classList.remove('is-active');
    }

    els.sortSelect.value = state.sort;
  }

  function buildActiveChipsList() {
    const chips = [];
    if (state.type !== 'all') {
      chips.push({ key: 'type', value: state.type, label: state.type.charAt(0).toUpperCase() + state.type.slice(1) });
    }
    if (state.q) chips.push({ key: 'q', value: state.q, label: `"${state.q}"` });
    state.localities.forEach((loc) => chips.push({ key: 'locality', value: loc, label: loc }));
    const band = Engine.getBudgetBand(state.intent, state.budget);
    if (band) chips.push({ key: 'budget', value: band.id, label: band.label });
    state.bhk.forEach((b) => chips.push({ key: 'bhk', value: b, label: b }));
    if (state.possession) chips.push({ key: 'possession', value: state.possession, label: state.possession });
    if (state.furnishing) chips.push({ key: 'furnishing', value: state.furnishing, label: state.furnishing });
    if (state.parking) chips.push({ key: 'parking', value: '1', label: 'Parking Available' });
    if (state.reraOnly) chips.push({ key: 'reraOnly', value: '1', label: 'RERA Verified Only' });
    return chips;
  }

  function removeChip(key, value) {
    const map = {
      type: () => updateState({ type: 'all' }),
      q: () => updateState({ q: '' }),
      locality: () => updateState({ localities: state.localities.filter((l) => l !== value) }),
      budget: () => updateState({ budget: '' }),
      bhk: () => updateState({ bhk: state.bhk.filter((b) => b !== value) }),
      possession: () => updateState({ possession: '' }),
      furnishing: () => updateState({ furnishing: '' }),
      parking: () => updateState({ parking: false }),
      reraOnly: () => updateState({ reraOnly: false }),
    };
    if (map[key]) map[key]();
  }

  function renderSummaryAndChips(filteredCount) {
    const intentSuffix = state.intent === 'rent' ? ' for Rent' : '';
    const noun = typeDisplayName(state.type, filteredCount);
    els.resultsHeading.innerHTML = `Showing <span class="tabular-nums">${filteredCount}</span> ${escapeHtml(noun)}${intentSuffix} in MIHAN, Nagpur`;

    const chips = buildActiveChipsList();
    els.activeChips.innerHTML = chips
      .map(
        (chip) =>
          `<span class="filter-chip">
            <span>${escapeHtml(chip.label)}</span>
            <button type="button" class="remove-chip" data-remove-key="${escapeHtml(chip.key)}" data-remove-value="${escapeHtml(chip.value)}" aria-label="Remove ${escapeHtml(chip.label)} filter">×</button>
          </span>`
      )
      .join('');

    els.clearAllBtn.hidden = !Engine.hasActiveFilters(state);
  }

  function renderListings(items) {
    if (items.length === 0) {
      els.propertyGrid.innerHTML = '';
      renderEmptyState();
      return;
    }

    els.emptyState.hidden = true;
    els.propertyGrid.innerHTML = items
      .map((item) => {
        const isSaved = shortlistedIds.has(item.id);
        const priceStr = Engine.formatPrice(item);
        const unitRateStr = Engine.formatUnitRate(item.priceInr, item.areaSqFt, item.intent);
        const landmarkChips = (Array.isArray(item.landmarks) ? item.landmarks : [])
          .slice(0, 3)
          .map((lm) => `<span class="landmark-chip tabular-nums">${escapeHtml(lm.chipLabel || lm.name)} <strong class="landmark-chip-km">${escapeHtml(lm.distanceKm)} km</strong></span>`)
          .join('');
        const specsStrip = buildCardSpecs(item)
          .map(
            (spec) => `<div class="card-spec-item">
              <span class="card-spec-label">${escapeHtml(spec.label)}</span>
              <span class="card-spec-val tabular-nums">${escapeHtml(spec.value)}</span>
            </div>`
          )
          .join('');

        return `<article class="property-card" data-listing-id="${escapeHtml(item.id)}" data-rera="${Engine.isMahaReraVerified(item) ? 'true' : 'false'}">
          <div class="card-media">
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)} in ${escapeHtml(item.subLocality)}" loading="lazy" />
            <div class="card-media-scrim" aria-hidden="true"></div>
            <div class="card-badge-slot">${renderReraBadge(item, false)}</div>
            <button
              type="button"
              class="heart-btn ${isSaved ? 'is-shortlisted' : ''}"
              data-toggle-shortlist="${escapeHtml(item.id)}"
              aria-pressed="${isSaved}"
              aria-label="${isSaved ? 'Remove from shortlist' : 'Save to shortlist'}: ${escapeHtml(item.title)}"
            >${heartSvg(isSaved)}</button>
          </div>
          <div class="card-body">
            <div class="card-info">
              <div class="card-price-row">
                <span class="card-price tabular-nums">${escapeHtml(priceStr)}</span>
                <span class="card-rate tabular-nums">${escapeHtml(unitRateStr)}</span>
              </div>
              <h3 class="card-title">${escapeHtml(item.title)}</h3>
              <p class="card-locality">${PIN_ICON_SVG}<span>${escapeHtml(item.subLocality)} · ${escapeHtml(item.project)}</span></p>
              <div class="card-specs-strip">${specsStrip}</div>
              <div class="card-landmarks">${landmarkChips}</div>
            </div>
            <div class="card-actions">
              <button type="button" class="btn btn-subtle card-btn-sm" data-open-details="${escapeHtml(item.id)}">Details</button>
              <button
                type="button"
                class="btn btn-secondary card-btn-sm"
                data-inquiry-trigger
                data-intent="site_visit"
                data-property-id="${escapeHtml(item.id)}"
                data-property-title="${escapeHtml(item.title)}"
                data-property-locality="${escapeHtml(item.subLocality)}"
                data-property-price="${escapeHtml(priceStr)}"
              >Site Visit</button>
              <button
                type="button"
                class="btn btn-primary card-btn-sm"
                data-inquiry-trigger
                data-intent="callback"
                data-property-id="${escapeHtml(item.id)}"
                data-property-title="${escapeHtml(item.title)}"
                data-property-locality="${escapeHtml(item.subLocality)}"
                data-property-price="${escapeHtml(priceStr)}"
              >Contact</button>
            </div>
          </div>
        </article>`;
      })
      .join('');
  }

  function renderEmptyState() {
    els.emptyState.hidden = false;
    const chips = buildActiveChipsList();
    els.emptyActiveFilters.innerHTML = chips
      .map(
        (chip) =>
          `<span class="filter-chip">
            <span>${escapeHtml(chip.label)}</span>
            <button type="button" class="remove-chip" data-remove-key="${escapeHtml(chip.key)}" data-remove-value="${escapeHtml(chip.value)}" aria-label="Remove ${escapeHtml(chip.label)} filter">×</button>
          </span>`
      )
      .join('');

    const suggestions = Engine.computeRelaxationSuggestions(catalog, state);
    els.emptySuggestions.innerHTML = suggestions
      .map(
        (sug, idx) =>
          `<button type="button" class="suggestion-btn" data-suggestion-idx="${idx}">
            <span>${escapeHtml(sug.label)}</span>
            <span class="suggestion-count tabular-nums">${sug.count} ${sug.count === 1 ? 'listing' : 'listings'}</span>
          </button>`
      )
      .join('');

    els.emptySuggestions._suggestions = suggestions;
  }

  function renderShortlistBadgeAndDrawer() {
    if (catalog.length > 0) {
      const validIds = new Set(catalog.map((c) => c.id));
      let changed = false;
      shortlistedIds.forEach((id) => {
        if (!validIds.has(id)) {
          shortlistedIds.delete(id);
          changed = true;
        }
      });
      if (changed) saveShortlist();
    }

    const count = shortlistedIds.size;
    els.shortlistCount.textContent = count;
    els.drawerShortlistCount.textContent = count;

    if (count === 0) {
      els.shortlistItems.innerHTML =
        '<p style="color: var(--on-surface-variant); margin: 0.5rem 0;">No properties shortlisted yet. Click the heart icon on any MIHAN listing to save it here across page reloads.</p>';
      els.clearShortlistBtn.hidden = true;
      return;
    }

    els.clearShortlistBtn.hidden = false;
    const savedListings = catalog.filter((item) => shortlistedIds.has(item.id));
    els.shortlistItems.innerHTML = savedListings
      .map(
        (item) => `<div class="shortlist-item">
          <img class="shortlist-thumb" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" />
          <div class="shortlist-item-body">
            <span class="shortlist-item-price tabular-nums">${escapeHtml(Engine.formatPrice(item))}</span>
            <span class="shortlist-item-title">${escapeHtml(item.title)}</span>
            <span class="shortlist-item-meta">${escapeHtml(item.subLocality)} · ${escapeHtml(Engine.formatAreaLabel(item))}</span>
            <div class="shortlist-item-actions">
              <button type="button" class="text-btn" data-open-details="${escapeHtml(item.id)}">View Details</button>
              <button type="button" class="text-btn" data-toggle-shortlist="${escapeHtml(item.id)}">Remove</button>
            </div>
          </div>
        </div>`
      )
      .join('');
  }

  function toggleShortlist(id) {
    if (shortlistedIds.has(id)) {
      shortlistedIds.delete(id);
      showToast('Removed from shortlist');
    } else {
      shortlistedIds.add(id);
      showToast('Saved to shortlist');
    }
    saveShortlist();
    renderCatalogAll();
  }

  function renderCatalogAll() {
    renderFacetOptions();
    renderFilterChrome();
    const filtered = Engine.filterProperties(catalog, state);
    const sorted = Engine.sortProperties(filtered, state.sort);
    renderSummaryAndChips(sorted.length);
    renderListings(sorted);
    renderShortlistBadgeAndDrawer();
  }

  // ==================== OVERLAYS: PROPERTY DETAIL DRAWER, SHORTLIST DRAWER, INFO MODAL ====================
  function closeAllSideOverlays(restoreFocus) {
    els.detailDrawer.hidden = true;
    els.shortlistDrawer.hidden = true;
    els.infoModal.hidden = true;
    els.backdrop.hidden = true;
    if (restoreFocus && lastOverlayTrigger && typeof lastOverlayTrigger.focus === 'function') {
      lastOverlayTrigger.focus();
    }
  }

  function openShortlistDrawer(trigger) {
    closeAllPopovers();
    closeAllSideOverlays(false);
    lastOverlayTrigger = trigger || document.activeElement;
    renderShortlistBadgeAndDrawer();
    els.backdrop.hidden = false;
    els.shortlistDrawer.hidden = false;
    els.closeShortlistBtn.focus();
  }

  function openPropertyDetailDrawer(id, trigger) {
    const item = catalog.find((c) => c.id === id);
    if (!item) return;

    closeAllPopovers();
    closeAllSideOverlays(false);
    lastOverlayTrigger = trigger || document.activeElement;

    const isRera = Engine.isMahaReraVerified(item);
    const isSaved = shortlistedIds.has(item.id);
    const priceStr = Engine.formatPrice(item);
    const rateStr = Engine.formatUnitRate(item.priceInr, item.areaSqFt, item.intent);

    els.detailDrawerBadgeSlot.innerHTML = renderReraBadge(item, true);
    els.detailDrawerTitle.textContent = item.title;
    els.detailDrawerLocality.textContent = `${item.subLocality} · ${item.project}`;

    const complianceBlock = isRera
      ? `<div class="rera-callout-box" role="note">
          <div class="rera-callout-head">
            ${VERIFIED_ICON_SVG}
            <div>
              <p class="rera-callout-title">MahaRERA Registered Project</p>
              <p class="rera-callout-id tabular-nums">Registration ID: ${escapeHtml(item.reraId)}</p>
            </div>
          </div>
          <a class="portal-verify-link" id="verify-portal-link" href="${escapeHtml(Engine.MAHARERA_PORTAL_URL)}" target="_blank" rel="noopener noreferrer">
            ${EXTERNAL_LINK_SVG}<span>Verify on MahaRERA Portal</span>
          </a>
        </div>`
      : `<div class="resale-disclaimer-box" id="drawer-resale-disclaimer" role="note">
          ${INFO_ICON_SVG}
          <div>
            <p class="resale-disclaimer-title">Resale / Unregistered Listing — Independent Verification Required</p>
            <p>${escapeHtml(item.resaleDisclaimer || 'Resale / unregistered property. Buyers must independently verify title documents before paying any booking amount.')}</p>
            <a class="portal-verify-link" id="verify-portal-link" href="${escapeHtml(Engine.MAHARERA_PORTAL_URL)}" target="_blank" rel="noopener noreferrer">
              ${EXTERNAL_LINK_SVG}<span>Search MahaRERA Portal</span>
            </a>
          </div>
        </div>`;

    const specs = [
      { label: item.type === 'plots' ? 'Plot Size' : 'Area & Config', value: Engine.formatAreaLabel(item) },
      { label: 'Possession', value: item.possession },
      { label: 'Ownership', value: item.ownership || 'Freehold' },
      { label: 'Facing / Road', value: `${item.facing || '—'}${item.roadWidthFt ? ` · ${item.roadWidthFt} ft Road` : ''}` },
      { label: 'Furnishing', value: item.furnishing || '—' },
      { label: 'Parking', value: item.parking ? item.parkingLabel || 'Available' : 'No Dedicated Parking' },
    ];

    const landmarks = Array.isArray(item.landmarks) ? item.landmarks : [];
    const corridorsText = Engine.CORRIDOR_BENCHMARKS.corridors.map((c) => `${c.name} (${c.range})`).join(' · ');

    els.detailDrawerBody.innerHTML = `
      <div class="drawer-hero-wrap">
        <img class="drawer-hero" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" />
      </div>
      <div class="drawer-price-bar">
        <div>
          <span class="drawer-price-label">${item.intent === 'rent' ? 'Monthly Rent' : 'Guide Price'}</span>
          <span class="drawer-price-val tabular-nums">${escapeHtml(priceStr)}</span>
        </div>
        <span class="drawer-rate-pill tabular-nums">${escapeHtml(rateStr)}</span>
      </div>
      ${complianceBlock}
      <div>
        <h3 class="drawer-section-title">Key Property Facts</h3>
        <div class="spec-grid">
          ${specs
            .map(
              (s) => `<div class="spec-cell">
                <span class="spec-label">${escapeHtml(s.label)}</span>
                <span class="spec-value tabular-nums">${escapeHtml(s.value)}</span>
              </div>`
            )
            .join('')}
        </div>
      </div>
      <div class="benchmark-card">
        <p class="drawer-section-title" style="margin-bottom:0.25rem;">MIHAN Corridor Benchmarks</p>
        <strong class="tabular-nums">${escapeHtml(Engine.CORRIDOR_BENCHMARKS.summary)}</strong>
        <p>${escapeHtml(item.corridorNote || '')}</p>
        <p class="tabular-nums" style="font-size:12px;">${escapeHtml(corridorsText)}</p>
      </div>
      <div>
        <h3 class="drawer-section-title">Nearby MIHAN Landmarks</h3>
        <ul class="landmarks-list" id="drawer-landmarks-list">
          ${landmarks
            .map(
              (lm) => `<li>
                <span>${escapeHtml(lm.name)}</span>
                <span class="landmark-distance tabular-nums">${escapeHtml(lm.distanceKm)} km</span>
              </li>`
            )
            .join('')}
        </ul>
      </div>
      <div>
        <h3 class="drawer-section-title">Key Highlights</h3>
        <ul class="highlight-list">
          ${(item.highlights || []).map((h) => `<li class="highlight-pill">${escapeHtml(h)}</li>`).join('')}
        </ul>
      </div>
    `;

    els.detailDrawerFooter.innerHTML = `
      <button type="button" class="btn btn-secondary" data-drawer-shortlist="${escapeHtml(item.id)}">
        ${isSaved ? 'Saved in Shortlist' : 'Save to Shortlist'}
      </button>
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-left:auto;">
        <button
          type="button"
          class="btn btn-secondary"
          data-inquiry-trigger
          data-intent="site_visit"
          data-property-id="${escapeHtml(item.id)}"
          data-property-title="${escapeHtml(item.title)}"
          data-property-locality="${escapeHtml(item.subLocality)}"
          data-property-price="${escapeHtml(priceStr)}"
        >Book Site Visit</button>
        <button
          type="button"
          class="btn btn-primary"
          data-inquiry-trigger
          data-intent="callback"
          data-property-id="${escapeHtml(item.id)}"
          data-property-title="${escapeHtml(item.title)}"
          data-property-locality="${escapeHtml(item.subLocality)}"
          data-property-price="${escapeHtml(priceStr)}"
        >Contact Agent</button>
      </div>
    `;

    els.backdrop.hidden = false;
    els.detailDrawer.hidden = false;
    els.closeDetailDrawerBtn.focus();
  }

  function openInfoModal(topic, trigger) {
    closeAllPopovers();
    closeAllSideOverlays(false);
    lastOverlayTrigger = trigger || document.activeElement;

    if (topic === 'rera') {
      els.infoModalTitle.textContent = 'MahaRERA & Resale Verification Guide';
      els.infoModalBody.innerHTML = `
        <p style="margin:0;">Listings with an active Maharashtra RERA registration carry a green <strong>MahaRERA</strong> badge with their project ID and a direct link to verify on the official <a href="${escapeHtml(Engine.MAHARERA_PORTAL_URL)}" target="_blank" rel="noopener noreferrer" style="color:var(--primary);font-weight:600;">MahaRERA Project Search Portal</a>.</p>
        <p style="margin:0;">Secondary-market resale or unregistered individual plots carry a neutral <strong>Resale / Unregistered</strong> badge and an independent title-verification disclaimer.</p>
      `;
    } else {
      els.infoModalTitle.textContent = 'MIHAN, Nagpur Buyer & Renter Guide';
      els.infoModalBody.innerHTML = `
        <p style="margin:0;"><strong>MIHAN (Multi-modal International Cargo Hub and Airport at Nagpur)</strong> spans residential townships, NMRDA plots, and IT/SEZ offices along Wardha Road and Nagpur Metro.</p>
        <ul class="highlight-list">
          <li class="highlight-pill">MIHAN SEZ: TCS, Infosys, AIIMS &amp; IIM Nagpur</li>
          <li class="highlight-pill">Khapri: Direct Nagpur Metro &amp; Railway hub</li>
          <li class="highlight-pill">Jamtha: VCA Stadium &amp; Outer Ring Road</li>
          <li class="highlight-pill">Chinchbhavan &amp; Wardha Road: Fast Airport access</li>
        </ul>
      `;
    }

    els.backdrop.hidden = false;
    els.infoModal.hidden = false;
    els.closeInfoModalBtn.focus();
  }

  // ==================== ACCESSIBLE INQUIRY & SITE-VISIT MODAL (PR #3 + PR #6) ====================
  const inquiryModal = (function initInquiryModal() {
    const backdrop = document.getElementById('inquiry-modal-backdrop');
    const dialog = document.getElementById('inquiry-modal-dialog');
    const closeBtn = document.getElementById('inquiry-modal-close-btn');
    const titleEl = document.getElementById('inquiry-modal-title');
    const contextPill = document.getElementById('modal-property-context');
    const toggleCallbackBtn = document.getElementById('toggle-callback');
    const toggleVisitBtn = document.getElementById('toggle-visit');

    const formView = document.getElementById('inquiry-form-view');
    const form = document.getElementById('inquiry-form');
    const fullNameInput = document.getElementById('inq-full-name');
    const mobileGroup = document.getElementById('inq-mobile-group');
    const mobileInput = document.getElementById('inq-mobile');
    const emailInput = document.getElementById('inq-email');
    const windowSelect = document.getElementById('inq-callback-window');
    const whatsappCheckbox = document.getElementById('inq-whatsapp');
    const termsCheckbox = document.getElementById('inq-terms');
    const honeypotInput = document.getElementById('inq-company-website');
    const submitBtn = document.getElementById('submit-inquiry-btn');

    const fullNameError = document.getElementById('inq-full-name-error');
    const mobileError = document.getElementById('inq-mobile-error');
    const emailError = document.getElementById('inq-email-error');
    const termsError = document.getElementById('inq-terms-error');

    const errorBanner = document.getElementById('submission-error-banner');
    const errorText = document.getElementById('submission-error-text');
    const retryBtn = document.getElementById('retry-submission-btn');
    const fallbackMailto = document.getElementById('fallback-mailto-link');

    const receiptView = document.getElementById('inquiry-receipt-view');
    const receiptRef = document.getElementById('receipt-reference-id');
    const receiptProp = document.getElementById('receipt-property');
    const receiptLoc = document.getElementById('receipt-locality');
    const receiptIntent = document.getElementById('receipt-intent');
    const receiptWindow = document.getElementById('receipt-window');
    const receiptExpected = document.getElementById('receipt-expected-time');
    const receiptWhatsapp = document.getElementById('receipt-whatsapp');
    const receiptTimestamp = document.getElementById('receipt-timestamp');
    const receiptDoneBtn = document.getElementById('receipt-done-btn');

    const mState = {
      isOpen: false,
      isSubmitting: false,
      triggerEl: null,
      intent: 'callback',
      clientRequestId: null,
      property: {
        id: 'general-mihan',
        title: 'General MIHAN Property Inquiry',
        locality: 'MIHAN, Nagpur',
        price: '',
      },
    };

    function generateRequestId() {
      if (window.crypto && typeof window.crypto.randomUUID === 'function') {
        return window.crypto.randomUUID();
      }
      return 'req-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
    }

    function setFieldError(inputEl, errEl, msg, groupEl) {
      if (msg) {
        inputEl.setAttribute('aria-invalid', 'true');
        if (groupEl) groupEl.classList.add('is-invalid');
        errEl.textContent = msg;
        errEl.hidden = false;
      } else {
        inputEl.removeAttribute('aria-invalid');
        if (groupEl) groupEl.classList.remove('is-invalid');
        errEl.textContent = '';
        errEl.hidden = true;
      }
    }

    function clearErrors() {
      setFieldError(fullNameInput, fullNameError, '');
      setFieldError(mobileInput, mobileError, '', mobileGroup);
      setFieldError(emailInput, emailError, '');
      setFieldError(termsCheckbox, termsError, '');
    }

    function setIntent(intent) {
      mState.intent = intent === 'site_visit' ? 'site_visit' : 'callback';
      const isVisit = mState.intent === 'site_visit';
      toggleCallbackBtn.setAttribute('aria-pressed', String(!isVisit));
      toggleVisitBtn.setAttribute('aria-pressed', String(isVisit));
      titleEl.textContent = isVisit ? 'Book Site Visit' : 'Contact Agent';
    }

    function setSubmitting(submitting) {
      mState.isSubmitting = submitting;
      submitBtn.disabled = submitting;
      retryBtn.disabled = submitting;
      submitBtn.textContent = submitting ? 'Sending Inquiry...' : 'Send Inquiry';
    }

    function formatTimestamp(isoString) {
      try {
        return new Date(isoString).toLocaleString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        });
      } catch (_err) {
        return isoString;
      }
    }

    function open({ triggerEl, intent, property }) {
      const changed = !mState.property || mState.property.id !== property.id;
      mState.triggerEl = triggerEl || document.activeElement;
      mState.property = {
        id: property.id || 'general-mihan',
        title: property.title || 'General MIHAN Property Inquiry',
        locality: property.locality || 'MIHAN, Nagpur',
        price: property.price || '',
      };

      if (!receiptView.hidden) {
        form.reset();
        mState.clientRequestId = null;
      } else if (changed) {
        mState.clientRequestId = null;
      }

      const pricePart = mState.property.price ? ` · ${mState.property.price}` : '';
      contextPill.textContent = `${mState.property.title} · ${mState.property.locality}${pricePart}`;

      setIntent(intent || 'callback');
      clearErrors();
      errorBanner.hidden = true;
      receiptView.hidden = true;
      formView.hidden = false;
      setSubmitting(false);

      backdrop.hidden = false;
      document.body.classList.add('modal-open');
      mState.isOpen = true;

      window.requestAnimationFrame(() => fullNameInput.focus());
    }

    function close() {
      if (!mState.isOpen) return;
      backdrop.hidden = true;
      document.body.classList.remove('modal-open');
      mState.isOpen = false;
      if (mState.triggerEl && typeof mState.triggerEl.focus === 'function') {
        mState.triggerEl.focus();
      }
    }

    function collectPayload() {
      if (!mState.clientRequestId) {
        mState.clientRequestId = generateRequestId();
      }
      return {
        clientRequestId: mState.clientRequestId,
        propertyId: mState.property.id,
        propertyTitle: mState.property.title,
        locality: mState.property.locality,
        propertyPrice: mState.property.price,
        intent: mState.intent,
        fullName: fullNameInput.value.trim(),
        mobile: mobileInput.value,
        email: emailInput.value.trim(),
        callbackWindow: windowSelect.value,
        whatsappConsent: whatsappCheckbox.checked,
        termsAccepted: termsCheckbox.checked,
        companyWebsite: honeypotInput.value,
      };
    }

    async function handleSend() {
      if (mState.isSubmitting) return;
      errorBanner.hidden = true;

      const payload = collectPayload();
      const validation = InquiryService.validateInquiryPayload(payload);
      clearErrors();

      if (!validation.valid) {
        let firstInvalid = null;
        if (validation.fieldErrors.fullName) {
          setFieldError(fullNameInput, fullNameError, validation.fieldErrors.fullName);
          firstInvalid = firstInvalid || fullNameInput;
        }
        if (validation.fieldErrors.mobile) {
          setFieldError(mobileInput, mobileError, validation.fieldErrors.mobile, mobileGroup);
          firstInvalid = firstInvalid || mobileInput;
        }
        if (validation.fieldErrors.email) {
          setFieldError(emailInput, emailError, validation.fieldErrors.email);
          firstInvalid = firstInvalid || emailInput;
        }
        if (validation.fieldErrors.termsAccepted) {
          setFieldError(termsCheckbox, termsError, validation.fieldErrors.termsAccepted);
          firstInvalid = firstInvalid || termsCheckbox;
        }
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      setSubmitting(true);
      const result = await InquiryService.submitInquiry(payload);
      setSubmitting(false);

      if (!result.ok) {
        errorText.textContent = result.error || 'Unable to submit inquiry. Please retry or email us directly.';
        fallbackMailto.href = result.mailtoUrl || InquiryService.buildMailtoUrl(validation.normalized);
        errorBanner.hidden = false;
        return;
      }

      const r = result.receipt;
      mState.clientRequestId = null;
      receiptRef.textContent = r.referenceId;
      receiptProp.textContent = r.propertyTitle;
      receiptLoc.textContent = r.locality;
      receiptIntent.textContent = r.intent === 'site_visit' ? 'Site Visit' : 'Callback';
      receiptWindow.textContent = r.callbackWindow;
      receiptExpected.textContent = r.expectedCallbackTime || 'Within 15 minutes';
      receiptWhatsapp.textContent = r.whatsappConsent ? 'Opted in' : 'Not opted in';
      receiptTimestamp.textContent = formatTimestamp(r.submittedAt);

      titleEl.textContent = 'Inquiry Confirmed';
      formView.hidden = true;
      receiptView.hidden = false;
      receiptDoneBtn.focus();
    }

    function getFocusable() {
      return Array.from(dialog.querySelectorAll(FOCUSABLE_SELECTOR)).filter((el) => {
        if (el.hidden || el.closest('[hidden]') || el.closest('.hp-field')) return false;
        const style = window.getComputedStyle(el);
        return style.display !== 'none' && style.visibility !== 'hidden';
      });
    }

    toggleCallbackBtn.addEventListener('click', () => setIntent('callback'));
    toggleVisitBtn.addEventListener('click', () => setIntent('site_visit'));
    closeBtn.addEventListener('click', close);
    receiptDoneBtn.addEventListener('click', close);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });

    fullNameInput.addEventListener('input', () => {
      if (fullNameInput.value.trim().length >= 2) setFieldError(fullNameInput, fullNameError, '');
    });
    mobileInput.addEventListener('input', () => {
      if (InquiryService.isValidIndianMobile(mobileInput.value)) {
        setFieldError(mobileInput, mobileError, '', mobileGroup);
      }
    });
    emailInput.addEventListener('input', () => {
      if (InquiryService.isValidEmail(emailInput.value)) setFieldError(emailInput, emailError, '');
    });
    termsCheckbox.addEventListener('change', () => {
      if (termsCheckbox.checked) setFieldError(termsCheckbox, termsError, '');
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      handleSend();
    });
    retryBtn.addEventListener('click', handleSend);

    document.addEventListener('keydown', (e) => {
      if (!mState.isOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
        return;
      }
      if (e.key === 'Tab') {
        const focusable = getFocusable();
        if (focusable.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !dialog.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !dialog.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    return { open, close, isOpen: () => mState.isOpen };
  })();

  // ==================== POST PROPERTY FREE WIZARD & REVIEW QUEUE (PR #7) ====================
  (function initPostPropertyWizard() {
    let currentStep = 1;
    let showingReceipt = false;
    let hasUserEdited = false;
    let formData = WizardEngine.createDefaultWizardData();
    let reviewQueue = loadQueue();

    const draftPill = document.getElementById('wizard-draft-status');
    const draftText = document.getElementById('wizard-draft-text');
    const resumeBanner = document.getElementById('resume-draft-banner');
    const resumeMeta = document.getElementById('resume-draft-meta');
    const btnStartFresh = document.getElementById('btn-start-fresh');
    const btnResumeDraft = document.getElementById('btn-resume-draft');

    const stepPanels = {
      1: document.getElementById('step-panel-1'),
      2: document.getElementById('step-panel-2'),
      3: document.getElementById('step-panel-3'),
    };
    const receiptBox = document.getElementById('wiz-submission-receipt');
    const wizardFooter = document.getElementById('wizard-footer');
    const btnBack = document.getElementById('btn-wiz-back');
    const btnSaveDraft = document.getElementById('btn-save-draft');
    const btnNext = document.getElementById('btn-wiz-next');
    const btnNextLabel = document.getElementById('btn-wiz-next-label');
    const btnNextIcon = document.getElementById('btn-wiz-next-icon');
    const btnPostAnother = document.getElementById('btn-post-another');

    const contactNameInput = document.getElementById('wiz-contact-name');
    const contactPhoneInput = document.getElementById('wiz-contact-phone');
    const whatsappToggle = document.getElementById('wiz-whatsapp-toggle');
    const sectorSelect = document.getElementById('wiz-sector-select');
    const furnishingSelect = document.getElementById('wiz-furnishing-select');
    const floorNumberInput = document.getElementById('wiz-floor-number');
    const carpetAreaInput = document.getElementById('wiz-carpet-area');
    const plotAreaInput = document.getElementById('wiz-plot-area');
    const roadWidthInput = document.getElementById('wiz-road-width');
    const cornerPlotToggle = document.getElementById('wiz-corner-plot-toggle');
    const expectedPriceInput = document.getElementById('wiz-expected-price');
    const descriptionInput = document.getElementById('wiz-description');

    const flatFurnishingWrap = document.getElementById('flat-furnishing-wrap');
    const plotRoadWrap = document.getElementById('plot-road-wrap');
    const flatSchemaSection = document.getElementById('flat-schema-section');
    const plotSchemaSection = document.getElementById('plot-schema-section');
    const flatAreaWrap = document.getElementById('flat-area-wrap');
    const plotAreaWrap = document.getElementById('plot-area-wrap');

    const previewBadge = document.getElementById('preview-badge');
    const previewSummary = document.getElementById('preview-summary');
    const previewM1Label = document.getElementById('preview-metric-1-label');
    const previewM1Value = document.getElementById('preview-metric-1-value');
    const previewM2Label = document.getElementById('preview-metric-2-label');
    const previewM2Value = document.getElementById('preview-metric-2-value');
    const previewWhatsappStatus = document.getElementById('preview-whatsapp-status');
    const previewWhatsappText = document.getElementById('preview-whatsapp-text');

    const sidebarQueueCount = document.getElementById('sidebar-queue-count');
    const sidebarQueueList = document.getElementById('sidebar-queue-list');
    const fullQueueCount = document.getElementById('full-queue-count');
    const fullQueueList = document.getElementById('full-queue-list');

    function loadQueue() {
      try {
        const raw = window.localStorage.getItem(WizardEngine.QUEUE_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (_err) {
        // Ignore storage errors
      }
      return WizardEngine.SEED_QUEUE.slice();
    }

    function saveQueue() {
      try {
        window.localStorage.setItem(WizardEngine.QUEUE_STORAGE_KEY, JSON.stringify(reviewQueue));
      } catch (_err) {
        // Ignore
      }
    }

    function saveDraft(explicitToast) {
      hasUserEdited = true;
      const payload = {
        step: currentStep,
        data: formData,
        updatedAt: new Date().toISOString(),
      };
      try {
        window.localStorage.setItem(WizardEngine.DRAFT_STORAGE_KEY, JSON.stringify(payload));
        draftPill.classList.remove('unsaved');
        draftText.textContent = 'Local Draft Saved';
        if (explicitToast) showToast('Draft saved locally in your browser.');
      } catch (_err) {
        if (explicitToast) showToast('Unable to save draft to browser storage.');
      }
    }

    function clearDraft() {
      try {
        window.localStorage.removeItem(WizardEngine.DRAFT_STORAGE_KEY);
      } catch (_err) {
        // Ignore
      }
      hasUserEdited = false;
      draftPill.classList.add('unsaved');
      draftText.textContent = 'Draft ready';
    }

    function loadDraftFromStorage() {
      try {
        const raw = window.localStorage.getItem(WizardEngine.DRAFT_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || !parsed.data) return null;
        return parsed;
      } catch (_err) {
        return null;
      }
    }

    function setFieldError(inputEl, errId, msg) {
      const errEl = document.getElementById(errId);
      if (msg) {
        if (inputEl) inputEl.setAttribute('aria-invalid', 'true');
        if (errEl) {
          errEl.textContent = msg;
          errEl.hidden = false;
        }
      } else {
        if (inputEl) inputEl.removeAttribute('aria-invalid');
        if (errEl) {
          errEl.textContent = '';
          errEl.hidden = true;
        }
      }
    }

    function clearAllWizErrors() {
      [
        [contactNameInput, 'error-wiz-contact-name'],
        [contactPhoneInput, 'error-wiz-contact-phone'],
        [sectorSelect, 'error-wiz-sector'],
        [floorNumberInput, 'error-wiz-floor-number'],
        [carpetAreaInput, 'error-wiz-carpet-area'],
        [plotAreaInput, 'error-wiz-plot-area'],
        [roadWidthInput, 'error-wiz-road-width'],
        [expectedPriceInput, 'error-wiz-expected-price'],
        [descriptionInput, 'error-wiz-description'],
      ].forEach(([input, id]) => setFieldError(input, id, ''));
    }

    function validateStep1UI() {
      const res = WizardEngine.validateWizardStep1(formData);
      setFieldError(contactNameInput, 'error-wiz-contact-name', res.errors.contactName || '');
      setFieldError(contactPhoneInput, 'error-wiz-contact-phone', res.errors.contactPhone || '');
      if (!res.valid) {
        (res.errors.contactName ? contactNameInput : contactPhoneInput).focus();
      }
      return res.valid;
    }

    function validateStep2UI() {
      const res = WizardEngine.validateWizardStep2(formData);
      setFieldError(sectorSelect, 'error-wiz-sector', res.errors.sector || '');
      setFieldError(floorNumberInput, 'error-wiz-floor-number', res.errors.floorNumber || '');
      setFieldError(carpetAreaInput, 'error-wiz-carpet-area', res.errors.carpetArea || '');
      setFieldError(roadWidthInput, 'error-wiz-road-width', res.errors.roadWidth || '');
      setFieldError(plotAreaInput, 'error-wiz-plot-area', res.errors.plotArea || '');
      setFieldError(expectedPriceInput, 'error-wiz-expected-price', res.errors.expectedPrice || '');
      setFieldError(descriptionInput, 'error-wiz-description', res.errors.description || '');

      if (!res.valid) {
        const order = [
          ['sector', sectorSelect],
          ['floorNumber', floorNumberInput],
          ['carpetArea', carpetAreaInput],
          ['roadWidth', roadWidthInput],
          ['plotArea', plotAreaInput],
          ['expectedPrice', expectedPriceInput],
          ['description', descriptionInput],
        ];
        for (const [k, el] of order) {
          if (res.errors[k]) {
            el.focus();
            break;
          }
        }
      }
      return res.valid;
    }

    function renderSchema() {
      const isFlat = formData.propertyType === 'Flat';
      flatFurnishingWrap.hidden = !isFlat;
      flatSchemaSection.hidden = !isFlat;
      flatAreaWrap.hidden = !isFlat;

      plotRoadWrap.hidden = isFlat;
      plotSchemaSection.hidden = isFlat;
      plotAreaWrap.hidden = isFlat;
    }

    function syncInputsFromState() {
      document.querySelectorAll('.role-chip').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.role === formData.role));
      });
      document.querySelectorAll('.intent-chip').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.wizardIntent === formData.intent));
      });
      document.querySelectorAll('.wiz-type-toggle').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.wizType === formData.propertyType));
      });
      document.querySelectorAll('.wiz-bhk-chip').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.wizBhk === formData.bhk));
      });

      contactNameInput.value = formData.contactName;
      contactPhoneInput.value = formData.contactPhone;
      whatsappToggle.checked = Boolean(formData.whatsappEnabled);
      sectorSelect.value = formData.sector;
      furnishingSelect.value = formData.furnishing;
      floorNumberInput.value = formData.floorNumber;
      carpetAreaInput.value = formData.carpetArea;
      plotAreaInput.value = formData.plotArea;
      roadWidthInput.value = formData.roadWidth;
      cornerPlotToggle.checked = Boolean(formData.cornerPlot);
      expectedPriceInput.value = formData.expectedPrice;
      descriptionInput.value = formData.description;

      renderSchema();
    }

    function createReviewRow(dt, dd, opts) {
      const div = document.createElement('div');
      div.className = 'review-dl-item' + (opts && opts.fullWidth ? ' full-width' : '');
      const dtEl = document.createElement('dt');
      dtEl.className = 'review-dt';
      dtEl.textContent = dt;
      const ddEl = document.createElement('dd');
      ddEl.className = 'review-dd' + (opts && opts.tabular ? ' tabular-nums' : '');
      ddEl.textContent = dd;
      div.appendChild(dtEl);
      div.appendChild(ddEl);
      return div;
    }

    function renderReviewStep() {
      const contactDl = document.getElementById('review-contact-dl');
      const propDl = document.getElementById('review-property-dl');
      contactDl.innerHTML = '';
      propDl.innerHTML = '';

      const digits = WizardEngine.normalizePhoneDigits(formData.contactPhone);
      const formattedPhone = digits.length === 10 ? `+91 ${digits.slice(0, 5)} ${digits.slice(5)}` : formData.contactPhone;

      contactDl.appendChild(createReviewRow('Role & Intent', `${formData.role} · ${formData.intent}`));
      contactDl.appendChild(createReviewRow('Contact Name', formData.contactName.trim()));
      contactDl.appendChild(createReviewRow('Mobile Number', formattedPhone, { tabular: true }));
      contactDl.appendChild(createReviewRow('WhatsApp Updates', formData.whatsappEnabled ? 'Enabled' : 'Disabled'));

      const priceNum = WizardEngine.parsePositiveNumber(formData.expectedPrice);
      const priceDisplay =
        Number.isFinite(priceNum) && priceNum > 0
          ? `₹${WizardEngine.formatNumberIndian(priceNum)} (${WizardEngine.formatPriceCompact(formData.expectedPrice)})`
          : '—';

      propDl.appendChild(createReviewRow('Property Type', formData.propertyType));
      propDl.appendChild(createReviewRow('MIHAN Sector', formData.sector));

      if (formData.propertyType === 'Flat') {
        propDl.appendChild(createReviewRow('Configuration', formData.bhk));
        propDl.appendChild(createReviewRow('Carpet Area', `${WizardEngine.formatNumberIndian(WizardEngine.parsePositiveNumber(formData.carpetArea))} sq ft`, { tabular: true }));
        propDl.appendChild(createReviewRow('Floor Number', String(formData.floorNumber) === '0' ? 'Ground Floor (0)' : `Floor ${formData.floorNumber}`, { tabular: true }));
        propDl.appendChild(createReviewRow('Furnishing', formData.furnishing));
      } else {
        propDl.appendChild(createReviewRow('Plot Area', `${WizardEngine.formatNumberIndian(WizardEngine.parsePositiveNumber(formData.plotArea))} sq ft`, { tabular: true }));
        propDl.appendChild(createReviewRow('Road Width', `${WizardEngine.formatNumberIndian(WizardEngine.parsePositiveNumber(formData.roadWidth))} ft`, { tabular: true }));
        propDl.appendChild(createReviewRow('Corner Plot', formData.cornerPlot ? 'Yes (two-side open)' : 'No'));
      }

      propDl.appendChild(createReviewRow('Expected Price', priceDisplay, { tabular: true }));
      propDl.appendChild(createReviewRow('Short Description', formData.description.trim(), { fullWidth: true }));
      document.getElementById('review-masked-phone').textContent = WizardEngine.maskIndianPhone(formData.contactPhone);
    }

    function renderStepper() {
      const checkSvg =
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
      [1, 2, 3].forEach((step) => {
        const item = document.querySelector(`[data-step-indicator="${step}"]`);
        const badge = document.querySelector(`[data-step-badge="${step}"]`);
        const btn = item.querySelector('.stepper-btn');

        item.classList.remove('completed', 'active');
        btn.classList.remove('clickable');
        btn.removeAttribute('aria-current');

        if (showingReceipt || step < currentStep) {
          item.classList.add('completed');
          badge.innerHTML = checkSvg;
          if (!showingReceipt) btn.classList.add('clickable');
        } else if (step === currentStep) {
          item.classList.add('active');
          badge.textContent = String(step);
          btn.setAttribute('aria-current', 'step');
        } else {
          badge.textContent = String(step);
        }
      });

      [1, 2].forEach((idx) => {
        const line = document.querySelector(`[data-step-line="${idx}"]`);
        line.classList.toggle('completed', showingReceipt || currentStep > idx);
      });
    }

    function renderStepVisibility() {
      [1, 2, 3].forEach((step) => {
        stepPanels[step].hidden = showingReceipt || currentStep !== step;
      });
      receiptBox.hidden = !showingReceipt;
      wizardFooter.hidden = showingReceipt;

      if (!showingReceipt) {
        btnBack.hidden = currentStep === 1;
        if (currentStep === 1) {
          btnNextLabel.textContent = 'Continue to Property Details';
          btnNextIcon.hidden = false;
        } else if (currentStep === 2) {
          btnNextLabel.textContent = 'Continue to Review';
          btnNextIcon.hidden = false;
        } else {
          btnNextLabel.textContent = 'Submit for Review';
          btnNextIcon.hidden = true;
          renderReviewStep();
        }
      }
      renderStepper();
    }

    function renderLivePreview() {
      const sectorShort = WizardEngine.shortSectorName(formData.sector);
      const typeLabel = formData.propertyType === 'Flat' ? `${formData.bhk} Flat` : 'Residential Plot';
      const priceLabel = WizardEngine.formatPriceCompact(formData.expectedPrice);

      previewSummary.textContent = `${formData.role} · ${formData.intent} · ${typeLabel} · ${sectorShort} · ${priceLabel}`;

      if (formData.propertyType === 'Flat') {
        const areaVal = WizardEngine.parsePositiveNumber(formData.carpetArea);
        previewM1Label.textContent = 'Carpet Area';
        previewM1Value.textContent = Number.isFinite(areaVal) && areaVal > 0 ? `${WizardEngine.formatNumberIndian(areaVal)} sq ft` : '—';
        previewM2Label.textContent = 'Furnishing';
        previewM2Value.textContent = formData.furnishing;
      } else {
        const plotVal = WizardEngine.parsePositiveNumber(formData.plotArea);
        const roadVal = WizardEngine.parsePositiveNumber(formData.roadWidth);
        previewM1Label.textContent = 'Plot Area';
        previewM1Value.textContent = Number.isFinite(plotVal) && plotVal > 0 ? `${WizardEngine.formatNumberIndian(plotVal)} sq ft` : '—';
        previewM2Label.textContent = 'Road Width';
        const roadStr = Number.isFinite(roadVal) && roadVal > 0 ? `${WizardEngine.formatNumberIndian(roadVal)} ft` : '—';
        previewM2Value.textContent = formData.cornerPlot ? `${roadStr} · Corner` : roadStr;
      }

      previewWhatsappStatus.classList.toggle('muted', !formData.whatsappEnabled);
      previewWhatsappText.textContent = formData.whatsappEnabled ? 'WhatsApp updates enabled' : 'WhatsApp updates disabled';
      previewBadge.textContent = showingReceipt ? 'Submitted' : 'Draft';
    }

    function buildQueueListMarkup(items) {
      return items
        .map(
          (item) => `<li class="queue-item">
            <div>
              <p class="queue-item-title">${escapeHtml(item.title)}</p>
              <p class="queue-item-meta tabular-nums">${escapeHtml(item.maskedPhone)} · ${escapeHtml(item.role || 'Owner')} (${escapeHtml(item.intent || 'Sell')})${item.priceCompact ? ` · ${escapeHtml(item.priceCompact)}` : ''}</p>
              <p class="queue-item-ref tabular-nums">Ref: ${escapeHtml(item.id)}</p>
            </div>
            <span class="badge-pending">${escapeHtml(item.status || 'Pending Review')}</span>
          </li>`
        )
        .join('');
    }

    function renderReviewQueues() {
      const countLabel = `${reviewQueue.length} local`;
      sidebarQueueCount.textContent = countLabel;
      fullQueueCount.textContent = countLabel;
      els.navQueueCount.textContent = String(reviewQueue.length);

      const markup = buildQueueListMarkup(reviewQueue);
      sidebarQueueList.innerHTML = markup;
      fullQueueList.innerHTML = markup;
    }

    function handleSubmitListing() {
      if (!validateStep1UI()) {
        currentStep = 1;
        renderStepVisibility();
        return;
      }
      if (!validateStep2UI()) {
        currentStep = 2;
        renderStepVisibility();
        return;
      }

      const submission = WizardEngine.buildReviewQueueSubmission(formData);
      reviewQueue.unshift(submission);
      saveQueue();
      renderReviewQueues();

      document.getElementById('wiz-receipt-ref-id').textContent = submission.id;
      document.getElementById('wiz-receipt-masked-phone').textContent = submission.maskedPhone;

      const summaryDl = document.getElementById('wiz-receipt-summary-dl');
      summaryDl.innerHTML = '';
      summaryDl.appendChild(createReviewRow('Listing', submission.title));
      summaryDl.appendChild(createReviewRow('Role & Intent', `${formData.role} · ${formData.intent}`));
      summaryDl.appendChild(createReviewRow('Expected Price', `₹${WizardEngine.formatNumberIndian(WizardEngine.parsePositiveNumber(formData.expectedPrice))}`, { tabular: true }));
      if (formData.propertyType === 'Flat') {
        summaryDl.appendChild(
          createReviewRow(
            'Specifications',
            `${WizardEngine.formatNumberIndian(WizardEngine.parsePositiveNumber(formData.carpetArea))} sq ft · Floor ${formData.floorNumber} · ${formData.furnishing}`
          )
        );
      } else {
        summaryDl.appendChild(
          createReviewRow(
            'Specifications',
            `${WizardEngine.formatNumberIndian(WizardEngine.parsePositiveNumber(formData.plotArea))} sq ft · ${WizardEngine.formatNumberIndian(WizardEngine.parsePositiveNumber(formData.roadWidth))} ft road${formData.cornerPlot ? ' · Corner Plot' : ''}`
          )
        );
      }

      clearDraft();
      resumeBanner.hidden = true;
      showingReceipt = true;
      renderStepVisibility();
      renderLivePreview();
      showToast(`Listing ${submission.id} added to Moderated Review Queue.`);
    }

    function resetToFresh() {
      clearDraft();
      clearAllWizErrors();
      formData = WizardEngine.createDefaultWizardData();
      currentStep = 1;
      showingReceipt = false;
      resumeBanner.hidden = true;
      syncInputsFromState();
      renderStepVisibility();
      renderLivePreview();
    }

    function onFieldChange() {
      renderLivePreview();
      saveDraft(false);
    }

    document.querySelectorAll('.role-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        formData.role = btn.dataset.role;
        document.querySelectorAll('.role-chip').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        onFieldChange();
      });
    });

    document.querySelectorAll('.intent-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        formData.intent = btn.dataset.wizardIntent;
        document.querySelectorAll('.intent-chip').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        onFieldChange();
      });
    });

    document.querySelectorAll('.wiz-type-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        formData.propertyType = btn.dataset.wizType;
        document.querySelectorAll('.wiz-type-toggle').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        renderSchema();
        onFieldChange();
      });
    });

    document.querySelectorAll('.wiz-bhk-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        formData.bhk = btn.dataset.wizBhk;
        document.querySelectorAll('.wiz-bhk-chip').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        onFieldChange();
      });
    });

    contactNameInput.addEventListener('input', (e) => {
      formData.contactName = e.target.value;
      if (formData.contactName.trim().length >= 2) setFieldError(contactNameInput, 'error-wiz-contact-name', '');
      onFieldChange();
    });
    contactPhoneInput.addEventListener('input', (e) => {
      formData.contactPhone = e.target.value;
      if (WizardEngine.isValidIndianMobile(formData.contactPhone)) setFieldError(contactPhoneInput, 'error-wiz-contact-phone', '');
      onFieldChange();
    });
    whatsappToggle.addEventListener('change', (e) => {
      formData.whatsappEnabled = e.target.checked;
      onFieldChange();
    });
    sectorSelect.addEventListener('change', (e) => {
      formData.sector = e.target.value;
      setFieldError(sectorSelect, 'error-wiz-sector', '');
      onFieldChange();
    });
    furnishingSelect.addEventListener('change', (e) => {
      formData.furnishing = e.target.value;
      onFieldChange();
    });
    floorNumberInput.addEventListener('input', (e) => {
      formData.floorNumber = e.target.value;
      onFieldChange();
    });
    carpetAreaInput.addEventListener('input', (e) => {
      formData.carpetArea = e.target.value;
      if (WizardEngine.parsePositiveNumber(formData.carpetArea) > 0) setFieldError(carpetAreaInput, 'error-wiz-carpet-area', '');
      onFieldChange();
    });
    plotAreaInput.addEventListener('input', (e) => {
      formData.plotArea = e.target.value;
      if (WizardEngine.parsePositiveNumber(formData.plotArea) > 0) setFieldError(plotAreaInput, 'error-wiz-plot-area', '');
      onFieldChange();
    });
    roadWidthInput.addEventListener('input', (e) => {
      formData.roadWidth = e.target.value;
      if (WizardEngine.parsePositiveNumber(formData.roadWidth) > 0) setFieldError(roadWidthInput, 'error-wiz-road-width', '');
      onFieldChange();
    });
    cornerPlotToggle.addEventListener('change', (e) => {
      formData.cornerPlot = e.target.checked;
      onFieldChange();
    });
    expectedPriceInput.addEventListener('input', (e) => {
      formData.expectedPrice = e.target.value;
      if (WizardEngine.parsePositiveNumber(formData.expectedPrice) > 0) setFieldError(expectedPriceInput, 'error-wiz-expected-price', '');
      onFieldChange();
    });
    descriptionInput.addEventListener('input', (e) => {
      formData.description = e.target.value;
      if (formData.description.trim().length >= 10) setFieldError(descriptionInput, 'error-wiz-description', '');
      onFieldChange();
    });

    btnNext.addEventListener('click', () => {
      if (currentStep === 1) {
        if (!validateStep1UI()) return;
        currentStep = 2;
        saveDraft(false);
        renderStepVisibility();
      } else if (currentStep === 2) {
        if (!validateStep2UI()) return;
        currentStep = 3;
        saveDraft(false);
        renderStepVisibility();
      } else {
        handleSubmitListing();
      }
    });

    btnBack.addEventListener('click', () => {
      if (currentStep > 1) {
        currentStep -= 1;
        if (hasUserEdited) saveDraft(false);
        renderStepVisibility();
      }
    });

    btnSaveDraft.addEventListener('click', () => saveDraft(true));

    document.querySelectorAll('[data-jump-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (showingReceipt) return;
        const target = Number(btn.dataset.jumpStep);
        if (target < currentStep) {
          currentStep = target;
          if (hasUserEdited) saveDraft(false);
          renderStepVisibility();
        }
      });
    });

    document.querySelectorAll('[data-edit-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentStep = Number(btn.dataset.editStep);
        if (hasUserEdited) saveDraft(false);
        renderStepVisibility();
      });
    });

    btnPostAnother.addEventListener('click', () => {
      resetToFresh();
      contactNameInput.focus();
    });

    btnStartFresh.addEventListener('click', () => {
      resetToFresh();
      showToast('Draft cleared. Starting a fresh listing.');
    });

    btnResumeDraft.addEventListener('click', () => {
      resumeBanner.hidden = true;
      showToast(`Resumed draft at Step ${currentStep}.`);
    });

    document.getElementById('property-wizard-form').addEventListener('submit', (e) => {
      e.preventDefault();
      btnNext.click();
    });

    // Restore saved draft if present
    const savedDraft = loadDraftFromStorage();
    if (savedDraft) {
      formData = Object.assign(WizardEngine.createDefaultWizardData(), savedDraft.data);
      currentStep = [1, 2, 3].includes(savedDraft.step) ? savedDraft.step : 1;
      hasUserEdited = true;
      draftPill.classList.remove('unsaved');
      draftText.textContent = 'Local Draft Saved';
      resumeMeta.textContent = `Restored Step ${currentStep} (${formData.propertyType} · ${WizardEngine.shortSectorName(formData.sector)}).`;
      resumeBanner.hidden = false;
    }

    syncInputsFromState();
    renderStepVisibility();
    renderLivePreview();
    renderReviewQueues();
  })();

  // ==================== GLOBAL EVENT BINDING ====================
  function bindEvents() {
    els.viewNavBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        switchView(btn.dataset.viewNav);
      });
    });

    els.brandResetLink.addEventListener('click', (e) => {
      e.preventDefault();
      switchView('listings');
      updateState(Engine.createDefaultState());
    });

    els.intentBtns.forEach((btn) => {
      btn.addEventListener('click', () => updateState({ intent: btn.dataset.intent }));
    });

    els.searchInput.addEventListener('input', (e) => updateState({ q: e.target.value }));
    els.searchClearBtn.addEventListener('click', () => {
      updateState({ q: '' });
      els.searchInput.focus();
    });

    els.typeTabs.forEach((tab) => {
      tab.addEventListener('click', () => updateState({ type: tab.dataset.type }));
    });

    [
      [els.btnLocality, 'popover-locality'],
      [els.btnBudget, 'popover-budget'],
      [els.btnBhk, 'popover-bhk'],
      [els.btnPossession, 'popover-possession'],
      [els.btnMore, 'popover-more'],
    ].forEach(([btn, popId]) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        togglePopover(popId, btn);
      });
    });

    els.localityOptions.addEventListener('change', (e) => {
      const input = e.target.closest('[data-locality-check]');
      if (!input) return;
      const val = input.value;
      const next = input.checked ? state.localities.concat(val) : state.localities.filter((l) => l !== val);
      updateState({ localities: next });
    });

    els.budgetOptions.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-budget-band]');
      if (!btn) return;
      const bandId = btn.dataset.budgetBand;
      updateState({ budget: state.budget === bandId ? '' : bandId });
    });

    els.bhkOptions.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-bhk-opt]');
      if (!btn) return;
      const val = btn.dataset.bhkOpt;
      const next = state.bhk.includes(val) ? state.bhk.filter((b) => b !== val) : state.bhk.concat(val);
      updateState({ bhk: next });
    });

    els.possessionOptions.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-possession-opt]');
      if (!btn) return;
      const val = btn.dataset.possessionOpt;
      updateState({ possession: state.possession === val ? '' : val });
    });

    els.furnishingOptions.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-furnishing-opt]');
      if (!btn) return;
      const val = btn.dataset.furnishingOpt;
      updateState({ furnishing: state.furnishing === val ? '' : val });
    });

    els.filterParking.addEventListener('change', () => updateState({ parking: els.filterParking.checked }));
    els.filterRera.addEventListener('change', () => updateState({ reraOnly: els.filterRera.checked }));
    els.sortSelect.addEventListener('change', () => updateState({ sort: els.sortSelect.value }));
    els.clearAllBtn.addEventListener('click', resetAllFilters);
    els.emptyClearAllBtn.addEventListener('click', resetAllFilters);

    els.shortlistBtn.addEventListener('click', () => openShortlistDrawer(els.shortlistBtn));
    els.closeShortlistBtn.addEventListener('click', () => closeAllSideOverlays(true));
    els.closeDetailDrawerBtn.addEventListener('click', () => closeAllSideOverlays(true));
    els.closeInfoModalBtn.addEventListener('click', () => closeAllSideOverlays(true));
    els.infoModalOkBtn.addEventListener('click', () => closeAllSideOverlays(true));
    els.backdrop.addEventListener('click', () => closeAllSideOverlays(true));

    els.footerGuideBtn.addEventListener('click', () => openInfoModal('guide', els.footerGuideBtn));
    els.footerReraBtn.addEventListener('click', () => openInfoModal('rera', els.footerReraBtn));

    els.clearShortlistBtn.addEventListener('click', () => {
      shortlistedIds.clear();
      saveShortlist();
      renderCatalogAll();
      showToast('Shortlist cleared');
    });

    els.copyShareLinkBtn.addEventListener('click', () => {
      const url = window.location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(
          () => showToast('Current search URL copied'),
          () => showToast('Copy URL from your browser address bar')
        );
      } else {
        showToast('Copy URL from your browser address bar');
      }
    });

    // Global delegated clicks
    document.addEventListener('click', (e) => {
      const inquiryTrigger = e.target.closest('[data-inquiry-trigger]');
      if (inquiryTrigger) {
        closeAllSideOverlays(false);
        inquiryModal.open({
          triggerEl: inquiryTrigger,
          intent: inquiryTrigger.getAttribute('data-intent') || 'callback',
          property: {
            id: inquiryTrigger.getAttribute('data-property-id') || 'general-mihan',
            title: inquiryTrigger.getAttribute('data-property-title') || 'General MIHAN Property Inquiry',
            locality: inquiryTrigger.getAttribute('data-property-locality') || 'MIHAN, Nagpur',
            price: inquiryTrigger.getAttribute('data-property-price') || '',
          },
        });
        return;
      }

      const detailsBtn = e.target.closest('[data-open-details]');
      if (detailsBtn) {
        openPropertyDetailDrawer(detailsBtn.dataset.openDetails, detailsBtn);
        return;
      }

      const shortlistToggle = e.target.closest('[data-toggle-shortlist]');
      if (shortlistToggle) {
        toggleShortlist(shortlistToggle.dataset.toggleShortlist);
        return;
      }

      const drawerShortlist = e.target.closest('[data-drawer-shortlist]');
      if (drawerShortlist) {
        const id = drawerShortlist.dataset.drawerShortlist;
        toggleShortlist(id);
        openPropertyDetailDrawer(id, lastOverlayTrigger);
        return;
      }

      const removeChipBtn = e.target.closest('[data-remove-key]');
      if (removeChipBtn) {
        removeChip(removeChipBtn.dataset.removeKey, removeChipBtn.dataset.removeValue);
        return;
      }

      const sugBtn = e.target.closest('[data-suggestion-idx]');
      if (sugBtn && Array.isArray(els.emptySuggestions._suggestions)) {
        const sug = els.emptySuggestions._suggestions[Number(sugBtn.dataset.suggestionIdx)];
        if (sug && sug.patch) updateState(sug.patch);
        return;
      }

      const clearFacetBtn = e.target.closest('[data-clear-facet]');
      if (clearFacetBtn) {
        const facet = clearFacetBtn.dataset.clearFacet;
        if (facet === 'localities') updateState({ localities: [] });
        else if (facet === 'budget') updateState({ budget: '' });
        else if (facet === 'bhk') updateState({ bhk: [] });
        else if (facet === 'possession') updateState({ possession: '' });
        else if (facet === 'more') updateState({ furnishing: '', parking: false, reraOnly: false });
        return;
      }

      if (e.target.closest('[data-close-popover]')) {
        closeAllPopovers();
        return;
      }

      const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
      const clickedInsideDropdown =
        path.some((node) => node && node.classList && node.classList.contains('dropdown-wrap')) ||
        Boolean(e.target.closest('.dropdown-wrap'));
      if (openPopoverId && !clickedInsideDropdown) {
        closeAllPopovers();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (inquiryModal.isOpen()) return;
        if (openPopoverId) {
          closeAllPopovers();
        } else if (!els.backdrop.hidden) {
          closeAllSideOverlays(true);
        }
      }
    });

    window.addEventListener('popstate', () => {
      state = Engine.parseQueryToState(window.location.search);
      renderCatalogAll();
    });
  }

  async function init() {
    if (els.benchmarkSummary) {
      els.benchmarkSummary.textContent = Engine.CORRIDOR_BENCHMARKS.summary;
    }
    bindEvents();

    try {
      const response = await fetch('./data/properties.json', { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      catalog = Array.isArray(data) ? data : [];
      renderCatalogAll();
    } catch (_err) {
      els.resultsHeading.textContent = 'Unable to load MIHAN property catalog.';
      showToast('Could not load data/properties.json');
    }
  }

  init();
})();

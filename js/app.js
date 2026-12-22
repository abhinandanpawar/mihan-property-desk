(function () {
  'use strict';

  const Engine = window.MihanCatalogEngine;
  const SHORTLIST_STORAGE_KEY = 'mihan_property_desk_shortlist_v1';

  let catalog = [];
  let state = Engine.parseQueryToState(window.location.search);
  let shortlistedIds = loadShortlist();
  let openPopoverId = null;
  let lastFocusedElement = null;
  let toastTimer = null;

  // DOM Elements
  const els = {
    intentBtns: document.querySelectorAll('.intent-btn'),
    navIntentBtns: document.querySelectorAll('[data-nav-intent]'),
    navProjectsBtn: document.getElementById('nav-projects-btn'),
    navGuideBtn: document.getElementById('nav-guide-btn'),
    footerAboutBtn: document.getElementById('footer-about-btn'),
    footerReraBtn: document.getElementById('footer-rera-btn'),
    brandResetLink: document.getElementById('brand-reset-link'),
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
    resultsHeading: document.getElementById('results-heading'),
    activeChips: document.getElementById('active-chips'),
    clearAllBtn: document.getElementById('clear-all-btn'),
    sortSelect: document.getElementById('sort-select'),
    propertyGrid: document.getElementById('property-grid'),
    emptyState: document.getElementById('empty-state'),
    emptyActiveFilters: document.getElementById('empty-active-filters'),
    emptySuggestions: document.getElementById('empty-suggestions'),
    emptyClearAllBtn: document.getElementById('empty-clear-all-btn'),
    shortlistBtn: document.getElementById('shortlist-btn'),
    shortlistCount: document.getElementById('shortlist-count'),
    drawerShortlistCount: document.getElementById('drawer-shortlist-count'),
    shortlistDrawer: document.getElementById('shortlist-drawer'),
    shortlistItems: document.getElementById('shortlist-items'),
    closeDrawerBtn: document.getElementById('close-drawer-btn'),
    clearShortlistBtn: document.getElementById('clear-shortlist-btn'),
    copyShareLinkBtn: document.getElementById('copy-share-link-btn'),
    backdrop: document.getElementById('backdrop'),
    detailModal: document.getElementById('detail-modal'),
    detailModalTitle: document.getElementById('detail-modal-title'),
    detailModalBody: document.getElementById('detail-modal-body'),
    detailModalFooter: document.getElementById('detail-modal-footer'),
    closeModalBtn: document.getElementById('close-modal-btn'),
    toast: document.getElementById('toast'),
  };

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
      // Ignore storage quota / private mode failures
    }
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 2600);
  }

  function syncUrlFromState() {
    const query = Engine.serializeStateToQuery(state);
    const nextUrl = `${window.location.pathname}${query}${window.location.hash || ''}`;
    if (window.location.search !== query) {
      window.history.replaceState(null, '', nextUrl);
    }
  }

  function updateState(patch, options) {
    const next = Object.assign({}, state, patch);
    // Reset incompatible budget band when switching intent
    if (patch.intent && patch.intent !== state.intent && !('budget' in patch)) {
      next.budget = '';
    }
    state = Engine.normalizeState(next);
    if (!options || !options.skipUrlSync) {
      syncUrlFromState();
    }
    renderAll();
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

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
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

  // Popover Management
  function closeAllPopovers() {
    const popovers = document.querySelectorAll('.popover');
    popovers.forEach((p) => {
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

  // Render Facet Controls
  function renderFacetOptions() {
    // Locality checkboxes
    els.localityOptions.innerHTML = Engine.LOCALITIES.map((loc) => {
      const checked = state.localities.includes(loc) ? 'checked' : '';
      return `<label class="check-option">
        <input type="checkbox" value="${escapeHtml(loc)}" data-locality-check ${checked} />
        <span>${escapeHtml(loc)}</span>
      </label>`;
    }).join('');

    // Budget pills
    const bands = Engine.BUDGET_BANDS[state.intent] || Engine.BUDGET_BANDS.buy;
    els.budgetPopoverTitle.textContent = state.intent === 'rent' ? 'Monthly Rent Band' : 'Buy Budget Band';
    els.budgetOptions.innerHTML = bands
      .map((band) => {
        const selected = state.budget === band.id ? 'is-selected' : '';
        return `<button type="button" class="pill-option ${selected}" data-budget-band="${escapeHtml(band.id)}" aria-pressed="${state.budget === band.id}">${escapeHtml(band.label)}</button>`;
      })
      .join('');

    // BHK pills
    els.bhkOptions.innerHTML = Engine.BHK_OPTIONS.map((bhk) => {
      const active = state.bhk.includes(bhk);
      return `<button type="button" class="pill-option ${active ? 'is-selected' : ''}" data-bhk-opt="${escapeHtml(bhk)}" aria-pressed="${active}">${escapeHtml(bhk)}</button>`;
    }).join('');

    // Possession pills
    els.possessionOptions.innerHTML = Engine.POSSESSION_OPTIONS.map((pos) => {
      const active = state.possession === pos;
      return `<button type="button" class="pill-option ${active ? 'is-selected' : ''}" data-possession-opt="${escapeHtml(pos)}" aria-pressed="${active}">${escapeHtml(pos)}</button>`;
    }).join('');

    // Furnishing pills
    els.furnishingOptions.innerHTML = Engine.FURNISHING_OPTIONS.map((furn) => {
      const active = state.furnishing === furn;
      return `<button type="button" class="pill-option ${active ? 'is-selected' : ''}" data-furnishing-opt="${escapeHtml(furn)}" aria-pressed="${active}">${escapeHtml(furn)}</button>`;
    }).join('');

    els.filterParking.checked = state.parking;
    els.filterRera.checked = state.reraOnly;
  }

  function renderFilterChrome() {
    // Intent toggle & header nav
    els.intentBtns.forEach((btn) => {
      const active = btn.dataset.intent === state.intent;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    els.navIntentBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.navIntent === state.intent);
    });

    // Search input
    if (els.searchInput.value !== state.q) {
      els.searchInput.value = state.q;
    }
    els.searchClearBtn.hidden = !state.q;

    // Property type tabs & counts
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

    // Facet button labels & active borders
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
      const label = state.type.charAt(0).toUpperCase() + state.type.slice(1);
      chips.push({ key: 'type', value: state.type, label });
    }
    if (state.q) {
      chips.push({ key: 'q', value: state.q, label: `"${state.q}"` });
    }
    state.localities.forEach((loc) => {
      chips.push({ key: 'locality', value: loc, label: loc });
    });
    const band = Engine.getBudgetBand(state.intent, state.budget);
    if (band) {
      chips.push({ key: 'budget', value: band.id, label: band.label });
    }
    state.bhk.forEach((b) => {
      chips.push({ key: 'bhk', value: b, label: b });
    });
    if (state.possession) {
      chips.push({ key: 'possession', value: state.possession, label: state.possession });
    }
    if (state.furnishing) {
      chips.push({ key: 'furnishing', value: state.furnishing, label: state.furnishing });
    }
    if (state.parking) {
      chips.push({ key: 'parking', value: '1', label: 'Parking Available' });
    }
    if (state.reraOnly) {
      chips.push({ key: 'reraOnly', value: '1', label: 'RERA Verified' });
    }
    return chips;
  }

  function removeChip(key, value) {
    switch (key) {
      case 'type':
        updateState({ type: 'all' });
        break;
      case 'q':
        updateState({ q: '' });
        break;
      case 'locality':
        updateState({ localities: state.localities.filter((l) => l !== value) });
        break;
      case 'budget':
        updateState({ budget: '' });
        break;
      case 'bhk':
        updateState({ bhk: state.bhk.filter((b) => b !== value) });
        break;
      case 'possession':
        updateState({ possession: '' });
        break;
      case 'furnishing':
        updateState({ furnishing: '' });
        break;
      case 'parking':
        updateState({ parking: false });
        break;
      case 'reraOnly':
        updateState({ reraOnly: false });
        break;
      default:
        break;
    }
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

  function buildCardMeta(item) {
    const parts = [item.possession];
    if (item.type === 'plots') {
      if (item.facing) parts.push(item.facing);
      if (item.roadWidthFt) parts.push(`${item.roadWidthFt} ft Road`);
    } else {
      if (item.furnishing) parts.push(item.furnishing);
      if (item.parkingLabel) parts.push(item.parkingLabel);
    }
    return parts.join(' · ');
  }

  function heartSvg(filled) {
    if (filled) {
      return `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
    }
    return `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;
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
        const badgeClass = item.reraStatus === 'RERA Verified' ? 'rera-badge' : 'rera-badge rera-badge--nmrda';
        return `<article class="property-card" data-listing-id="${escapeHtml(item.id)}">
          <div class="card-media">
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)} in ${escapeHtml(item.subLocality)}" loading="lazy" />
            <span class="${badgeClass}">${escapeHtml(item.reraStatus)}</span>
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
                <span class="card-price tabular-nums">${escapeHtml(Engine.formatPrice(item))}</span>
                <span class="card-area tabular-nums">${escapeHtml(Engine.formatAreaLabel(item))}</span>
              </div>
              <h2 class="card-title">${escapeHtml(item.title)}</h2>
              <p class="card-locality">${escapeHtml(item.subLocality)}</p>
              <div class="card-meta">${escapeHtml(buildCardMeta(item))}</div>
            </div>
            <div class="card-actions">
              <button type="button" class="details-link" data-open-details="${escapeHtml(item.id)}">View Details</button>
              <button type="button" class="inquire-btn" data-open-inquire="${escapeHtml(item.id)}">Inquire</button>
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

    // Store suggestions on element for click handler
    els.emptySuggestions._suggestions = suggestions;
  }

  function renderShortlistBadgeAndDrawer() {
    // Prune any IDs not in catalog once catalog is loaded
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
      els.shortlistItems.innerHTML = `<p style="color: var(--on-surface-variant); margin: 1rem 0;">No properties shortlisted yet. Click the heart icon on any MIHAN listing to save it here across page reloads.</p>`;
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
    renderAll();
  }

  // Drawer & Modal Controls
  function openDrawer() {
    closeAllPopovers();
    closeModal(true);
    lastFocusedElement = document.activeElement;
    els.backdrop.hidden = false;
    els.shortlistDrawer.hidden = false;
    renderShortlistBadgeAndDrawer();
    els.closeDrawerBtn.focus();
  }

  function closeDrawer(keepBackdrop) {
    els.shortlistDrawer.hidden = true;
    if (!keepBackdrop && els.detailModal.hidden) {
      els.backdrop.hidden = true;
      if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
        lastFocusedElement.focus();
      }
    }
  }

  function openPropertyModal(id, mode) {
    const item = catalog.find((c) => c.id === id);
    if (!item) return;

    closeAllPopovers();
    closeDrawer(true);
    lastFocusedElement = document.activeElement;

    const isSaved = shortlistedIds.has(item.id);
    els.detailModalTitle.textContent = mode === 'inquire' ? `Property Inquiry — ${item.project}` : item.title;

    const specs = [
      { label: 'Price', value: Engine.formatPrice(item) },
      { label: 'Area & Type', value: Engine.formatAreaLabel(item) },
      { label: 'Locality', value: item.subLocality },
      { label: 'Possession', value: item.possession },
      { label: 'MahaRERA / Sanction', value: `${item.reraStatus} (${item.reraId})` },
      { label: 'Furnishing & Parking', value: `${item.furnishing} · ${item.parking ? item.parkingLabel : 'No Dedicated Parking'}` },
    ];

    const inquiryBanner =
      mode === 'inquire'
        ? `<div style="padding: 0.875rem 1rem; border-radius: var(--radius-md); background: var(--surface-container-low); border: 1px solid var(--outline-variant); font-size: 13.5px;">
            <strong>Static Desk Preview:</strong> Reference ID <code class="tabular-nums">${escapeHtml(item.id)}</code> · MahaRERA <code class="tabular-nums">${escapeHtml(item.reraId)}</code>. Share this listing's filtered URL or shortlist it for site-visit comparison in MIHAN, Nagpur.
          </div>`
        : '';

    els.detailModalBody.innerHTML = `
      ${inquiryBanner}
      <img class="modal-hero" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" />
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
      <div>
        <p class="popover-title" style="margin-bottom: 0.5rem;">Key Highlights</p>
        <ul class="highlight-list">
          ${(item.highlights || []).map((h) => `<li class="highlight-pill">${escapeHtml(h)}</li>`).join('')}
        </ul>
      </div>
    `;

    els.detailModalFooter.innerHTML = `
      <button type="button" class="secondary-btn" data-modal-shortlist="${escapeHtml(item.id)}">
        ${isSaved ? 'Remove from Shortlist' : 'Save to Shortlist'}
      </button>
      <button type="button" class="inquire-btn" data-close-modal>Close</button>
    `;

    els.backdrop.hidden = false;
    els.detailModal.hidden = false;
    els.closeModalBtn.focus();
  }

  function openInfoModal(topic) {
    closeAllPopovers();
    closeDrawer(true);
    lastFocusedElement = document.activeElement;

    if (topic === 'rera') {
      els.detailModalTitle.textContent = 'MahaRERA & NMRDA Compliance';
      els.detailModalBody.innerHTML = `
        <p style="margin: 0; color: var(--on-surface-variant);">Every listing in the MIHAN Property Desk static catalog includes its registration status (<strong>RERA Verified</strong> or <strong>NMRDA Sanctioned</strong>) along with its reference MahaRERA project ID format.</p>
        <p style="margin: 0; color: var(--on-surface-variant);">Use <strong>More Filters → RERA Verified Only</strong> to restrict results strictly to MahaRERA-registered developments across MIHAN SEZ, Khapri, Jamtha, Chinchbhavan, and Wardha Road.</p>
      `;
    } else {
      els.detailModalTitle.textContent = 'MIHAN, Nagpur Buyer & Renter Guide';
      els.detailModalBody.innerHTML = `
        <p style="margin: 0; color: var(--on-surface-variant);"><strong>MIHAN (Multi-modal International Cargo Hub and Airport at Nagpur)</strong> spans residential townships, plotted layouts, and Grade-A IT/SEZ commercial parks along Wardha Road and Nagpur Metro's Aqua/Orange corridor.</p>
        <ul class="highlight-list">
          <li class="highlight-pill">MIHAN SEZ: IT campuses (TCS, Infosys), AIIMS &amp; IIM Nagpur</li>
          <li class="highlight-pill">Khapri: Direct Nagpur Metro &amp; Railway connectivity</li>
          <li class="highlight-pill">Jamtha: VCA Stadium &amp; Outer Ring Road townships</li>
          <li class="highlight-pill">Chinchbhavan &amp; Wardha Road: Fast Airport access</li>
        </ul>
      `;
    }

    els.detailModalFooter.innerHTML = `
      <span></span>
      <button type="button" class="inquire-btn" data-close-modal>Got it</button>
    `;

    els.backdrop.hidden = false;
    els.detailModal.hidden = false;
    els.closeModalBtn.focus();
  }

  function closeModal(keepBackdrop) {
    els.detailModal.hidden = true;
    if (!keepBackdrop && els.shortlistDrawer.hidden) {
      els.backdrop.hidden = true;
      if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
        lastFocusedElement.focus();
      }
    }
  }

  function renderAll() {
    renderFacetOptions();
    renderFilterChrome();
    const filtered = Engine.filterProperties(catalog, state);
    const sorted = Engine.sortProperties(filtered, state.sort);
    renderSummaryAndChips(sorted.length);
    renderListings(sorted);
    renderShortlistBadgeAndDrawer();
  }

  // Event Binding
  function bindEvents() {
    // Intent toggle
    els.intentBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        updateState({ intent: btn.dataset.intent });
      });
    });

    els.navIntentBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        updateState({ intent: btn.dataset.navIntent });
      });
    });

    els.navProjectsBtn.addEventListener('click', () => {
      resetAllFilters();
      showToast('Showing all MIHAN projects');
    });

    els.brandResetLink.addEventListener('click', (e) => {
      e.preventDefault();
      updateState(Engine.createDefaultState());
    });

    els.navGuideBtn.addEventListener('click', () => openInfoModal('guide'));
    els.footerAboutBtn.addEventListener('click', () => openInfoModal('guide'));
    els.footerReraBtn.addEventListener('click', () => openInfoModal('rera'));

    // Search input
    els.searchInput.addEventListener('input', (e) => {
      updateState({ q: e.target.value });
    });

    els.searchClearBtn.addEventListener('click', () => {
      updateState({ q: '' });
      els.searchInput.focus();
    });

    // Property type tabs
    els.typeTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        updateState({ type: tab.dataset.type });
      });
    });

    // Facet popover triggers
    const popoverPairs = [
      [els.btnLocality, 'popover-locality'],
      [els.btnBudget, 'popover-budget'],
      [els.btnBhk, 'popover-bhk'],
      [els.btnPossession, 'popover-possession'],
      [els.btnMore, 'popover-more'],
    ];

    popoverPairs.forEach(([btn, popoverId]) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        togglePopover(popoverId, btn);
      });
    });

    // Delegated facet option clicks
    els.localityOptions.addEventListener('change', (e) => {
      const input = e.target.closest('[data-locality-check]');
      if (!input) return;
      const val = input.value;
      const next = input.checked
        ? state.localities.concat(val)
        : state.localities.filter((l) => l !== val);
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

    els.filterParking.addEventListener('change', () => {
      updateState({ parking: els.filterParking.checked });
    });

    els.filterRera.addEventListener('change', () => {
      updateState({ reraOnly: els.filterRera.checked });
    });

    // Popover footer clear & done buttons
    document.addEventListener('click', (e) => {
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

      // Close popovers on outside click (use composedPath so innerHTML re-renders don't count as outside)
      const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
      const clickedInsideDropdown =
        path.some((node) => node && node.classList && node.classList.contains('dropdown-wrap')) ||
        Boolean(e.target && e.target.closest && e.target.closest('.dropdown-wrap'));
      if (openPopoverId && !clickedInsideDropdown) {
        closeAllPopovers();
      }
    });

    // Active chips removal (both summary strip & empty state)
    const handleChipClick = (e) => {
      const btn = e.target.closest('[data-remove-key]');
      if (!btn) return;
      removeChip(btn.dataset.removeKey, btn.dataset.removeValue);
    };
    els.activeChips.addEventListener('click', handleChipClick);
    els.emptyActiveFilters.addEventListener('click', handleChipClick);

    // Clear all buttons
    els.clearAllBtn.addEventListener('click', resetAllFilters);
    els.emptyClearAllBtn.addEventListener('click', resetAllFilters);

    // Empty state suggestion clicks
    els.emptySuggestions.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-suggestion-idx]');
      if (!btn) return;
      const idx = Number(btn.dataset.suggestionIdx);
      const list = els.emptySuggestions._suggestions || [];
      if (list[idx] && list[idx].patch) {
        updateState(list[idx].patch);
      }
    });

    // Sort select
    els.sortSelect.addEventListener('change', (e) => {
      updateState({ sort: e.target.value });
    });

    // Listing grid & drawer delegated actions
    const handleCardActions = (e) => {
      const heartBtn = e.target.closest('[data-toggle-shortlist]');
      if (heartBtn) {
        toggleShortlist(heartBtn.dataset.toggleShortlist);
        return;
      }
      const detailsBtn = e.target.closest('[data-open-details]');
      if (detailsBtn) {
        openPropertyModal(detailsBtn.dataset.openDetails, 'details');
        return;
      }
      const inquireBtn = e.target.closest('[data-open-inquire]');
      if (inquireBtn) {
        openPropertyModal(inquireBtn.dataset.openInquire, 'inquire');
      }
    };
    els.propertyGrid.addEventListener('click', handleCardActions);
    els.shortlistItems.addEventListener('click', handleCardActions);

    // Modal footer buttons
    els.detailModalFooter.addEventListener('click', (e) => {
      const saveBtn = e.target.closest('[data-modal-shortlist]');
      if (saveBtn) {
        const id = saveBtn.dataset.modalShortlist;
        toggleShortlist(id);
        openPropertyModal(id, 'details');
        return;
      }
      if (e.target.closest('[data-close-modal]')) {
        closeModal(false);
      }
    });

    // Shortlist drawer buttons
    els.shortlistBtn.addEventListener('click', openDrawer);
    els.closeDrawerBtn.addEventListener('click', () => closeDrawer(false));
    els.closeModalBtn.addEventListener('click', () => closeModal(false));
    els.backdrop.addEventListener('click', () => {
      closeDrawer(false);
      closeModal(false);
    });

    els.clearShortlistBtn.addEventListener('click', () => {
      shortlistedIds.clear();
      saveShortlist();
      renderAll();
      showToast('Shortlist cleared');
    });

    els.copyShareLinkBtn.addEventListener('click', () => {
      const url = window.location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(
          () => showToast('Search URL copied to clipboard'),
          () => showToast('Shareable URL ready in address bar')
        );
      } else {
        showToast('Shareable URL ready in address bar');
      }
    });

    // Global keyboard handling (Escape)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!els.detailModal.hidden) {
          closeModal(false);
        } else if (!els.shortlistDrawer.hidden) {
          closeDrawer(false);
        } else if (openPopoverId) {
          closeAllPopovers();
        }
      }
    });

    // Browser back/forward URL sync
    window.addEventListener('popstate', () => {
      state = Engine.parseQueryToState(window.location.search);
      renderAll();
    });
  }

  async function init() {
    bindEvents();
    try {
      const response = await fetch('./data/properties.json', { cache: 'no-cache' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      if (!Array.isArray(data)) {
        throw new Error('Invalid catalog payload');
      }
      catalog = data;
      renderAll();
    } catch (err) {
      els.resultsHeading.textContent = 'Unable to load MIHAN property catalog';
      els.propertyGrid.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;">
        <h2 class="empty-title">Catalog could not be loaded</h2>
        <p class="empty-desc">Serve this static folder over HTTP (for example, <code>python3 -m http.server</code>) so the browser can fetch <code>data/properties.json</code>.</p>
      </div>`;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

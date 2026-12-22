(() => {
  'use strict';

  const DATA_URL = './data/listings.json';

  const BUDGET_OPTIONS = {
    All: [
      { value: 'All', label: 'Any Budget' },
      { value: 'buy-under-50l', label: 'Buy: Under ₹50 Lakhs' },
      { value: 'buy-50l-1cr', label: 'Buy: ₹50 Lakhs – ₹1 Cr' },
      { value: 'buy-above-1cr', label: 'Buy: Above ₹1 Cr' },
      { value: 'rent-under-50k', label: 'Rent: Under ₹50,000/mo' },
      { value: 'rent-50k-1l', label: 'Rent: ₹50,000 – ₹1 Lakh/mo' },
      { value: 'rent-above-1l', label: 'Rent: Above ₹1 Lakh/mo' }
    ],
    Buy: [
      { value: 'All', label: 'Any Budget' },
      { value: 'buy-under-50l', label: 'Under ₹50 Lakhs' },
      { value: 'buy-50l-1cr', label: '₹50 Lakhs – ₹1 Cr' },
      { value: 'buy-above-1cr', label: 'Above ₹1 Cr' }
    ],
    Rent: [
      { value: 'All', label: 'Any Budget' },
      { value: 'rent-under-50k', label: 'Under ₹50,000/mo' },
      { value: 'rent-50k-1l', label: '₹50,000 – ₹1 Lakh/mo' },
      { value: 'rent-above-1l', label: 'Above ₹1 Lakh/mo' }
    ]
  };

  const state = {
    allListings: [],
    transactionType: 'All',
    category: 'All',
    zone: 'All',
    budget: 'All',
    search: '',
    sort: 'newest',
    selectedId: null
  };

  const els = {
    txnButtons: document.querySelectorAll('.txn-btn'),
    category: document.getElementById('filter-category'),
    zone: document.getElementById('filter-zone'),
    budget: document.getElementById('filter-budget'),
    search: document.getElementById('filter-search'),
    sort: document.getElementById('filter-sort'),
    resetBtn: document.getElementById('reset-filters-btn'),
    emptyResetBtn: document.getElementById('empty-reset-btn'),
    retryLoadBtn: document.getElementById('retry-load-btn'),
    workspace: document.getElementById('workspace'),
    statusLine: document.getElementById('status-line'),
    activeFilterSummary: document.getElementById('active-filter-summary'),
    grid: document.getElementById('property-grid'),
    emptyState: document.getElementById('empty-state'),
    errorState: document.getElementById('error-state'),
    errorStateCopy: document.getElementById('error-state-copy'),
    catalogUpdatedMeta: document.getElementById('catalog-updated-meta'),
    detailPanel: document.getElementById('detail-panel'),
    detailBackdrop: document.getElementById('detail-backdrop'),
    closeDetailBtn: document.getElementById('close-detail-btn'),
    detailBadges: document.getElementById('detail-badges'),
    detailTitle: document.getElementById('detail-title'),
    detailLocality: document.getElementById('detail-locality'),
    detailPrice: document.getElementById('detail-price'),
    detailArea: document.getElementById('detail-area'),
    detailPossession: document.getElementById('detail-possession'),
    detailZone: document.getElementById('detail-zone'),
    detailTransaction: document.getElementById('detail-transaction'),
    detailDescription: document.getElementById('detail-description'),
    detailSpecs: document.getElementById('detail-specs'),
    detailHighlights: document.getElementById('detail-highlights'),
    detailLocationNotes: document.getElementById('detail-location-notes'),
    detailAdvisor: document.getElementById('detail-advisor'),
    detailContactLinks: document.getElementById('detail-contact-links'),
    inquireNowBtn: document.getElementById('inquire-now-btn'),
    openInquiryBtn: document.getElementById('open-inquiry-btn'),
    inquiryModal: document.getElementById('inquiry-modal'),
    closeModalBtn: document.getElementById('close-modal-btn'),
    cancelModalBtn: document.getElementById('cancel-modal-btn'),
    doneModalBtn: document.getElementById('done-modal-btn'),
    inquiryForm: document.getElementById('inquiry-form'),
    inquirySuccess: document.getElementById('inquiry-success'),
    inquirySuccessCopy: document.getElementById('inquiry-success-copy'),
    inquiryMailtoLink: document.getElementById('inquiry-mailto-link'),
    modalPropertyInput: document.getElementById('modal-property-input'),
    modalNameInput: document.getElementById('modal-name-input'),
    modalContactInput: document.getElementById('modal-contact-input'),
    modalNotesInput: document.getElementById('modal-notes-input')
  };

  function formatInr(amount, priceUnit) {
    const suffix = priceUnit === 'monthly' ? '/mo' : '';
    if (amount >= 10000000) {
      const crores = amount / 10000000;
      const formatted = Number.isInteger(crores) ? crores.toString() : crores.toFixed(2).replace(/\.?0+$/, '');
      return `₹${formatted} Cr${suffix}`;
    }
    if (amount >= 100000) {
      const lakhs = amount / 100000;
      const formatted = Number.isInteger(lakhs) ? lakhs.toString() : lakhs.toFixed(2).replace(/\.?0+$/, '');
      return `₹${formatted} ${lakhs === 1 ? 'Lakh' : 'Lakhs'}${suffix}`;
    }
    return `₹${amount.toLocaleString('en-IN')}${suffix}`;
  }

  function formatArea(areaSqFt) {
    return `${areaSqFt.toLocaleString('en-IN')} sq ft`;
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function buildCategoryIllustration(category, zone) {
    const palettes = {
      Residential: { sky: '#e8f1fb', accent: '#0f766e', mid: '#3b827c', light: '#ffffff', ground: '#d5e4f5' },
      Commercial: { sky: '#e6effa', accent: '#1e4e68', mid: '#3b738f', light: '#f4f8fc', ground: '#cfddec' },
      Plot: { sky: '#eaf5f0', accent: '#2f6f4e', mid: '#639b7a', light: '#f7fbf9', ground: '#d3e8dc' },
      Warehouse: { sky: '#eef1f6', accent: '#475569', mid: '#64748b', light: '#f8fafc', ground: '#d8dee8' }
    };
    const p = palettes[category] || palettes.Residential;

    let artwork = '';
    if (category === 'Residential') {
      artwork = `
        <rect x="64" y="42" width="112" height="118" rx="4" fill="${p.light}" stroke="${p.accent}" stroke-width="2"/>
        <rect x="176" y="68" width="80" height="92" rx="4" fill="#f2f7fc" stroke="${p.mid}" stroke-width="1.8"/>
        <rect x="80" y="58" width="22" height="18" rx="2" fill="${p.mid}" opacity="0.25"/>
        <rect x="110" y="58" width="22" height="18" rx="2" fill="${p.mid}" opacity="0.25"/>
        <rect x="140" y="58" width="22" height="18" rx="2" fill="${p.mid}" opacity="0.25"/>
        <rect x="80" y="86" width="22" height="18" rx="2" fill="${p.accent}" opacity="0.3"/>
        <rect x="110" y="86" width="22" height="18" rx="2" fill="${p.accent}" opacity="0.3"/>
        <rect x="140" y="86" width="22" height="18" rx="2" fill="${p.accent}" opacity="0.3"/>
        <rect x="80" y="114" width="22" height="18" rx="2" fill="${p.mid}" opacity="0.25"/>
        <rect x="110" y="114" width="22" height="18" rx="2" fill="${p.mid}" opacity="0.25"/>
        <rect x="190" y="86" width="20" height="16" rx="2" fill="${p.mid}" opacity="0.25"/>
        <rect x="220" y="86" width="20" height="16" rx="2" fill="${p.mid}" opacity="0.25"/>
        <rect x="190" y="112" width="20" height="16" rx="2" fill="${p.mid}" opacity="0.25"/>
        <rect x="220" y="112" width="20" height="16" rx="2" fill="${p.mid}" opacity="0.25"/>
        <circle cx="44" cy="138" r="14" fill="${p.accent}" opacity="0.22"/>
        <circle cx="278" cy="140" r="12" fill="${p.accent}" opacity="0.22"/>
      `;
    } else if (category === 'Commercial') {
      artwork = `
        <rect x="74" y="34" width="172" height="126" rx="4" fill="${p.light}" stroke="${p.accent}" stroke-width="2"/>
        <rect x="86" y="48" width="148" height="18" fill="${p.accent}" opacity="0.22"/>
        <rect x="86" y="74" width="148" height="18" fill="${p.accent}" opacity="0.3"/>
        <rect x="86" y="100" width="148" height="18" fill="${p.accent}" opacity="0.22"/>
        <rect x="136" y="128" width="48" height="32" fill="${p.accent}" opacity="0.35"/>
        <line x1="123" y1="48" x2="123" y2="118" stroke="${p.light}" stroke-width="2"/>
        <line x1="160" y1="48" x2="160" y2="118" stroke="${p.light}" stroke-width="2"/>
        <line x1="197" y1="48" x2="197" y2="118" stroke="${p.light}" stroke-width="2"/>
      `;
    } else if (category === 'Plot') {
      artwork = `
        <polygon points="48,154 98,86 232,86 274,154" fill="${p.light}" stroke="${p.accent}" stroke-width="2"/>
        <line x1="165" y1="86" x2="165" y2="154" stroke="${p.mid}" stroke-dasharray="5 4" stroke-width="1.6"/>
        <line x1="74" y1="120" x2="252" y2="120" stroke="${p.mid}" stroke-dasharray="5 4" stroke-width="1.6"/>
        <circle cx="98" cy="86" r="4" fill="${p.accent}"/>
        <circle cx="232" cy="86" r="4" fill="${p.accent}"/>
        <circle cx="48" cy="154" r="4" fill="${p.accent}"/>
        <circle cx="274" cy="154" r="4" fill="${p.accent}"/>
        <rect x="118" y="54" width="90" height="20" rx="10" fill="${p.accent}" opacity="0.16"/>
        <text x="163" y="68" text-anchor="middle" font-size="10" font-weight="600" fill="${p.accent}" font-family="Inter, sans-serif">DEMARCATED</text>
      `;
    } else {
      artwork = `
        <polygon points="46,84 160,46 274,84 274,160 46,160" fill="${p.light}" stroke="${p.accent}" stroke-width="2"/>
        <line x1="46" y1="84" x2="274" y2="84" stroke="${p.mid}" stroke-width="1.6"/>
        <rect x="68" y="104" width="44" height="56" rx="2" fill="${p.mid}" opacity="0.28"/>
        <rect x="138" y="104" width="44" height="56" rx="2" fill="${p.mid}" opacity="0.28"/>
        <rect x="208" y="104" width="44" height="56" rx="2" fill="${p.mid}" opacity="0.28"/>
        <line x1="68" y1="118" x2="112" y2="118" stroke="${p.light}" stroke-width="1.5"/>
        <line x1="138" y1="118" x2="182" y2="118" stroke="${p.light}" stroke-width="1.5"/>
        <line x1="208" y1="118" x2="252" y2="118" stroke="${p.light}" stroke-width="1.5"/>
      `;
    }

    return `
      <svg viewBox="0 0 320 180" role="img" aria-label="${escapeHtml(category)} property in ${escapeHtml(zone)}">
        <rect width="320" height="180" fill="${p.sky}"/>
        <rect x="0" y="152" width="320" height="28" fill="${p.ground}"/>
        ${artwork}
      </svg>
    `;
  }

  function populateBudgetOptions() {
    const options = BUDGET_OPTIONS[state.transactionType] || BUDGET_OPTIONS.All;
    const previousValue = state.budget;
    els.budget.innerHTML = options
      .map((opt) => `<option value="${opt.value}">${opt.label}</option>`)
      .join('');

    const stillValid = options.some((opt) => opt.value === previousValue);
    state.budget = stillValid ? previousValue : 'All';
    els.budget.value = state.budget;
  }

  function matchesBudget(listing, budgetKey) {
    if (budgetKey === 'All') return true;
    const { priceInr, transactionType } = listing;

    switch (budgetKey) {
      case 'buy-under-50l':
        return transactionType === 'Buy' && priceInr < 5000000;
      case 'buy-50l-1cr':
        return transactionType === 'Buy' && priceInr >= 5000000 && priceInr <= 10000000;
      case 'buy-above-1cr':
        return transactionType === 'Buy' && priceInr > 10000000;
      case 'rent-under-50k':
        return transactionType === 'Rent' && priceInr < 50000;
      case 'rent-50k-1l':
        return transactionType === 'Rent' && priceInr >= 50000 && priceInr <= 100000;
      case 'rent-above-1l':
        return transactionType === 'Rent' && priceInr > 100000;
      default:
        return true;
    }
  }

  function getFilteredListings() {
    const query = state.search.trim().toLowerCase();

    const filtered = state.allListings.filter((item) => {
      if (state.transactionType !== 'All' && item.transactionType !== state.transactionType) {
        return false;
      }
      if (state.category !== 'All' && item.category !== state.category) {
        return false;
      }
      if (state.zone !== 'All' && item.zone !== state.zone) {
        return false;
      }
      if (!matchesBudget(item, state.budget)) {
        return false;
      }
      if (query) {
        const haystack = [
          item.title,
          item.category,
          item.zone,
          item.locality,
          item.description,
          item.possessionStatus,
          ...(item.highlights || [])
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });

    const sorted = [...filtered];
    switch (state.sort) {
      case 'price-asc':
        sorted.sort((a, b) => a.priceInr - b.priceInr);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.priceInr - a.priceInr);
        break;
      case 'area-desc':
        sorted.sort((a, b) => b.areaSqFt - a.areaSqFt);
        break;
      case 'newest':
      default:
        sorted.sort((a, b) => new Date(b.listedDate) - new Date(a.listedDate));
        break;
    }

    return sorted;
  }

  function buildActiveFilterSummary() {
    const parts = [];
    if (state.transactionType !== 'All') parts.push(state.transactionType);
    if (state.category !== 'All') parts.push(state.category);
    if (state.zone !== 'All') parts.push(state.zone);
    if (state.budget !== 'All') {
      const selectedOption = els.budget.options[els.budget.selectedIndex];
      if (selectedOption) parts.push(selectedOption.textContent);
    }
    if (state.search.trim()) parts.push(`"${state.search.trim()}"`);
    return parts.length ? `Active filters: ${parts.join(' · ')}` : '';
  }

  function renderGrid() {
    const filtered = getFilteredListings();
    const total = state.allListings.length;

    const noun = filtered.length === 1 ? 'property' : 'properties';
    els.statusLine.textContent =
      filtered.length === total
        ? `Showing ${filtered.length} ${noun} in MIHAN, Nagpur`
        : `Showing ${filtered.length} of ${total} properties in MIHAN, Nagpur`;

    els.activeFilterSummary.textContent = buildActiveFilterSummary();

    if (filtered.length === 0) {
      els.grid.innerHTML = '';
      els.grid.classList.add('hidden');
      els.emptyState.classList.remove('hidden');
      return;
    }

    els.emptyState.classList.add('hidden');
    els.grid.classList.remove('hidden');

    els.grid.innerHTML = filtered
      .map((item) => {
        const isSelected = item.id === state.selectedId;
        const txnBadgeClass = item.transactionType === 'Rent' ? 'badge-rent' : 'badge-buy';
        const priceFormatted = formatInr(item.priceInr, item.priceUnit);
        const areaFormatted = formatArea(item.areaSqFt);

        return `
          <article
            class="property-card${isSelected ? ' is-selected' : ''}"
            data-id="${escapeHtml(item.id)}"
            role="listitem"
            tabindex="0"
            aria-label="${escapeHtml(item.title)}, ${escapeHtml(priceFormatted)}, ${escapeHtml(areaFormatted)}"
          >
            <div class="card-visual">
              ${buildCategoryIllustration(item.category, item.zone)}
              <div class="card-badges">
                <span class="badge ${txnBadgeClass}">${escapeHtml(item.transactionType)}</span>
                <span class="badge badge-category">${escapeHtml(item.category)}</span>
              </div>
            </div>
            <div class="card-body">
              <div>
                <p class="card-meta-line">${escapeHtml(item.category)} · ${escapeHtml(item.zone)}</p>
                <h2 class="card-title">${escapeHtml(item.title)}</h2>
                <p class="card-locality">${escapeHtml(item.locality)}</p>
              </div>
              <div class="card-footer">
                <div class="card-metrics">
                  <span class="card-price tabular-nums">${escapeHtml(priceFormatted)}</span>
                  <span class="card-area tabular-nums">${escapeHtml(areaFormatted)}</span>
                </div>
                <div class="card-bottom-row">
                  <span class="card-possession">${escapeHtml(item.possessionStatus)}</span>
                  <button
                    type="button"
                    class="view-details-btn"
                    data-action="view-details"
                    data-id="${escapeHtml(item.id)}"
                  >
                    View Details →
                  </button>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function openDetailPanel(id) {
    const item = state.allListings.find((l) => l.id === id);
    if (!item) return;

    state.selectedId = item.id;

    const txnBadgeClass = item.transactionType === 'Rent' ? 'badge-rent' : 'badge-buy';
    els.detailBadges.innerHTML = `
      <span class="badge ${txnBadgeClass}">${escapeHtml(item.transactionType)}</span>
      <span class="badge badge-category">${escapeHtml(item.category)}</span>
    `;
    els.detailTitle.textContent = item.title;
    els.detailLocality.textContent = item.locality;
    els.detailPrice.textContent = formatInr(item.priceInr, item.priceUnit);
    els.detailArea.textContent = formatArea(item.areaSqFt);
    els.detailPossession.textContent = item.possessionStatus;
    els.detailZone.textContent = item.zone;
    els.detailTransaction.textContent = item.transactionType === 'Rent' ? 'For Rent (Monthly)' : 'For Sale (Buy)';
    els.detailDescription.textContent = item.description;

    els.detailSpecs.innerHTML = (item.specifications || [])
      .map(
        (spec) => `
        <div class="spec-row">
          <dt>${escapeHtml(spec.label)}</dt>
          <dd>${escapeHtml(spec.value)}</dd>
        </div>
      `
      )
      .join('');

    els.detailHighlights.innerHTML = (item.highlights || [])
      .map(
        (text) => `
        <li>
          <span class="highlight-dot" aria-hidden="true"></span>
          <span>${escapeHtml(text)}</span>
        </li>
      `
      )
      .join('');

    els.detailLocationNotes.textContent = item.locationNotes || '';

    const contact = item.contact || {};
    els.detailAdvisor.textContent = contact.advisor || 'MIHAN Property Desk';
    const mailSubject = encodeURIComponent(`Property Inquiry: ${item.title} (${item.zone})`);
    const mailHref = `mailto:${contact.email || 'inquiries@mihanpropertydesk.example'}?subject=${mailSubject}`;
    const phoneHref = `tel:${(contact.phone || '').replace(/\s+/g, '')}`;
    els.detailContactLinks.innerHTML = `
      ${contact.phone ? `<a href="${escapeHtml(phoneHref)}">${escapeHtml(contact.phone)}</a>` : ''}
      ${contact.email ? `<a href="${escapeHtml(mailHref)}">${escapeHtml(contact.email)}</a>` : ''}
    `;

    els.detailPanel.classList.remove('hidden');
    els.detailPanel.setAttribute('aria-hidden', 'false');
    els.detailBackdrop.classList.remove('hidden');
    els.workspace.classList.add('has-detail');

    renderGrid();
  }

  function closeDetailPanel() {
    state.selectedId = null;
    els.detailPanel.classList.add('hidden');
    els.detailPanel.setAttribute('aria-hidden', 'true');
    els.detailBackdrop.classList.add('hidden');
    els.workspace.classList.remove('has-detail');
    renderGrid();
  }

  function openInquiryModal(prefillTitle) {
    const selectedListing = state.allListings.find((l) => l.id === state.selectedId);
    const title = prefillTitle || (selectedListing ? `${selectedListing.title} (${selectedListing.zone})` : 'General MIHAN Property Inquiry');
    els.modalPropertyInput.value = title;
    els.inquiryForm.classList.remove('hidden');
    els.inquirySuccess.classList.add('hidden');
    els.inquiryModal.classList.remove('hidden');
    els.inquiryModal.setAttribute('aria-hidden', 'false');
    els.modalNameInput.focus();
  }

  function closeInquiryModal() {
    els.inquiryModal.classList.add('hidden');
    els.inquiryModal.setAttribute('aria-hidden', 'true');
  }

  function resetAllFilters() {
    state.transactionType = 'All';
    state.category = 'All';
    state.zone = 'All';
    state.budget = 'All';
    state.search = '';
    state.sort = 'newest';

    els.txnButtons.forEach((btn) => {
      const active = btn.dataset.txn === 'All';
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    els.category.value = 'All';
    els.zone.value = 'All';
    els.search.value = '';
    els.sort.value = 'newest';
    populateBudgetOptions();
    renderGrid();
  }

  function bindEvents() {
    els.txnButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.transactionType = btn.dataset.txn || 'All';
        els.txnButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        populateBudgetOptions();
        renderGrid();
      });
    });

    els.category.addEventListener('change', () => {
      state.category = els.category.value;
      renderGrid();
    });

    els.zone.addEventListener('change', () => {
      state.zone = els.zone.value;
      renderGrid();
    });

    els.budget.addEventListener('change', () => {
      state.budget = els.budget.value;
      renderGrid();
    });

    els.search.addEventListener('input', () => {
      state.search = els.search.value;
      renderGrid();
    });

    els.sort.addEventListener('change', () => {
      state.sort = els.sort.value;
      renderGrid();
    });

    els.resetBtn.addEventListener('click', resetAllFilters);
    els.emptyResetBtn.addEventListener('click', resetAllFilters);
    els.retryLoadBtn.addEventListener('click', loadCatalog);

    els.grid.addEventListener('click', (event) => {
      const card = event.target.closest('.property-card');
      if (!card) return;
      openDetailPanel(card.dataset.id);
    });

    els.grid.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const card = event.target.closest('.property-card');
      if (!card) return;
      event.preventDefault();
      openDetailPanel(card.dataset.id);
    });

    els.closeDetailBtn.addEventListener('click', closeDetailPanel);
    els.detailBackdrop.addEventListener('click', closeDetailPanel);

    els.openInquiryBtn.addEventListener('click', () => openInquiryModal());
    els.inquireNowBtn.addEventListener('click', () => openInquiryModal());
    els.closeModalBtn.addEventListener('click', closeInquiryModal);
    els.cancelModalBtn.addEventListener('click', closeInquiryModal);
    els.doneModalBtn.addEventListener('click', closeInquiryModal);

    els.inquiryModal.addEventListener('click', (event) => {
      if (event.target === els.inquiryModal) {
        closeInquiryModal();
      }
    });

    els.inquiryForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const property = els.modalPropertyInput.value.trim();
      const name = els.modalNameInput.value.trim();
      const contact = els.modalContactInput.value.trim();
      const notes = els.modalNotesInput.value.trim();

      const selectedListing = state.allListings.find((l) => l.id === state.selectedId);
      const recipient = (selectedListing && selectedListing.contact && selectedListing.contact.email) || 'inquiries@mihanpropertydesk.example';
      const subject = encodeURIComponent(`MIHAN Property Inquiry: ${property}`);
      const bodyLines = [
        `Property: ${property}`,
        `Name: ${name}`,
        `Contact: ${contact}`,
        notes ? `Notes: ${notes}` : ''
      ].filter(Boolean);
      els.inquiryMailtoLink.href = `mailto:${recipient}?subject=${subject}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
      els.inquirySuccessCopy.textContent = `Thank you, ${name}. Your inquiry regarding "${property}" is ready. Our MIHAN Property Desk advisor will reach out via ${contact}.`;

      els.inquiryForm.classList.add('hidden');
      els.inquirySuccess.classList.remove('hidden');
      els.inquiryForm.reset();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (!els.inquiryModal.classList.contains('hidden')) {
        closeInquiryModal();
        return;
      }
      if (!els.detailPanel.classList.contains('hidden')) {
        closeDetailPanel();
      }
    });
  }

  async function loadCatalog() {
    els.errorState.classList.add('hidden');
    els.emptyState.classList.add('hidden');
    els.statusLine.textContent = 'Loading properties in MIHAN, Nagpur…';

    try {
      const response = await fetch(DATA_URL, { cache: 'no-cache' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} while loading ${DATA_URL}`);
      }
      const payload = await response.json();
      if (!payload || !Array.isArray(payload.listings)) {
        throw new Error('Catalog JSON is missing a valid listings array.');
      }

      state.allListings = payload.listings;
      if (payload.updatedAt) {
        els.catalogUpdatedMeta.innerHTML = `Catalog v${escapeHtml(payload.catalogVersion || '1.0.0')} · Updated ${escapeHtml(payload.updatedAt)}`;
      }
      renderGrid();

      // On wide desktop viewports, pre-select the first visible listing so visitors see the split workspace immediately.
      const initialListings = getFilteredListings();
      if (window.innerWidth >= 1024 && initialListings.length > 0 && !state.selectedId) {
        openDetailPanel(initialListings[0].id);
      }
    } catch (error) {
      els.grid.classList.add('hidden');
      els.errorState.classList.remove('hidden');
      els.errorStateCopy.textContent = `Could not load property listings (${error.message}).`;
      els.statusLine.textContent = 'Failed to load catalog';
    }
  }

  populateBudgetOptions();
  bindEvents();
  loadCatalog();
})();

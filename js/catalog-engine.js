(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MihanCatalogEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const INTENTS = ['buy', 'rent'];
  const PROPERTY_TYPES = ['all', 'plots', 'flats', 'villas', 'commercial'];
  const LOCALITIES = ['MIHAN SEZ', 'Khapri', 'Jamtha', 'Chinchbhavan', 'Wardha Road'];
  const BHK_OPTIONS = ['1 RK', '1 BHK', '2 BHK', '3 BHK', '4+ BHK'];
  const POSSESSION_OPTIONS = ['Ready to Move', 'Under Construction'];
  const FURNISHING_OPTIONS = ['Furnished', 'Semi-Furnished', 'Unfurnished'];
  const SORT_OPTIONS = [
    { value: 'relevance', label: 'Relevance' },
    { value: 'price_asc', label: 'Price Low to High' },
    { value: 'price_desc', label: 'Price High to Low' },
    { value: 'area_desc', label: 'Area (Largest First)' },
    { value: 'newest', label: 'Newest' },
  ];

  const BUDGET_BANDS = {
    buy: [
      { id: '20-40', label: '₹20L - ₹40L', min: 2000000, max: 4000000 },
      { id: '40-60', label: '₹40L - ₹60L', min: 4000000, max: 6000000 },
      { id: '40-75', label: '₹40L - ₹75L', min: 4000000, max: 7500000 },
      { id: '60-100', label: '₹60L - ₹1 Cr', min: 6000000, max: 10000000 },
      { id: '100-200', label: '₹1 Cr - ₹2 Cr', min: 10000000, max: 20000000 },
      { id: '200+', label: '₹2 Cr+', min: 20000000, max: null },
    ],
    rent: [
      { id: '0-15k', label: 'Under ₹15K/mo', min: 0, max: 15000 },
      { id: '15k-25k', label: '₹15K - ₹25K/mo', min: 15000, max: 25000 },
      { id: '25k-40k', label: '₹25K - ₹40K/mo', min: 25000, max: 40000 },
      { id: '40k-75k', label: '₹40K - ₹75K/mo', min: 40000, max: 75000 },
      { id: '75k+', label: '₹75K+/mo', min: 75000, max: null },
    ],
  };

  function createDefaultState() {
    return {
      intent: 'buy',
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
    };
  }

  function getBudgetBand(intent, budgetId) {
    const bands = BUDGET_BANDS[intent] || BUDGET_BANDS.buy;
    return bands.find((b) => b.id === budgetId) || null;
  }

  function normalizeState(raw) {
    const base = createDefaultState();
    if (!raw || typeof raw !== 'object') return base;

    const intent = INTENTS.includes(raw.intent) ? raw.intent : 'buy';
    const type = PROPERTY_TYPES.includes(raw.type) ? raw.type : 'all';
    const q = typeof raw.q === 'string' ? raw.q.trim() : '';

    const localities = Array.isArray(raw.localities)
      ? Array.from(new Set(raw.localities.filter((loc) => LOCALITIES.includes(loc))))
      : [];

    const budget = typeof raw.budget === 'string' && getBudgetBand(intent, raw.budget) ? raw.budget : '';

    const bhk = Array.isArray(raw.bhk)
      ? Array.from(new Set(raw.bhk.filter((item) => BHK_OPTIONS.includes(item))))
      : [];

    const possession = POSSESSION_OPTIONS.includes(raw.possession) ? raw.possession : '';
    const furnishing = FURNISHING_OPTIONS.includes(raw.furnishing) ? raw.furnishing : '';
    const parking = Boolean(raw.parking);
    const reraOnly = Boolean(raw.reraOnly);

    const validSorts = SORT_OPTIONS.map((s) => s.value);
    const sort = validSorts.includes(raw.sort) ? raw.sort : 'relevance';

    return {
      intent,
      type,
      q,
      localities,
      budget,
      bhk,
      possession,
      furnishing,
      parking,
      reraOnly,
      sort,
    };
  }

  function parseQueryToState(searchString) {
    const params = new URLSearchParams(searchString || '');
    const splitCsv = (val) =>
      val
        ? val
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

    return normalizeState({
      intent: params.get('intent') || 'buy',
      type: params.get('type') || 'all',
      q: params.get('q') || '',
      localities: splitCsv(params.get('locality')),
      budget: params.get('budget') || '',
      bhk: splitCsv(params.get('bhk')),
      possession: params.get('possession') || '',
      furnishing: params.get('furnishing') || '',
      parking: params.get('parking') === '1' || params.get('parking') === 'true',
      reraOnly: params.get('rera') === '1' || params.get('rera') === 'true',
      sort: params.get('sort') || 'relevance',
    });
  }

  function serializeStateToQuery(state) {
    const s = normalizeState(state);
    const params = new URLSearchParams();

    if (s.intent !== 'buy') params.set('intent', s.intent);
    if (s.type !== 'all') params.set('type', s.type);
    if (s.q) params.set('q', s.q);
    if (s.localities.length > 0) params.set('locality', s.localities.join(','));
    if (s.budget) params.set('budget', s.budget);
    if (s.bhk.length > 0) params.set('bhk', s.bhk.join(','));
    if (s.possession) params.set('possession', s.possession);
    if (s.furnishing) params.set('furnishing', s.furnishing);
    if (s.parking) params.set('parking', '1');
    if (s.reraOnly) params.set('rera', '1');
    if (s.sort !== 'relevance') params.set('sort', s.sort);

    const str = params.toString();
    return str ? '?' + str : '';
  }

  function matchesFilters(item, state, options) {
    const ignoreType = options && options.ignoreType;

    if (item.intent !== state.intent) return false;
    if (!ignoreType && state.type !== 'all' && item.type !== state.type) return false;

    if (state.localities.length > 0 && !state.localities.includes(item.locality)) {
      return false;
    }

    if (state.budget) {
      const band = getBudgetBand(state.intent, state.budget);
      if (band) {
        if (band.min !== null && item.priceInr < band.min) return false;
        if (band.max !== null && item.priceInr > band.max) return false;
      }
    }

    if (state.bhk.length > 0) {
      if (!item.bhk || !state.bhk.includes(item.bhk)) return false;
    }

    if (state.possession && item.possession !== state.possession) {
      return false;
    }

    if (state.furnishing && item.furnishing !== state.furnishing) {
      return false;
    }

    if (state.parking && !item.parking) {
      return false;
    }

    if (state.reraOnly && item.reraStatus !== 'RERA Verified') {
      return false;
    }

    if (state.q) {
      const needle = state.q.toLowerCase();
      const haystack = [
        item.title,
        item.project,
        item.locality,
        item.subLocality,
        item.reraId,
        item.type,
        item.bhk || '',
        ...(Array.isArray(item.highlights) ? item.highlights : []),
      ]
        .join(' ')
        .toLowerCase();

      const tokens = needle.split(/\s+/).filter(Boolean);
      for (let i = 0; i < tokens.length; i++) {
        if (!haystack.includes(tokens[i])) return false;
      }
    }

    return true;
  }

  function filterProperties(listings, state) {
    const s = normalizeState(state);
    return listings.filter((item) => matchesFilters(item, s));
  }

  function sortProperties(listings, sortKey) {
    const copy = listings.slice();
    switch (sortKey) {
      case 'price_asc':
        copy.sort((a, b) => a.priceInr - b.priceInr || b.relevance - a.relevance);
        break;
      case 'price_desc':
        copy.sort((a, b) => b.priceInr - a.priceInr || b.relevance - a.relevance);
        break;
      case 'area_desc':
        copy.sort((a, b) => b.areaSqFt - a.areaSqFt || a.priceInr - b.priceInr);
        break;
      case 'newest':
        copy.sort((a, b) => String(b.listedAt).localeCompare(String(a.listedAt)) || b.relevance - a.relevance);
        break;
      case 'relevance':
      default:
        copy.sort((a, b) => b.relevance - a.relevance || a.priceInr - b.priceInr);
        break;
    }
    return copy;
  }

  function computeTypeCounts(listings, state) {
    const s = normalizeState(state);
    const counts = { all: 0, plots: 0, flats: 0, villas: 0, commercial: 0 };
    for (let i = 0; i < listings.length; i++) {
      const item = listings[i];
      if (matchesFilters(item, s, { ignoreType: true })) {
        counts.all += 1;
        if (Object.prototype.hasOwnProperty.call(counts, item.type)) {
          counts[item.type] += 1;
        }
      }
    }
    return counts;
  }

  function hasActiveFilters(state) {
    const s = normalizeState(state);
    return Boolean(
      s.type !== 'all' ||
        s.q ||
        s.localities.length > 0 ||
        s.budget ||
        s.bhk.length > 0 ||
        s.possession ||
        s.furnishing ||
        s.parking ||
        s.reraOnly
    );
  }

  function computeRelaxationSuggestions(listings, state) {
    const s = normalizeState(state);
    const suggestions = [];

    const tryPatch = (id, label, patch) => {
      const nextState = normalizeState(Object.assign({}, s, patch));
      const count = filterProperties(listings, nextState).length;
      if (count > 0) {
        suggestions.push({ id, label, count, patch });
      }
    };

    if (s.budget) {
      const bands = BUDGET_BANDS[s.intent] || BUDGET_BANDS.buy;
      const idx = bands.findIndex((b) => b.id === s.budget);
      // Try next wider/higher band first if available
      if (idx >= 0 && idx + 1 < bands.length) {
        const wider = bands[idx + 1];
        tryPatch('widen-budget-next', `Try ${wider.label} budget`, { budget: wider.id });
      }
      tryPatch('clear-budget', 'Remove budget limit (all budgets)', { budget: '' });
    }

    if (s.localities.length > 0) {
      tryPatch('clear-locality', 'Search across all MIHAN localities', { localities: [] });
    }

    if (s.furnishing) {
      tryPatch('clear-furnishing', `Include any furnishing status`, { furnishing: '' });
    }

    if (s.bhk.length > 0) {
      tryPatch('clear-bhk', 'Include all BHK configurations', { bhk: [] });
    }

    if (s.possession) {
      tryPatch('clear-possession', 'Include Ready & Under Construction', { possession: '' });
    }

    if (s.parking) {
      tryPatch('clear-parking', 'Include listings without dedicated parking', { parking: false });
    }

    if (s.reraOnly) {
      tryPatch('clear-rera', 'Include NMRDA Sanctioned & RERA listings', { reraOnly: false });
    }

    if (s.q) {
      tryPatch('clear-search', `Clear keyword "${s.q}"`, { q: '' });
    }

    if (s.type !== 'all') {
      tryPatch('clear-type', 'Show all property types', { type: 'all' });
    }

    // Deduplicate and sort by highest unlocked count, keep top 3
    suggestions.sort((a, b) => b.count - a.count);
    return suggestions.slice(0, 3);
  }

  function formatPrice(item) {
    if (!item || typeof item.priceInr !== 'number') return 'Price on Request';
    if (item.intent === 'rent') {
      return `₹${item.priceInr.toLocaleString('en-IN')}/mo`;
    }
    if (item.priceInr >= 10000000) {
      const cr = item.priceInr / 10000000;
      return `₹${cr.toFixed(cr % 1 === 0 ? 1 : 2).replace(/\.00$/, '.0')} Cr`;
    }
    const lac = item.priceInr / 100000;
    return `₹${lac.toFixed(1)} Lac`;
  }

  function formatAreaLabel(item) {
    const area = `${Number(item.areaSqFt || 0).toLocaleString('en-IN')} sq.ft.`;
    if (item.type === 'plots') return `${area} Plot`;
    if (item.bhk) return `${area} · ${item.bhk}`;
    return `${area} Commercial`;
  }

  return {
    INTENTS,
    PROPERTY_TYPES,
    LOCALITIES,
    BHK_OPTIONS,
    POSSESSION_OPTIONS,
    FURNISHING_OPTIONS,
    SORT_OPTIONS,
    BUDGET_BANDS,
    createDefaultState,
    getBudgetBand,
    normalizeState,
    parseQueryToState,
    serializeStateToQuery,
    filterProperties,
    sortProperties,
    computeTypeCounts,
    hasActiveFilters,
    computeRelaxationSuggestions,
    formatPrice,
    formatAreaLabel,
  };
});

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MihanPostPropertyEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DRAFT_STORAGE_KEY = 'mihan_property_desk_draft_v1';
  const QUEUE_STORAGE_KEY = 'mihan_property_desk_queue_v1';

  const SEED_QUEUE = [
    {
      id: 'MPD-2026-1042',
      title: '3 BHK Flat · MIHAN Sector 9',
      maskedPhone: '+91 98*** **412',
      status: 'Pending Review',
      role: 'Owner',
      intent: 'Sell',
      propertyType: 'Flat',
      sector: 'MIHAN Sector 9 - Residential',
      priceCompact: '₹68 Lac',
      createdAt: '2026-12-20T09:15:00.000Z',
    },
    {
      id: 'MPD-2026-1038',
      title: 'Residential Plot · MIHAN Sector 11',
      maskedPhone: '+91 94*** **809',
      status: 'Pending Review',
      role: 'Broker',
      intent: 'Sell',
      propertyType: 'Plot',
      sector: 'MIHAN Sector 11 - Residential',
      priceCompact: '₹52 Lac',
      createdAt: '2026-12-19T14:40:00.000Z',
    },
  ];

  function createDefaultWizardData() {
    return {
      role: 'Owner',
      intent: 'Sell',
      contactName: '',
      contactPhone: '',
      whatsappEnabled: true,
      propertyType: 'Flat',
      sector: 'MIHAN Sector 11 - Residential',
      bhk: '2 BHK',
      carpetArea: '',
      floorNumber: '',
      furnishing: 'Semi-Furnished',
      plotArea: '',
      roadWidth: '',
      cornerPlot: false,
      expectedPrice: '',
      description: '',
    };
  }

  function normalizePhoneDigits(raw) {
    const digits = String(raw || '').replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) {
      return digits.slice(2);
    }
    return digits;
  }

  function isValidIndianMobile(raw) {
    return /^[6-9]\d{9}$/.test(normalizePhoneDigits(raw));
  }

  function maskIndianPhone(raw) {
    const digits = normalizePhoneDigits(raw);
    if (digits.length !== 10) return '+91 ** *** ****';
    return `+91 ${digits.slice(0, 2)}*** **${digits.slice(7)}`;
  }

  function parsePositiveNumber(raw) {
    const cleaned = String(raw || '').replace(/,/g, '').trim();
    if (!cleaned) return NaN;
    const val = Number(cleaned);
    return Number.isFinite(val) ? val : NaN;
  }

  function formatNumberIndian(num) {
    if (!Number.isFinite(num) || num <= 0) return '—';
    return num.toLocaleString('en-IN');
  }

  function formatPriceCompact(raw) {
    const num = parsePositiveNumber(raw);
    if (!Number.isFinite(num) || num <= 0) return 'Price TBD';
    if (num >= 10000000) {
      const cr = num / 10000000;
      return `₹${Number.isInteger(cr) ? cr : cr.toFixed(2).replace(/\.?0+$/, '')} Cr`;
    }
    if (num >= 100000) {
      const lakh = num / 100000;
      return `₹${Number.isInteger(lakh) ? lakh : lakh.toFixed(1).replace(/\.0$/, '')} Lac`;
    }
    return `₹${num.toLocaleString('en-IN')}`;
  }

  function shortSectorName(sector) {
    return String(sector || '').split(' - ')[0] || 'MIHAN';
  }

  function generateListingRefId(year) {
    const y = typeof year === 'number' ? year : new Date().getFullYear();
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `MPD-${y}-${rand}`;
  }

  function validateWizardStep1(data) {
    const errors = {};
    if (String(data.contactName || '').trim().length < 2) {
      errors.contactName = 'Please enter your full name (at least 2 characters).';
    }
    if (!isValidIndianMobile(data.contactPhone)) {
      errors.contactPhone = 'Enter a valid 10-digit Indian mobile number starting with 6–9.';
    }
    return { valid: Object.keys(errors).length === 0, errors };
  }

  function validateWizardStep2(data) {
    const errors = {};
    if (!data.sector) {
      errors.sector = 'Please select a MIHAN sector.';
    }

    if (data.propertyType === 'Flat') {
      const floorRaw = String(data.floorNumber ?? '').trim();
      const floorNum = Number(floorRaw);
      if (floorRaw === '' || !Number.isInteger(floorNum) || floorNum < 0 || floorNum > 60) {
        errors.floorNumber = 'Enter a valid floor number (0 for Ground up to 60).';
      }
      const carpet = parsePositiveNumber(data.carpetArea);
      if (!Number.isFinite(carpet) || carpet <= 0) {
        errors.carpetArea = 'Enter a positive carpet area in sq ft.';
      }
    } else {
      const road = parsePositiveNumber(data.roadWidth);
      if (!Number.isFinite(road) || road <= 0) {
        errors.roadWidth = 'Enter a positive road width in ft (e.g. 30).';
      }
      const plotArea = parsePositiveNumber(data.plotArea);
      if (!Number.isFinite(plotArea) || plotArea <= 0) {
        errors.plotArea = 'Enter a positive plot area in sq ft.';
      }
    }

    const price = parsePositiveNumber(data.expectedPrice);
    if (!Number.isFinite(price) || price <= 0) {
      errors.expectedPrice = 'Enter a positive expected price in INR.';
    }

    if (String(data.description || '').trim().length < 10) {
      errors.description = 'Add a short description (at least 10 characters).';
    }

    return { valid: Object.keys(errors).length === 0, errors };
  }

  function buildReviewQueueSubmission(data, refId) {
    const id = refId || generateListingRefId();
    const sectorShort = shortSectorName(data.sector);
    const title =
      data.propertyType === 'Flat'
        ? `${data.bhk} Flat · ${sectorShort}`
        : `Residential Plot · ${sectorShort}`;

    return {
      id,
      title,
      maskedPhone: maskIndianPhone(data.contactPhone),
      status: 'Pending Review',
      role: data.role,
      intent: data.intent,
      propertyType: data.propertyType,
      sector: data.sector,
      priceCompact: formatPriceCompact(data.expectedPrice),
      createdAt: new Date().toISOString(),
    };
  }

  return {
    DRAFT_STORAGE_KEY,
    QUEUE_STORAGE_KEY,
    SEED_QUEUE,
    createDefaultWizardData,
    normalizePhoneDigits,
    isValidIndianMobile,
    maskIndianPhone,
    parsePositiveNumber,
    formatNumberIndian,
    formatPriceCompact,
    shortSectorName,
    generateListingRefId,
    validateWizardStep1,
    validateWizardStep2,
    buildReviewQueueSubmission,
  };
});

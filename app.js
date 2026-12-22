(function (globalScope) {
  "use strict";

  const DEFAULT_PORTAL_URL = "https://maharera.maharashtra.gov.in/projects-search-result";

  // Fallback copy used only if fetch('./data/listings.json') is blocked (e.g. file:// protocol).
  const FALLBACK_CATALOG = {
    portalUrl: DEFAULT_PORTAL_URL,
    corridorBenchmarks: {
      summary: "MIHAN Plots: ₹35.4 Lac – ₹1.38 Cr | Flats Avg: ₹4,591/sqft",
      corridors: [
        { name: "Wardha Road", range: "₹4,450 – ₹5,100/sqft" },
        { name: "Jamtha", range: "₹2,850 – ₹3,600/sqft" },
        { name: "Besa", range: "₹4,200 – ₹4,750/sqft" },
        { name: "Hingna Road", range: "₹3,100 – ₹4,150/sqft" },
        { name: "Jaitala", range: "₹3,800 – ₹4,400/sqft" }
      ]
    },
    listings: [
      {
        id: "mahalaxmi-nagar-51-anaya",
        title: "Mahalaxmi Nagar 51 Anaya",
        locality: "MIHAN",
        propertyType: "plots",
        propertyTypeLabel: "Plot",
        mahareraRegistered: true,
        mahareraId: "PP1190002602003",
        totalPriceInr: 4860000,
        areaSqft: 1458,
        dimensions: "27 X 54 ft",
        configuration: null,
        possessionStatus: "Immediate Possession",
        ownership: "Freehold",
        roadWidth: "12 m",
        facing: "East",
        corridorNote: "MIHAN SEZ & Wardha Road corridor · Priced within the ₹35.4 Lac – ₹1.38 Cr MIHAN plot benchmark.",
        landmarks: [
          { name: "MIHAN SEZ", chipLabel: "MIHAN SEZ", distanceKm: 2.4 },
          { name: "Khapri Metro", chipLabel: "Khapri Metro", distanceKm: 3.8 },
          { name: "Nagpur Airport", chipLabel: "Airport", distanceKm: 6.1 },
          { name: "Wardha Road", chipLabel: "Wardha Road", distanceKm: 1.9 }
        ]
      },
      {
        id: "shivam-residency-3bhk",
        title: "Shivam Residency 3 BHK",
        locality: "Wardha Road",
        propertyType: "flats",
        propertyTypeLabel: "Flat",
        mahareraRegistered: true,
        mahareraId: "P50500048219",
        totalPriceInr: 6418000,
        areaSqft: 1398,
        dimensions: null,
        configuration: "3 BHK",
        possessionStatus: "Ready to Move",
        ownership: "Freehold",
        roadWidth: "18 m",
        facing: "North-East",
        corridorNote: "Wardha Road corridor · Matches the ₹4,591/sqft MIHAN apartment average across Wardha Road, Besa, and Jaitala.",
        landmarks: [
          { name: "Wardha Road", chipLabel: "Wardha Road", distanceKm: 0.8 },
          { name: "AIIMS Nagpur", chipLabel: "AIIMS", distanceKm: 4.2 },
          { name: "Khapri Metro", chipLabel: "Khapri Metro", distanceKm: 3.1 },
          { name: "Nagpur Airport", chipLabel: "Airport", distanceKm: 5.2 }
        ]
      },
      {
        id: "jamtha-greens-plot-14",
        title: "Jamtha Greens Plot 14",
        locality: "Jamtha",
        propertyType: "plots",
        propertyTypeLabel: "Plot",
        mahareraRegistered: false,
        mahareraId: null,
        resaleDisclaimer: "This is a resale / unregistered individual plot listing and is not covered by an active MahaRERA project registration. Buyers must independently verify the 7/12 extract, NA layout sanction, RL letter, and title chain documents before paying any booking amount.",
        totalPriceInr: 3650000,
        areaSqft: 1250,
        dimensions: "25 X 50 ft",
        configuration: null,
        possessionStatus: "Resale · Immediate",
        ownership: "Freehold",
        roadWidth: "9 m",
        facing: "West",
        corridorNote: "Jamtha – Wardha Road belt · Entry-tier plot pricing near the ₹35.4 Lac lower bound for MIHAN corridor plots.",
        landmarks: [
          { name: "Jamtha Chowk", chipLabel: "Jamtha Chowk", distanceKm: 1.1 },
          { name: "MIHAN SEZ", chipLabel: "MIHAN SEZ", distanceKm: 3.6 },
          { name: "Wardha Road", chipLabel: "Wardha Road", distanceKm: 1.4 },
          { name: "Khapri Metro", chipLabel: "Khapri Metro", distanceKm: 5.5 }
        ]
      },
      {
        id: "besa-skyline-2bhk",
        title: "Besa Skyline 2 BHK",
        locality: "Besa",
        propertyType: "flats",
        propertyTypeLabel: "Flat",
        mahareraRegistered: true,
        mahareraId: "P50500051904",
        totalPriceInr: 4681400,
        areaSqft: 1052,
        dimensions: null,
        configuration: "2 BHK",
        possessionStatus: "Under Construction",
        ownership: "Freehold",
        roadWidth: "12 m",
        facing: "North",
        corridorNote: "Besa – Beltara corridor · Slightly below the ₹4,591/sqft MIHAN flat benchmark with strong airport connectivity.",
        landmarks: [
          { name: "Besa Square", chipLabel: "Besa Square", distanceKm: 0.6 },
          { name: "Nagpur Airport", chipLabel: "Airport", distanceKm: 5.4 },
          { name: "Wardha Road", chipLabel: "Wardha Road", distanceKm: 2.8 },
          { name: "MIHAN SEZ", chipLabel: "MIHAN SEZ", distanceKm: 6.3 }
        ]
      },
      {
        id: "hingna-corner-plot-8",
        title: "Hingna Vista Corner Plot 8",
        locality: "Hingna Road",
        propertyType: "plots",
        propertyTypeLabel: "Plot",
        mahareraRegistered: true,
        mahareraId: "P50500054112",
        totalPriceInr: 11800000,
        areaSqft: 3000,
        dimensions: "50 X 60 ft",
        configuration: null,
        possessionStatus: "NMRDA Sanctioned",
        ownership: "Freehold",
        roadWidth: "15 m",
        facing: "North-East",
        corridorNote: "Hingna Road – MIHAN West corridor · Large corner plot aligned with upper MIHAN plot benchmarks (up to ₹1.38 Cr).",
        landmarks: [
          { name: "MIHAN SEZ", chipLabel: "MIHAN SEZ", distanceKm: 4.1 },
          { name: "Nagpur Airport", chipLabel: "Airport", distanceKm: 7.2 },
          { name: "Khapri Metro", chipLabel: "Khapri Metro", distanceKm: 6.4 },
          { name: "Wardha Road", chipLabel: "Wardha Road", distanceKm: 4.9 }
        ]
      },
      {
        id: "jaitala-resale-2bhk",
        title: "Jaitala Classic 2 BHK",
        locality: "Jaitala",
        propertyType: "flats",
        propertyTypeLabel: "Flat",
        mahareraRegistered: false,
        mahareraId: null,
        resaleDisclaimer: "This is a secondary-market resale flat completed prior to current project registration cycles. Buyers must independently verify the sale deed chain, society NOC, occupancy certificate, and encumbrance certificate.",
        totalPriceInr: 4350000,
        areaSqft: 1060,
        dimensions: null,
        configuration: "2 BHK",
        possessionStatus: "Resale · Ready to Move",
        ownership: "Freehold",
        roadWidth: "12 m",
        facing: "South-East",
        corridorNote: "Jaitala – Hingna Road corridor · Resale apartment priced competitively below the ₹4,591/sqft MIHAN average.",
        landmarks: [
          { name: "MIHAN SEZ", chipLabel: "MIHAN SEZ", distanceKm: 5.8 },
          { name: "Nagpur Airport", chipLabel: "Airport", distanceKm: 6.5 },
          { name: "Wardha Road", chipLabel: "Wardha Road", distanceKm: 4.3 }
        ]
      }
    ]
  };

  function calculatePricePerSqft(totalPriceInr, areaSqft) {
    if (
      typeof totalPriceInr !== "number" ||
      typeof areaSqft !== "number" ||
      !Number.isFinite(totalPriceInr) ||
      !Number.isFinite(areaSqft) ||
      totalPriceInr <= 0 ||
      areaSqft <= 0
    ) {
      return null;
    }
    return Math.round(totalPriceInr / areaSqft);
  }

  function formatNumberIndian(value) {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      return "—";
    }
    return new Intl.NumberFormat("en-IN").format(value);
  }

  function formatIndianCurrency(amountInr) {
    if (typeof amountInr !== "number" || !Number.isFinite(amountInr) || amountInr <= 0) {
      return "—";
    }
    if (amountInr >= 10000000) {
      const crores = amountInr / 10000000;
      const formatted = Number(crores.toFixed(2)).toString();
      return `₹${formatted} Cr`;
    }
    const lacs = amountInr / 100000;
    const formatted = Number(lacs.toFixed(1)).toString();
    return `₹${formatted} Lac`;
  }

  function formatUnitRate(totalPriceInr, areaSqft) {
    const rate = calculatePricePerSqft(totalPriceInr, areaSqft);
    if (rate === null) {
      return "—";
    }
    return `₹${formatNumberIndian(rate)}/sqft`;
  }

  function filterListings(listings, { type = "all", reraOnly = false } = {}) {
    if (!Array.isArray(listings)) {
      return [];
    }
    return listings.filter((item) => {
      const matchesType = type === "all" || item.propertyType === type;
      const matchesRera = !reraOnly || Boolean(item.mahareraRegistered && item.mahareraId);
      return matchesType && matchesRera;
    });
  }

  function formatCardSpecs(item) {
    const parts = [];
    if (item.propertyType === "plots") {
      parts.push(item.dimensions || `${formatNumberIndian(item.areaSqft)} sq ft`);
      if (item.ownership) parts.push(item.ownership);
      if (item.roadWidth) parts.push(`${item.roadWidth} Road`);
      if (item.facing) parts.push(item.facing);
    } else {
      parts.push(`${formatNumberIndian(item.areaSqft)} sq ft`);
      if (item.configuration) parts.push(item.configuration);
      if (item.ownership) parts.push(item.ownership);
      if (item.roadWidth) parts.push(`${item.roadWidth} Road`);
      if (item.facing) parts.push(item.facing);
    }
    return parts.join(" · ");
  }

  function formatDrawerSize(item) {
    const areaText = `${formatNumberIndian(item.areaSqft)} sq ft`;
    if (item.propertyType === "plots" && item.dimensions) {
      return `${areaText} / ${item.dimensions}`;
    }
    if (item.configuration) {
      return `${areaText} · ${item.configuration}`;
    }
    return areaText;
  }

  const VERIFIED_ICON_SVG =
    '<svg class="badge-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">' +
    '<path d="M10 1.75L12.1 3.35L14.75 3.15L15.6 5.65L17.85 7.05L17.25 9.65L18.25 12.1L16.3 13.9L15.95 16.5L13.35 16.95L11.55 18.85L9.15 17.85L6.55 18.45L5.15 16.2L2.65 15.35L2.85 12.7L1.25 10.6L2.75 8.4L2.55 5.75L5.05 4.9L6.45 2.65L9.05 3.25L10 1.75Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>' +
    '<path d="M7.2 10.2L9.1 12.1L13.1 8.1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
    "</svg>";

  const EXTERNAL_LINK_ICON_SVG =
    '<svg class="link-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">' +
    '<path d="M11 3.5H16.5V9M16.5 3.5L9.5 10.5M14.5 11.5V15.5C14.5 16.0523 14.0523 16.5 13.5 16.5H4.5C3.94772 16.5 3.5 16.0523 3.5 15.5V6.5C3.5 5.94772 3.94772 5.5 4.5 5.5H8.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
    "</svg>";

  const INFO_ICON_SVG =
    '<svg class="resale-disclaimer-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">' +
    '<circle cx="10" cy="10" r="8" stroke="currentColor" stroke-width="1.5"/>' +
    '<path d="M10 9V14M10 6.5H10.01" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
    "</svg>";

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderBadgeMarkup(item, isDrawer) {
    if (item.mahareraRegistered && item.mahareraId) {
      const label = isDrawer
        ? `MahaRERA Verified · ${escapeHtml(item.mahareraId)}`
        : `MahaRERA: ${escapeHtml(item.mahareraId)}`;
      return `<span class="badge badge--rera tabular-nums">${VERIFIED_ICON_SVG}${label}</span>`;
    }
    return '<span class="badge badge--resale">Resale / Unregistered</span>';
  }

  async function loadCatalog() {
    try {
      const response = await fetch("./data/listings.json", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return await response.json();
    } catch (_err) {
      return FALLBACK_CATALOG;
    }
  }

  function initApp() {
    if (typeof document === "undefined") {
      return;
    }

    const gridEl = document.getElementById("property-grid");
    const drawerEl = document.getElementById("detail-drawer");
    const backdropEl = document.getElementById("drawer-backdrop");
    const closeBtn = document.getElementById("drawer-close-btn");
    const filterButtons = Array.from(document.querySelectorAll(".nav-filter-btn"));
    const reraToggle = document.getElementById("rera-only-toggle");

    const drawerBadgeEl = document.getElementById("drawer-rera-badge-slot");
    const drawerTitleEl = document.getElementById("drawer-title");
    const drawerLocalityEl = document.getElementById("drawer-locality");
    const drawerDisclaimerEl = document.getElementById("drawer-resale-disclaimer");
    const verifyPortalLinkEl = document.getElementById("verify-portal-link");
    const specPriceEl = document.getElementById("spec-price");
    const specRateEl = document.getElementById("spec-rate");
    const specSizeLabelEl = document.getElementById("spec-size-label");
    const specSizeEl = document.getElementById("spec-size");
    const specRoadEl = document.getElementById("spec-road");
    const specOwnershipEl = document.getElementById("spec-ownership");
    const specFacingEl = document.getElementById("spec-facing");
    const specTypeEl = document.getElementById("spec-type");
    const specStatusEl = document.getElementById("spec-status");
    const benchmarkSummaryEl = document.getElementById("benchmark-summary");
    const benchmarkCorridorsEl = document.getElementById("benchmark-corridors");
    const landmarksListEl = document.getElementById("drawer-landmarks-list");
    const sendInquiryBtn = document.getElementById("send-inquiry-btn");
    const inquiryFeedbackEl = document.getElementById("inquiry-feedback");

    if (!gridEl || !drawerEl) {
      return;
    }

    const state = {
      catalog: null,
      filterType: "all",
      reraOnly: false,
      selectedId: null,
      inquiryResetTimer: null
    };

    function openMobileDrawer() {
      drawerEl.classList.add("is-open");
      if (backdropEl) {
        backdropEl.classList.add("is-open");
      }
    }

    function closeMobileDrawer() {
      drawerEl.classList.remove("is-open");
      if (backdropEl) {
        backdropEl.classList.remove("is-open");
      }
    }

    function resetInquiryButton() {
      if (state.inquiryResetTimer) {
        clearTimeout(state.inquiryResetTimer);
        state.inquiryResetTimer = null;
      }
      if (sendInquiryBtn) {
        sendInquiryBtn.textContent = "Send Inquiry";
        sendInquiryBtn.classList.remove("is-sent");
      }
      if (inquiryFeedbackEl) {
        inquiryFeedbackEl.textContent = "";
      }
    }

    function renderDrawer(item) {
      if (!item || !state.catalog) {
        return;
      }
      resetInquiryButton();

      const portalUrl = state.catalog.portalUrl || DEFAULT_PORTAL_URL;
      const isRera = Boolean(item.mahareraRegistered && item.mahareraId);

      drawerBadgeEl.innerHTML = renderBadgeMarkup(item, true);
      drawerTitleEl.textContent = item.title;
      drawerLocalityEl.textContent = `${item.locality}, Nagpur · ${item.propertyTypeLabel}`;

      if (isRera) {
        drawerDisclaimerEl.hidden = true;
        drawerDisclaimerEl.innerHTML = "";
        verifyPortalLinkEl.href = portalUrl;
        verifyPortalLinkEl.innerHTML = `${EXTERNAL_LINK_ICON_SVG}<span>Verify on MahaRERA Portal</span>`;
      } else {
        const disclaimerText =
          item.resaleDisclaimer ||
          "Resale / unregistered property. Buyers must verify title documents independently before paying any booking amount.";
        drawerDisclaimerEl.hidden = false;
        drawerDisclaimerEl.innerHTML = `${INFO_ICON_SVG}<p class="resale-disclaimer-text">${escapeHtml(disclaimerText)}</p>`;
        verifyPortalLinkEl.href = portalUrl;
        verifyPortalLinkEl.innerHTML = `${EXTERNAL_LINK_ICON_SVG}<span>Search MahaRERA Portal</span>`;
      }

      specPriceEl.textContent = formatIndianCurrency(item.totalPriceInr);
      specRateEl.textContent = formatUnitRate(item.totalPriceInr, item.areaSqft);
      specSizeLabelEl.textContent = item.propertyType === "plots" ? "Plot Size" : "Carpet / Built-up Area";
      specSizeEl.textContent = formatDrawerSize(item);
      specRoadEl.textContent = item.roadWidth || "—";
      specOwnershipEl.textContent = item.ownership || "—";
      specFacingEl.textContent = item.facing || "—";
      specTypeEl.textContent = item.propertyTypeLabel || "—";
      specStatusEl.textContent = item.possessionStatus || "—";

      const benchmarks = state.catalog.corridorBenchmarks;
      benchmarkSummaryEl.textContent = benchmarks ? benchmarks.summary : "";
      const corridorNames = benchmarks && Array.isArray(benchmarks.corridors)
        ? benchmarks.corridors.map((c) => c.name).join(" · ")
        : "Wardha Road · Jamtha · Besa · Hingna Road · Jaitala";
      benchmarkCorridorsEl.textContent = item.corridorNote
        ? `${item.corridorNote} Corridors: ${corridorNames}.`
        : `Corridors: ${corridorNames}.`;

      const landmarks = Array.isArray(item.landmarks) ? item.landmarks : [];
      landmarksListEl.innerHTML = landmarks
        .map(
          (lm) =>
            `<li><span class="landmark-name">${escapeHtml(lm.name)}</span>` +
            `<span class="landmark-distance tabular-nums">${escapeHtml(lm.distanceKm)} km</span></li>`
        )
        .join("");
    }

    function renderGrid() {
      if (!state.catalog) {
        return;
      }

      const visibleListings = filterListings(state.catalog.listings, {
        type: state.filterType,
        reraOnly: state.reraOnly
      });

      if (visibleListings.length === 0) {
        gridEl.innerHTML =
          '<div class="empty-state">' +
          "<h2>No matching properties found</h2>" +
          "<p>Try switching property category or turning off the MahaRERA Verified Only filter.</p>" +
          "</div>";
        return;
      }

      const stillVisible = visibleListings.some((item) => item.id === state.selectedId);
      if (!stillVisible) {
        state.selectedId = visibleListings[0].id;
      }

      gridEl.innerHTML = visibleListings
        .map((item) => {
          const isSelected = item.id === state.selectedId;
          const totalPrice = formatIndianCurrency(item.totalPriceInr);
          const unitRate = formatUnitRate(item.totalPriceInr, item.areaSqft);
          const specsText = formatCardSpecs(item);
          const chips = (Array.isArray(item.landmarks) ? item.landmarks : [])
            .slice(0, 3)
            .map((lm) => {
              const label = lm.chipLabel || lm.name;
              return `<span class="landmark-chip tabular-nums">${escapeHtml(label)} ${escapeHtml(lm.distanceKm)} km</span>`;
            })
            .join("");

          return (
            `<article class="property-card${isSelected ? " is-selected" : ""}" ` +
            `tabindex="0" role="button" aria-pressed="${isSelected ? "true" : "false"}" ` +
            `data-id="${escapeHtml(item.id)}" ` +
            `data-type="${escapeHtml(item.propertyType)}" ` +
            `data-rera="${item.mahareraRegistered && item.mahareraId ? "true" : "false"}">` +
            `<div class="card-top">` +
            `<h2 class="card-title">${escapeHtml(item.title)} · ${escapeHtml(item.locality)}</h2>` +
            `<div class="badge-row">${renderBadgeMarkup(item, false)}</div>` +
            `<div class="price-row">` +
            `<span class="price-total tabular-nums">${escapeHtml(totalPrice)}</span>` +
            `<span class="price-rate tabular-nums">${escapeHtml(unitRate)}</span>` +
            `</div>` +
            `<p class="card-specs tabular-nums">${escapeHtml(specsText)}</p>` +
            `</div>` +
            `<div class="card-landmarks">${chips}</div>` +
            `</article>`
          );
        })
        .join("");

      const selectedItem = visibleListings.find((item) => item.id === state.selectedId);
      if (selectedItem) {
        renderDrawer(selectedItem);
      }
    }

    function selectListing(id, shouldOpenDrawer) {
      if (!state.catalog) return;
      const found = state.catalog.listings.find((item) => item.id === id);
      if (!found) return;
      state.selectedId = found.id;
      renderGrid();
      if (shouldOpenDrawer) {
        openMobileDrawer();
      }
    }

    gridEl.addEventListener("click", (event) => {
      const card = event.target.closest(".property-card");
      if (!card) return;
      selectListing(card.dataset.id, true);
    });

    gridEl.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const card = event.target.closest(".property-card");
      if (!card) return;
      event.preventDefault();
      selectListing(card.dataset.id, true);
    });

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        filterButtons.forEach((b) => {
          b.classList.remove("is-active");
          b.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("is-active");
        btn.setAttribute("aria-pressed", "true");
        state.filterType = btn.dataset.filter || "all";
        renderGrid();
      });
    });

    if (reraToggle) {
      reraToggle.addEventListener("change", (event) => {
        state.reraOnly = Boolean(event.target.checked);
        renderGrid();
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener("click", closeMobileDrawer);
    }

    if (backdropEl) {
      backdropEl.addEventListener("click", closeMobileDrawer);
    }

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeMobileDrawer();
      }
    });

    if (sendInquiryBtn) {
      sendInquiryBtn.addEventListener("click", () => {
        const selected = state.catalog && state.catalog.listings.find((l) => l.id === state.selectedId);
        sendInquiryBtn.textContent = "Inquiry Sent";
        sendInquiryBtn.classList.add("is-sent");
        if (inquiryFeedbackEl && selected) {
          inquiryFeedbackEl.textContent = `Inquiry recorded for ${selected.title}.`;
        }
        if (state.inquiryResetTimer) {
          clearTimeout(state.inquiryResetTimer);
        }
        state.inquiryResetTimer = setTimeout(() => {
          resetInquiryButton();
        }, 2500);
      });
    }

    loadCatalog().then((catalog) => {
      state.catalog = catalog;
      if (Array.isArray(catalog.listings) && catalog.listings.length > 0) {
        state.selectedId = catalog.listings[0].id;
      }
      renderGrid();
    });
  }

  const exported = {
    calculatePricePerSqft,
    formatIndianCurrency,
    formatNumberIndian,
    formatUnitRate,
    filterListings,
    formatCardSpecs,
    formatDrawerSize
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  } else {
    globalScope.MihanPropertyDesk = exported;
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initApp);
    } else {
      initApp();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);

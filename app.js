(function () {
  "use strict";

  const INQUIRY_ENDPOINT = "/api/inquiries";
  const REQUEST_TIMEOUT_MS = 10000;
  const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const FOCUSABLE_SELECTOR = [
    'a[href]:not([tabindex="-1"])',
    'button:not([disabled]):not([tabindex="-1"])',
    'input:not([disabled]):not([type="hidden"]):not([tabindex="-1"])',
    'select:not([disabled]):not([tabindex="-1"])',
    'textarea:not([disabled]):not([tabindex="-1"])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(", ");

  const modalBackdrop = document.getElementById("inquiry-modal-backdrop");
  const modalDialog = document.getElementById("inquiry-modal-dialog");
  const closeBtn = document.getElementById("modal-close-btn");
  const modalTitle = document.getElementById("modal-title");
  const propertyContextPill = document.getElementById("modal-property-context");

  const toggleCallbackBtn = document.getElementById("toggle-callback");
  const toggleVisitBtn = document.getElementById("toggle-visit");

  const formView = document.getElementById("inquiry-form-view");
  const form = document.getElementById("inquiry-form");
  const fullNameInput = document.getElementById("full-name");
  const mobileGroup = document.getElementById("mobile-group");
  const mobileInput = document.getElementById("mobile-number");
  const emailInput = document.getElementById("email-optional");
  const callbackWindowSelect = document.getElementById("callback-window");
  const whatsappCheckbox = document.getElementById("whatsapp-consent");
  const termsCheckbox = document.getElementById("terms-consent");
  const honeypotInput = document.getElementById("company-website");
  const submitBtn = document.getElementById("submit-inquiry-btn");

  const fullNameError = document.getElementById("full-name-error");
  const mobileError = document.getElementById("mobile-number-error");
  const emailError = document.getElementById("email-optional-error");
  const termsError = document.getElementById("terms-consent-error");

  const submissionErrorBanner = document.getElementById("submission-error-banner");
  const submissionErrorText = document.getElementById("submission-error-text");
  const retrySubmissionBtn = document.getElementById("retry-submission-btn");

  const receiptView = document.getElementById("inquiry-receipt-view");
  const receiptRef = document.getElementById("receipt-reference-id");
  const receiptProperty = document.getElementById("receipt-property");
  const receiptLocality = document.getElementById("receipt-locality");
  const receiptIntent = document.getElementById("receipt-intent");
  const receiptWindow = document.getElementById("receipt-window");
  const receiptExpectedTime = document.getElementById("receipt-expected-time");
  const receiptTimestamp = document.getElementById("receipt-timestamp");
  const receiptWhatsapp = document.getElementById("receipt-whatsapp");
  const receiptDoneBtn = document.getElementById("receipt-done-btn");

  const state = {
    isOpen: false,
    isSubmitting: false,
    triggerElement: null,
    intent: "callback",
    property: {
      id: "general",
      title: "General MIHAN Property Inquiry",
      locality: "MIHAN, Nagpur",
      price: "",
    },
    clientRequestId: null,
    lastFailedPayload: null,
  };

  function generateClientRequestId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "req-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10);
  }

  function isElementVisible(el) {
    if (!el || el.hidden) return false;
    if (el.closest("[hidden]")) return false;
    if (el.closest(".hp-field")) return false;
    const style = window.getComputedStyle(el);
    return style.display !== "none" && style.visibility !== "hidden";
  }

  function getFocusableElements() {
    return Array.from(modalDialog.querySelectorAll(FOCUSABLE_SELECTOR)).filter(isElementVisible);
  }

  function setIntent(intent) {
    state.intent = intent === "site_visit" ? "site_visit" : "callback";
    const isVisit = state.intent === "site_visit";

    toggleCallbackBtn.setAttribute("aria-pressed", String(!isVisit));
    toggleVisitBtn.setAttribute("aria-pressed", String(isVisit));
    modalTitle.textContent = isVisit ? "Book Site Visit" : "Contact Agent";

    if (state.lastFailedPayload) {
      state.lastFailedPayload.intent = state.intent;
    }
  }

  function renderPropertyContext() {
    propertyContextPill.textContent = "";
    const baseText = `${state.property.title} · ${state.property.locality}`;
    propertyContextPill.appendChild(document.createTextNode(baseText));

    if (state.property.price) {
      propertyContextPill.appendChild(document.createTextNode(" · "));
      const priceSpan = document.createElement("span");
      priceSpan.className = "property-context-price";
      priceSpan.textContent = state.property.price;
      propertyContextPill.appendChild(priceSpan);
    }
  }

  function setFieldError(inputEl, errorEl, message, groupEl) {
    if (message) {
      inputEl.setAttribute("aria-invalid", "true");
      if (groupEl) groupEl.classList.add("is-invalid");
      errorEl.textContent = message;
      errorEl.hidden = false;
    } else {
      inputEl.removeAttribute("aria-invalid");
      if (groupEl) groupEl.classList.remove("is-invalid");
      errorEl.textContent = "";
      errorEl.hidden = true;
    }
  }

  function clearAllFieldErrors() {
    setFieldError(fullNameInput, fullNameError, "");
    setFieldError(mobileInput, mobileError, "", mobileGroup);
    setFieldError(emailInput, emailError, "");
    setFieldError(termsCheckbox, termsError, "");
  }

  function hideSubmissionError() {
    submissionErrorBanner.hidden = true;
    submissionErrorText.textContent = "";
  }

  function showSubmissionError(message) {
    submissionErrorText.textContent = message;
    submissionErrorBanner.hidden = false;
  }

  function setSubmitting(submitting) {
    state.isSubmitting = submitting;
    submitBtn.disabled = submitting;
    retrySubmissionBtn.disabled = submitting;
    submitBtn.textContent = submitting ? "Sending Inquiry..." : "Send Inquiry";
  }

  function showFormView() {
    receiptView.hidden = true;
    formView.hidden = false;
  }

  function formatTimestamp(isoString) {
    try {
      const date = new Date(isoString);
      return date.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
    } catch {
      return isoString;
    }
  }

  function showReceiptView(receipt) {
    receiptRef.textContent = receipt.referenceId;
    receiptProperty.textContent = receipt.propertyTitle;
    receiptLocality.textContent = receipt.locality;
    receiptIntent.textContent = receipt.intent === "site_visit" ? "Site Visit" : "Callback";
    receiptWindow.textContent = receipt.callbackWindow;
    receiptExpectedTime.textContent = receipt.expectedCallbackTime || "Within 15 minutes";
    receiptTimestamp.textContent = formatTimestamp(receipt.submittedAt);
    receiptWhatsapp.textContent = receipt.whatsappConsent ? "Opted in" : "Not opted in";

    modalTitle.textContent = "Inquiry Confirmed";
    formView.hidden = true;
    receiptView.hidden = false;
    receiptDoneBtn.focus();
  }

  function openModal({ triggerEl, intent, property }) {
    const propertyChanged =
      !state.property ||
      state.property.id !== property.id ||
      state.property.title !== property.title;

    state.triggerElement = triggerEl || document.activeElement;
    state.property = {
      id: property.id || "general",
      title: property.title || "General MIHAN Property Inquiry",
      locality: property.locality || "MIHAN, Nagpur",
      price: property.price || "",
    };

    if (!receiptView.hidden) {
      form.reset();
      state.clientRequestId = null;
      state.lastFailedPayload = null;
    } else if (propertyChanged) {
      state.clientRequestId = null;
      state.lastFailedPayload = null;
    }

    renderPropertyContext();
    setIntent(intent || "callback");
    clearAllFieldErrors();
    hideSubmissionError();
    showFormView();
    setSubmitting(false);

    modalBackdrop.hidden = false;
    document.body.classList.add("modal-open");
    state.isOpen = true;

    window.requestAnimationFrame(() => {
      fullNameInput.focus();
    });
  }

  function closeModal() {
    if (!state.isOpen) return;
    modalBackdrop.hidden = true;
    document.body.classList.remove("modal-open");
    state.isOpen = false;

    if (state.triggerElement && typeof state.triggerElement.focus === "function") {
      state.triggerElement.focus();
    }
  }

  function validateForm() {
    let firstInvalidEl = null;

    const fullName = fullNameInput.value.trim();
    if (fullName.length < 2) {
      setFieldError(
        fullNameInput,
        fullNameError,
        "Please enter your full name (at least 2 characters)."
      );
      firstInvalidEl = firstInvalidEl || fullNameInput;
    } else {
      setFieldError(fullNameInput, fullNameError, "");
    }

    const normalizedMobile = mobileInput.value.replace(/[\s-]/g, "");
    if (!INDIAN_MOBILE_REGEX.test(normalizedMobile)) {
      setFieldError(
        mobileInput,
        mobileError,
        "Enter a valid 10-digit Indian mobile number starting with 6-9.",
        mobileGroup
      );
      firstInvalidEl = firstInvalidEl || mobileInput;
    } else {
      setFieldError(mobileInput, mobileError, "", mobileGroup);
    }

    const email = emailInput.value.trim();
    if (email && !EMAIL_REGEX.test(email)) {
      setFieldError(
        emailInput,
        emailError,
        "Enter a valid email address or leave this field blank."
      );
      firstInvalidEl = firstInvalidEl || emailInput;
    } else {
      setFieldError(emailInput, emailError, "");
    }

    if (!termsCheckbox.checked) {
      setFieldError(
        termsCheckbox,
        termsError,
        "Please agree to the Terms and Privacy Policy to send your inquiry."
      );
      firstInvalidEl = firstInvalidEl || termsCheckbox;
    } else {
      setFieldError(termsCheckbox, termsError, "");
    }

    if (firstInvalidEl) {
      firstInvalidEl.focus();
      return null;
    }

    if (!state.clientRequestId) {
      state.clientRequestId = generateClientRequestId();
    }

    return {
      clientRequestId: state.clientRequestId,
      propertyId: state.property.id,
      propertyTitle: state.property.title,
      locality: state.property.locality,
      propertyPrice: state.property.price,
      intent: state.intent,
      fullName,
      mobile: normalizedMobile,
      email,
      callbackWindow: callbackWindowSelect.value,
      whatsappConsent: whatsappCheckbox.checked,
      termsAccepted: termsCheckbox.checked,
      companyWebsite: honeypotInput.value,
    };
  }

  async function sendInquiryPayload(payload) {
    setSubmitting(true);
    hideSubmissionError();

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await window.fetch(INQUIRY_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Idempotency-Key": payload.clientRequestId,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (!response.ok) {
        if (response.status === 400 && data && data.fieldErrors) {
          if (data.fieldErrors.fullName) {
            setFieldError(fullNameInput, fullNameError, data.fieldErrors.fullName);
          }
          if (data.fieldErrors.mobile) {
            setFieldError(mobileInput, mobileError, data.fieldErrors.mobile, mobileGroup);
          }
          if (data.fieldErrors.email) {
            setFieldError(emailInput, emailError, data.fieldErrors.email);
          }
          if (data.fieldErrors.termsAccepted) {
            setFieldError(termsCheckbox, termsError, data.fieldErrors.termsAccepted);
          }
          setSubmitting(false);
          return;
        }

        const errorMsg =
          (data && data.error) ||
          "Unable to submit your inquiry right now due to a server issue. Your details are preserved—please retry.";
        state.lastFailedPayload = payload;
        showSubmissionError(errorMsg);
        setSubmitting(false);
        return;
      }

      state.lastFailedPayload = null;
      state.clientRequestId = null;
      setSubmitting(false);
      showReceiptView(data);
    } catch (err) {
      const isTimeout = err && err.name === "AbortError";
      state.lastFailedPayload = payload;
      showSubmissionError(
        isTimeout
          ? "The request timed out on a slow connection. Your details are still here—click Retry Submission to send again."
          : "Network error while sending your inquiry. Your details are still here—click Retry Submission to try again."
      );
      setSubmitting(false);
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  // Trigger buttons across header and listing cards
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-inquiry-trigger]");
    if (!trigger) return;

    const intent = trigger.getAttribute("data-intent") || "callback";
    const property = {
      id: trigger.getAttribute("data-property-id") || "general",
      title: trigger.getAttribute("data-property-title") || "General MIHAN Property Inquiry",
      locality: trigger.getAttribute("data-property-locality") || "MIHAN, Nagpur",
      price: trigger.getAttribute("data-property-price") || "",
    };

    openModal({ triggerEl: trigger, intent, property });
  });

  toggleCallbackBtn.addEventListener("click", () => setIntent("callback"));
  toggleVisitBtn.addEventListener("click", () => setIntent("site_visit"));

  closeBtn.addEventListener("click", closeModal);
  receiptDoneBtn.addEventListener("click", closeModal);

  modalBackdrop.addEventListener("click", (event) => {
    if (event.target === modalBackdrop) {
      closeModal();
    }
  });

  // Keyboard accessibility: Escape dismissal & Tab focus trapping
  document.addEventListener("keydown", (event) => {
    if (!state.isOpen) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeModal();
      return;
    }

    if (event.key === "Tab") {
      const focusable = getFocusableElements();
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey) {
        if (document.activeElement === first || !modalDialog.contains(document.activeElement)) {
          event.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !modalDialog.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  // Live clear of inline validation errors as user edits
  fullNameInput.addEventListener("input", () => {
    if (fullNameInput.value.trim().length >= 2) {
      setFieldError(fullNameInput, fullNameError, "");
    }
  });

  mobileInput.addEventListener("input", () => {
    if (INDIAN_MOBILE_REGEX.test(mobileInput.value.replace(/[\s-]/g, ""))) {
      setFieldError(mobileInput, mobileError, "", mobileGroup);
    }
  });

  emailInput.addEventListener("input", () => {
    const val = emailInput.value.trim();
    if (!val || EMAIL_REGEX.test(val)) {
      setFieldError(emailInput, emailError, "");
    }
  });

  termsCheckbox.addEventListener("change", () => {
    if (termsCheckbox.checked) {
      setFieldError(termsCheckbox, termsError, "");
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (state.isSubmitting) return;

    const payload = validateForm();
    if (!payload) return;

    sendInquiryPayload(payload);
  });

  retrySubmissionBtn.addEventListener("click", () => {
    if (state.isSubmitting) return;
    const payload = validateForm();
    if (!payload) return;
    sendInquiryPayload(payload);
  });
})();

/**
 * MIHAN Property Desk — Inline Inquiry Form
 *
 * Owner Configuration:
 * Update `endpoint` below with your live HTTPS static form endpoint
 * (for example, your Formspree form URL or Web3Forms API URL).
 */
const INQUIRY_CONFIG = {
  endpoint: "https://formspree.io/f/mihan-property-desk",
  fallbackEmail: "desk@mihanpropertydesk.in",
};

(function initInquiryForm() {
  const form = document.getElementById("inquiry-form");
  if (!form) {
    return;
  }

  const submitBtn = document.getElementById("submit-btn");
  const successBanner = document.getElementById("form-success");
  const successMessage = document.getElementById("form-success-message");
  const anotherBtn = document.getElementById("another-inquiry-btn");
  const errorBanner = document.getElementById("form-error");
  const fallbackEmailLink = document.getElementById("fallback-email-link");
  const directEmailLink = document.getElementById("direct-email-link");
  const honeypotInput = document.getElementById("website");

  const fields = {
    fullName: document.getElementById("full-name"),
    contact: document.getElementById("contact"),
    inquiryType: document.getElementById("inquiry-type"),
    propertyType: document.getElementById("property-type"),
    budgetRange: document.getElementById("budget-range"),
    message: document.getElementById("message"),
  };

  let isSubmitting = false;

  // Keep the form action and direct email link synced with INQUIRY_CONFIG.
  form.setAttribute("action", INQUIRY_CONFIG.endpoint);
  if (directEmailLink) {
    directEmailLink.href = `mailto:${INQUIRY_CONFIG.fallbackEmail}`;
    directEmailLink.textContent = INQUIRY_CONFIG.fallbackEmail;
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
  }

  function isValidPhone(value) {
    const cleaned = value.replace(/[\s\-().]/g, "");
    return /^\+?\d{10,15}$/.test(cleaned);
  }

  function setFieldError(input, message) {
    const errorEl = document.getElementById(`${input.id}-error`);
    if (!errorEl) {
      return;
    }

    if (message) {
      input.setAttribute("aria-invalid", "true");
      input.setAttribute("aria-describedby", errorEl.id);
      errorEl.textContent = message;
      errorEl.hidden = false;
    } else {
      input.removeAttribute("aria-invalid");
      input.removeAttribute("aria-describedby");
      errorEl.textContent = "";
      errorEl.hidden = true;
    }
  }

  function validateField(key) {
    const input = fields[key];
    const value = input.value.trim();

    switch (key) {
      case "fullName":
        if (!value) {
          return "Please enter your full name.";
        }
        if (value.length < 2) {
          return "Please enter at least 2 characters for your name.";
        }
        return "";

      case "contact":
        if (!value) {
          return "Please enter a phone number or email address.";
        }
        if (!isValidEmail(value) && !isValidPhone(value)) {
          return "Enter a valid 10-digit phone number (e.g., +91 98230 00000) or email address (e.g., name@example.com).";
        }
        return "";

      case "inquiryType":
        return value ? "" : "Please select an inquiry type.";

      case "propertyType":
        return value ? "" : "Please select a property type.";

      case "budgetRange":
        return value ? "" : "Please select a budget range.";

      case "message":
        if (!value) {
          return "Please share a short message about your requirement.";
        }
        if (value.length < 10) {
          return "Please add a few more details (at least 10 characters) so our desk can assist you.";
        }
        return "";

      default:
        return "";
    }
  }

  function validateAllFields() {
    let firstInvalidInput = null;
    const keys = Object.keys(fields);

    for (const key of keys) {
      const errorMsg = validateField(key);
      setFieldError(fields[key], errorMsg);
      if (errorMsg && !firstInvalidInput) {
        firstInvalidInput = fields[key];
      }
    }

    return firstInvalidInput;
  }

  function getPayload() {
    return {
      full_name: fields.fullName.value.trim(),
      contact: fields.contact.value.trim(),
      inquiry_type: fields.inquiryType.value,
      property_type: fields.propertyType.value,
      budget_range: fields.budgetRange.value,
      message: fields.message.value.trim(),
      source: "MIHAN Property Desk Website",
    };
  }

  function buildMailtoUrl(payload) {
    const subject = `MIHAN Property Inquiry (${payload.inquiry_type} - ${payload.property_type})`;
    const bodyLines = [
      "Hello MIHAN Property Desk,",
      "",
      `Full Name: ${payload.full_name}`,
      `Phone or Email: ${payload.contact}`,
      `Inquiry Type: ${payload.inquiry_type}`,
      `Property Type: ${payload.property_type}`,
      `Budget Range: ${payload.budget_range}`,
      "",
      "Message:",
      payload.message,
    ];

    return `mailto:${INQUIRY_CONFIG.fallbackEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join("\n"))}`;
  }

  function setSubmittingState(submitting) {
    isSubmitting = submitting;
    submitBtn.disabled = submitting;
    submitBtn.setAttribute("aria-busy", submitting ? "true" : "false");
    submitBtn.textContent = submitting ? "Sending Inquiry..." : "Send Inquiry";
  }

  function showSuccess(payload) {
    errorBanner.hidden = true;
    form.hidden = true;
    successMessage.textContent = `Thank you, ${payload.full_name}. Your ${payload.inquiry_type.toLowerCase()} inquiry for a ${payload.property_type.toLowerCase()} (${payload.budget_range}) has been received by the MIHAN Property Desk. We respond within 1 business day.`;
    successBanner.hidden = false;
    successBanner.focus();
  }

  function showSubmissionError(payload) {
    fallbackEmailLink.href = buildMailtoUrl(payload);
    errorBanner.hidden = false;
  }

  // Clear field-level errors as the user corrects inputs.
  Object.keys(fields).forEach((key) => {
    const input = fields[key];
    const eventName = input.tagName === "SELECT" ? "change" : "input";
    input.addEventListener(eventName, () => {
      if (input.getAttribute("aria-invalid") === "true") {
        setFieldError(input, validateField(key));
      }
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    errorBanner.hidden = true;

    const firstInvalidInput = validateAllFields();
    if (firstInvalidInput) {
      firstInvalidInput.focus();
      return;
    }

    const payload = getPayload();

    // Silently short-circuit automated spam submissions.
    if (honeypotInput && honeypotInput.value.trim() !== "") {
      showSuccess(payload);
      return;
    }

    setSubmittingState(true);

    try {
      const response = await fetch(INQUIRY_CONFIG.endpoint, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      let responseData = null;
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        try {
          responseData = await response.json();
        } catch (_parseErr) {
          responseData = null;
        }
      }

      if (
        !response.ok ||
        (responseData && (responseData.ok === false || responseData.success === false))
      ) {
        throw new Error(`Form endpoint returned HTTP ${response.status}`);
      }

      showSuccess(payload);
    } catch (_error) {
      showSubmissionError(payload);
    } finally {
      setSubmittingState(false);
    }
  });

  anotherBtn.addEventListener("click", () => {
    form.reset();
    Object.values(fields).forEach((input) => setFieldError(input, ""));
    errorBanner.hidden = true;
    successBanner.hidden = true;
    form.hidden = false;
    setSubmittingState(false);
    fields.fullName.focus();
  });
})();

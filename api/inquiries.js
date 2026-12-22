const crypto = require("node:crypto");

const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const VALID_INTENTS = new Set(["callback", "site_visit"]);
const MAX_BODY_BYTES = 16 * 1024;
const DEFAULT_RATE_LIMIT_MAX = 5;
const DEFAULT_RATE_LIMIT_WINDOW_MS = 60 * 1000;

const CALLBACK_WINDOW_LABELS = {
  "today-4-6": "Today, 4:00 PM - 6:00 PM",
  "today-6-8": "Today, 6:00 PM - 8:00 PM",
  "tomorrow-10-12": "Tomorrow, 10:00 AM - 12:00 PM",
  "tomorrow-2-4": "Tomorrow, 2:00 PM - 4:00 PM",
};

function createRateLimiter({
  maxRequests = DEFAULT_RATE_LIMIT_MAX,
  windowMs = DEFAULT_RATE_LIMIT_WINDOW_MS,
  now = () => Date.now(),
} = {}) {
  const buckets = new Map();

  return {
    check(ip) {
      const currentTime = now();
      const windowStart = currentTime - windowMs;
      const timestamps = (buckets.get(ip) || []).filter((ts) => ts > windowStart);

      if (timestamps.length >= maxRequests) {
        const retryAfterSec = Math.max(
          1,
          Math.ceil((timestamps[0] + windowMs - currentTime) / 1000)
        );
        buckets.set(ip, timestamps);
        return { allowed: false, retryAfterSec };
      }

      timestamps.push(currentTime);
      buckets.set(ip, timestamps);
      return { allowed: true, retryAfterSec: 0 };
    },
    reset() {
      buckets.clear();
    },
  };
}

function generateReferenceId(date = new Date()) {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const token = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `MPD-${yyyy}${mm}${dd}-${token}`;
}

function getClientIp(req) {
  const forwarded = req.headers && req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return (req.socket && req.socket.remoteAddress) || "127.0.0.1";
}

function readJsonBody(req) {
  if (req.body && typeof req.body === "object") {
    return Promise.resolve(req.body);
  }
  if (typeof req.body === "string") {
    try {
      return Promise.resolve(JSON.parse(req.body));
    } catch {
      return Promise.reject(Object.assign(new Error("Invalid JSON payload."), { statusCode: 400 }));
    }
  }

  return new Promise((resolve, reject) => {
    let totalBytes = 0;
    const chunks = [];

    req.on("data", (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("Request payload too large."), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) {
        reject(Object.assign(new Error("Request body is required."), { statusCode: 400 }));
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error("Invalid JSON payload."), { statusCode: 400 }));
      }
    });

    req.on("error", () => {
      reject(Object.assign(new Error("Unable to read request body."), { statusCode: 400 }));
    });
  });
}

function validateInquiryPayload(payload) {
  const errors = {};

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { valid: false, errors: { _form: "Invalid inquiry payload." } };
  }

  const fullName = typeof payload.fullName === "string" ? payload.fullName.trim() : "";
  if (fullName.length < 2 || fullName.length > 120) {
    errors.fullName = "Please enter your full name (at least 2 characters).";
  }

  const rawMobile = typeof payload.mobile === "string" ? payload.mobile : "";
  const normalizedMobile = rawMobile.replace(/[\s-]/g, "");
  if (!INDIAN_MOBILE_REGEX.test(normalizedMobile)) {
    errors.mobile = "Enter a valid 10-digit Indian mobile number starting with 6-9.";
  }

  const email = typeof payload.email === "string" ? payload.email.trim() : "";
  if (email && !EMAIL_REGEX.test(email)) {
    errors.email = "Enter a valid email address or leave this field blank.";
  }

  const intent = typeof payload.intent === "string" ? payload.intent.trim() : "";
  if (!VALID_INTENTS.has(intent)) {
    errors.intent = "Select either Callback or Site Visit.";
  }

  const callbackWindow =
    typeof payload.callbackWindow === "string" ? payload.callbackWindow.trim() : "";
  if (!callbackWindow || callbackWindow.length > 100) {
    errors.callbackWindow = "Select a preferred callback window.";
  }

  const propertyTitle =
    typeof payload.propertyTitle === "string" ? payload.propertyTitle.trim() : "";
  if (!propertyTitle || propertyTitle.length > 200) {
    errors.propertyTitle = "Property context is required.";
  }

  const locality = typeof payload.locality === "string" ? payload.locality.trim() : "";
  if (!locality || locality.length > 120) {
    errors.locality = "Locality context is required.";
  }

  if (payload.termsAccepted !== true) {
    errors.termsAccepted = "Please agree to the Terms and Privacy Policy to continue.";
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  const callbackWindowLabel =
    CALLBACK_WINDOW_LABELS[callbackWindow] || callbackWindow;

  return {
    valid: true,
    data: {
      clientRequestId:
        typeof payload.clientRequestId === "string" && payload.clientRequestId.trim()
          ? payload.clientRequestId.trim().slice(0, 80)
          : null,
      propertyId:
        typeof payload.propertyId === "string" ? payload.propertyId.trim().slice(0, 80) : "general",
      propertyTitle,
      locality,
      propertyPrice:
        typeof payload.propertyPrice === "string" ? payload.propertyPrice.trim().slice(0, 40) : "",
      intent,
      fullName,
      mobile: `+91${normalizedMobile}`,
      email: email || null,
      callbackWindow,
      callbackWindowLabel,
      whatsappConsent: Boolean(payload.whatsappConsent),
      termsAccepted: true,
    },
  };
}

function sendJson(res, statusCode, body, extraHeaders = {}) {
  const json = JSON.stringify(body);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end(json);
}

async function forwardLeadToWebhook(leadRecord, { webhookUrl, webhookSecret, fetchImpl }) {
  if (!webhookUrl) {
    return { forwarded: false };
  }

  const headers = {
    "Content-Type": "application/json",
    "X-Inquiry-Reference": leadRecord.referenceId,
  };

  if (webhookSecret) {
    headers["X-Webhook-Secret"] = webhookSecret;
  }

  const response = await fetchImpl(webhookUrl, {
    method: "POST",
    headers,
    body: JSON.stringify(leadRecord),
  });

  if (!response.ok) {
    const error = new Error(`Upstream webhook responded with status ${response.status}`);
    error.statusCode = 502;
    throw error;
  }

  return { forwarded: true };
}

function createInquiryHandler(options = {}) {
  const rateLimiter =
    options.rateLimiter ||
    createRateLimiter({
      maxRequests: Number(process.env.INQUIRY_RATE_LIMIT_MAX) || DEFAULT_RATE_LIMIT_MAX,
      windowMs: Number(process.env.INQUIRY_RATE_LIMIT_WINDOW_MS) || DEFAULT_RATE_LIMIT_WINDOW_MS,
    });
  const idempotencyStore = options.idempotencyStore || new Map();
  const leadsStore = options.leadsStore || [];
  const fetchImpl = options.fetchImpl || globalThis.fetch;

  async function handler(req, res) {
    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        Allow: "POST, OPTIONS",
      });
      res.end();
      return;
    }

    if (req.method !== "POST") {
      sendJson(res, 405, { error: "Method not allowed. Use POST." }, { Allow: "POST, OPTIONS" });
      return;
    }

    const clientIp = getClientIp(req);
    const rateResult = rateLimiter.check(clientIp);
    if (!rateResult.allowed) {
      sendJson(
        res,
        429,
        {
          error: "Too many inquiry requests. Please wait a moment before trying again.",
          retryAfterSec: rateResult.retryAfterSec,
        },
        { "Retry-After": String(rateResult.retryAfterSec) }
      );
      return;
    }

    let payload;
    try {
      payload = await readJsonBody(req);
    } catch (err) {
      sendJson(res, err.statusCode || 400, { error: err.message || "Invalid request." });
      return;
    }

    // Honeypot spam protection: bots filling hidden fields are blocked
    const honeypotValue =
      typeof payload.companyWebsite === "string" ? payload.companyWebsite.trim() : "";
    if (honeypotValue.length > 0) {
      sendJson(res, 400, { error: "Submission rejected by spam protection." });
      return;
    }

    const validation = validateInquiryPayload(payload);
    if (!validation.valid) {
      sendJson(res, 400, {
        error: "Please correct the highlighted fields and try again.",
        fieldErrors: validation.errors,
      });
      return;
    }

    const sanitized = validation.data;
    const idempotencyKey =
      sanitized.clientRequestId ||
      (req.headers && typeof req.headers["x-idempotency-key"] === "string"
        ? req.headers["x-idempotency-key"].trim()
        : null);

    // Deduplicate retried submissions so no duplicate lead records are created
    if (idempotencyKey && idempotencyStore.has(idempotencyKey)) {
      const existingReceipt = idempotencyStore.get(idempotencyKey);
      sendJson(res, 200, { ...existingReceipt, deduplicated: true });
      return;
    }

    const submittedAt = new Date().toISOString();
    const referenceId = generateReferenceId();
    const leadRecord = {
      referenceId,
      submittedAt,
      expectedCallbackTime: "Within 15 minutes",
      ...sanitized,
    };

    const webhookUrl =
      options.webhookUrl !== undefined ? options.webhookUrl : process.env.LEAD_WEBHOOK_URL;
    const webhookSecret =
      options.webhookSecret !== undefined
        ? options.webhookSecret
        : process.env.LEAD_WEBHOOK_SECRET;

    try {
      await forwardLeadToWebhook(leadRecord, {
        webhookUrl,
        webhookSecret,
        fetchImpl,
      });
    } catch (err) {
      sendJson(res, 502, {
        error:
          "We could not reach the MIHAN Property Desk inbox right now. Your details are saved—please retry.",
      });
      return;
    }

    leadsStore.push(leadRecord);

    const receipt = {
      referenceId: leadRecord.referenceId,
      submittedAt: leadRecord.submittedAt,
      expectedCallbackTime: leadRecord.expectedCallbackTime,
      propertyTitle: leadRecord.propertyTitle,
      locality: leadRecord.locality,
      propertyPrice: leadRecord.propertyPrice,
      intent: leadRecord.intent,
      callbackWindow: leadRecord.callbackWindowLabel,
      whatsappConsent: leadRecord.whatsappConsent,
    };

    if (idempotencyKey) {
      idempotencyStore.set(idempotencyKey, receipt);
    }

    sendJson(res, 201, receipt);
  }

  handler.leadsStore = leadsStore;
  handler.idempotencyStore = idempotencyStore;
  handler.rateLimiter = rateLimiter;
  return handler;
}

const defaultHandler = createInquiryHandler();

module.exports = defaultHandler;
module.exports.createInquiryHandler = createInquiryHandler;
module.exports.createRateLimiter = createRateLimiter;
module.exports.validateInquiryPayload = validateInquiryPayload;

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createServer } = require("../server");
const { createRateLimiter } = require("../api/inquiries");

function makeValidPayload(overrides = {}) {
  return {
    clientRequestId: `req-${Math.random().toString(36).slice(2)}`,
    propertyId: "mihan-sez-2bhk",
    propertyTitle: "2 BHK Residence near MIHAN SEZ Gate",
    locality: "MIHAN, Nagpur",
    propertyPrice: "₹54 Lakh",
    intent: "callback",
    fullName: "Aarav Deshmukh",
    mobile: "98230 14520",
    email: "aarav.deshmukh@example.com",
    callbackWindow: "today-4-6",
    whatsappConsent: true,
    termsAccepted: true,
    companyWebsite: "",
    ...overrides,
  };
}

async function startTestServer(inquiryOptions = {}) {
  const server = createServer({ inquiryOptions });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  return {
    server,
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test("accepts valid callback and site_visit inquiries and returns unique reference IDs", async () => {
  const { server, baseUrl, close } = await startTestServer();
  try {
    const res1 = await fetch(`${baseUrl}/api/inquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(makeValidPayload({ intent: "callback", whatsappConsent: true })),
    });
    assert.equal(res1.status, 201);
    const body1 = await res1.json();
    assert.match(body1.referenceId, /^MPD-\d{8}-[A-F0-9]{6}$/);
    assert.equal(body1.propertyTitle, "2 BHK Residence near MIHAN SEZ Gate");
    assert.equal(body1.locality, "MIHAN, Nagpur");
    assert.equal(body1.intent, "callback");
    assert.equal(body1.callbackWindow, "Today, 4:00 PM - 6:00 PM");
    assert.equal(body1.whatsappConsent, true);
    assert.ok(body1.submittedAt);

    const res2 = await fetch(`${baseUrl}/api/inquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        makeValidPayload({
          intent: "site_visit",
          email: "",
          whatsappConsent: false,
          callbackWindow: "tomorrow-10-12",
        })
      ),
    });
    assert.equal(res2.status, 201);
    const body2 = await res2.json();
    assert.notEqual(body2.referenceId, body1.referenceId);
    assert.equal(body2.intent, "site_visit");
    assert.equal(body2.whatsappConsent, false);
    assert.equal(body2.callbackWindow, "Tomorrow, 10:00 AM - 12:00 PM");
    assert.equal(server.inquiryHandler.leadsStore.length, 2);
  } finally {
    await close();
  }
});

test("rejects empty name, invalid 10-digit mobile, invalid email, and unchecked terms", async () => {
  const { baseUrl, close } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/inquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        makeValidPayload({
          fullName: "   ",
          mobile: "12345",
          email: "not-an-email",
          termsAccepted: false,
        })
      ),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.ok(body.fieldErrors.fullName);
    assert.ok(body.fieldErrors.mobile);
    assert.ok(body.fieldErrors.email);
    assert.ok(body.fieldErrors.termsAccepted);
  } finally {
    await close();
  }
});

test("blocks automated spam submissions when honeypot field is filled", async () => {
  const { server, baseUrl, close } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/inquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(makeValidPayload({ companyWebsite: "https://spam.example" })),
    });
    assert.equal(res.status, 400);
    assert.equal(server.inquiryHandler.leadsStore.length, 0);
  } finally {
    await close();
  }
});

test("enforces per-IP rate limiting with 429 and Retry-After header", async () => {
  const rateLimiter = createRateLimiter({ maxRequests: 2, windowMs: 60000 });
  const { baseUrl, close } = await startTestServer({ rateLimiter });
  try {
    const res1 = await fetch(`${baseUrl}/api/inquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(makeValidPayload()),
    });
    assert.equal(res1.status, 201);

    const res2 = await fetch(`${baseUrl}/api/inquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(makeValidPayload()),
    });
    assert.equal(res2.status, 201);

    const res3 = await fetch(`${baseUrl}/api/inquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(makeValidPayload()),
    });
    assert.equal(res3.status, 429);
    assert.ok(Number(res3.headers.get("retry-after")) >= 1);
  } finally {
    await close();
  }
});

test("deduplicates retried submissions with the same clientRequestId without creating duplicate leads", async () => {
  const forwardedCalls = [];
  const fakeFetch = async (url, init) => {
    forwardedCalls.push({ url, headers: init.headers, body: JSON.parse(init.body) });
    return { ok: true, status: 200 };
  };

  const { server, baseUrl, close } = await startTestServer({
    webhookUrl: "https://inbox.example/webhook",
    webhookSecret: "server-only-secret-token",
    fetchImpl: fakeFetch,
  });

  try {
    const payload = makeValidPayload({ clientRequestId: "retry-safe-id-123" });

    const res1 = await fetch(`${baseUrl}/api/inquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    assert.equal(res1.status, 201);
    const body1 = await res1.json();

    const res2 = await fetch(`${baseUrl}/api/inquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    assert.equal(res2.status, 200);
    const body2 = await res2.json();

    assert.equal(body2.referenceId, body1.referenceId);
    assert.equal(body2.deduplicated, true);
    assert.equal(server.inquiryHandler.leadsStore.length, 1);
    assert.equal(forwardedCalls.length, 1);
    assert.equal(forwardedCalls[0].headers["X-Webhook-Secret"], "server-only-secret-token");
    assert.equal(forwardedCalls[0].body.mobile, "+919823014520");
    assert.equal(forwardedCalls[0].body.whatsappConsent, true);
  } finally {
    await close();
  }
});

test("returns 502 when upstream webhook fails and succeeds on retry without duplicating records", async () => {
  let attempt = 0;
  const fakeFetch = async () => {
    attempt += 1;
    if (attempt === 1) {
      return { ok: false, status: 500 };
    }
    return { ok: true, status: 200 };
  };

  const { server, baseUrl, close } = await startTestServer({
    webhookUrl: "https://inbox.example/webhook",
    fetchImpl: fakeFetch,
  });

  try {
    const payload = makeValidPayload({ clientRequestId: "retry-after-502-id" });

    const res1 = await fetch(`${baseUrl}/api/inquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    assert.equal(res1.status, 502);
    assert.equal(server.inquiryHandler.leadsStore.length, 0);

    const res2 = await fetch(`${baseUrl}/api/inquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    assert.equal(res2.status, 201);
    assert.equal(server.inquiryHandler.leadsStore.length, 1);
  } finally {
    await close();
  }
});

test("client files never expose webhook secret keys or private credentials", () => {
  const rootDir = path.join(__dirname, "..");
  const indexHtml = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
  const appJs = fs.readFileSync(path.join(rootDir, "app.js"), "utf8");

  for (const content of [indexHtml, appJs]) {
    assert.doesNotMatch(content, /LEAD_WEBHOOK_SECRET|LEAD_WEBHOOK_URL|X-Webhook-Secret/i);
  }
});

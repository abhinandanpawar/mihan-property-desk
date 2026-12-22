const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { createInquiryHandler } = require("./api/inquiries");

const STATIC_FILES = {
  "/": { file: "index.html", contentType: "text/html; charset=utf-8" },
  "/index.html": { file: "index.html", contentType: "text/html; charset=utf-8" },
  "/styles.css": { file: "styles.css", contentType: "text/css; charset=utf-8" },
  "/app.js": { file: "app.js", contentType: "application/javascript; charset=utf-8" },
};

function createServer(options = {}) {
  const rootDir = options.rootDir || __dirname;
  const inquiryHandler = options.inquiryHandler || createInquiryHandler(options.inquiryOptions);

  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const pathname = reqUrl.pathname;

    if (pathname === "/api/inquiries") {
      inquiryHandler(req, res);
      return;
    }

    const staticEntry = STATIC_FILES[pathname];
    if (staticEntry && (req.method === "GET" || req.method === "HEAD")) {
      const filePath = path.join(rootDir, staticEntry.file);
      fs.readFile(filePath, (err, data) => {
        if (err) {
          res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
          res.end("Failed to load asset.");
          return;
        }
        res.writeHead(200, {
          "Content-Type": staticEntry.contentType,
          "Cache-Control": "no-cache",
        });
        if (req.method === "HEAD") {
          res.end();
        } else {
          res.end(data);
        }
      });
      return;
    }

    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
  });

  server.inquiryHandler = inquiryHandler;
  return server;
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  const host = process.env.HOST || "127.0.0.1";
  const server = createServer();
  server.listen(port, host, () => {
    console.log(`MIHAN Property Desk server running at http://${host}:${port}`);
  });
}

module.exports = { createServer };

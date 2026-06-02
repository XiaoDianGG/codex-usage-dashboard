#!/usr/bin/env node
"use strict";

const fs = require("fs");
const http = require("http");
const path = require("path");
const { collectUsage, readConfig, writeConfig, CACHE_PATH, CONFIG_PATH, PROJECT_ROOT } = require("./collect-usage");

const WEB_ROOT = path.join(PROJECT_ROOT, "web");
const DATA_ROOT = path.join(PROJECT_ROOT, "data");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".png": "image/png"
};

let lastCollectError = null;
let collecting = null;
let refreshTimer = null;
let runtimeConfig = readConfig();

function isInitialized() {
  return fs.existsSync(CACHE_PATH);
}

function send(res, statusCode, body, contentType = "text/plain; charset=utf-8") {
  res.writeHead(statusCode, {
    "Content-Type": contentType,
    "Cache-Control": "no-store, no-cache, must-revalidate",
    Pragma: "no-cache",
    Expires: "0"
  });
  res.end(body);
}

function safeJoin(root, requestPath) {
  const resolvedRoot = path.resolve(root);
  const fullPath = path.resolve(resolvedRoot, String(requestPath || ""));
  const relativePath = path.relative(resolvedRoot, fullPath);
  if (!relativePath || relativePath === ".") {
    return fullPath;
  }
  if (path.isAbsolute(relativePath) || relativePath.startsWith("..") || relativePath.split(path.sep).includes("..")) {
    return null;
  }
  return fullPath;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1024 * 128) {
        reject(new Error("Request body too large"));
        req.destroy();
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function scheduleRefresh() {
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }
  const refreshMs = Math.max(1, Number(runtimeConfig.refreshMinutes) || 1) * 60 * 1000;
  refreshTimer = setInterval(() => {
    if (!isInitialized()) {
      return;
    }
    runCollect().catch((error) => {
      console.error("Usage refresh failed:", error && error.message ? error.message : error);
    });
  }, refreshMs);
  return refreshMs;
}

function readCachePayload() {
  if (!fs.existsSync(CACHE_PATH)) {
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(CACHE_PATH, "utf8"));
  } catch {
    return null;
  }
}

function cacheAgeMs(payload) {
  const generatedAt = payload && payload.generatedAt ? Date.parse(payload.generatedAt) : NaN;
  if (!Number.isFinite(generatedAt)) {
    return Number.POSITIVE_INFINITY;
  }
  return Math.max(0, Date.now() - generatedAt);
}

function cacheIsStale(payload) {
  const refreshMs = Math.max(1, Number(runtimeConfig.refreshMinutes) || 1) * 60 * 1000;
  return !payload || cacheAgeMs(payload) >= refreshMs;
}

function collectState() {
  const payload = readCachePayload();
  return {
    refreshMinutes: Math.max(1, Number(runtimeConfig.refreshMinutes) || 1),
    officialProfileEnabled: !runtimeConfig.officialProfile || runtimeConfig.officialProfile.enabled !== false,
    snapshotRetentionDays: Math.max(0, Number(runtimeConfig.snapshotRetentionDays) || 0),
    initialized: isInitialized(),
    generatedAt: payload ? payload.generatedAt || null : null,
    cacheAgeMs: payload ? cacheAgeMs(payload) : null,
    cacheStale: cacheIsStale(payload)
  };
}

async function runCollect() {
  if (!collecting) {
    collecting = collectUsage()
      .then((payload) => {
        lastCollectError = null;
        return payload;
      })
      .catch((error) => {
        lastCollectError = error;
        throw error;
      })
      .finally(() => {
        collecting = null;
      });
  }
  return collecting;
}

async function getDataPayload(options = {}) {
  const forceCollect = Boolean(options.forceCollect);
  if (!isInitialized()) {
    const error = new Error("Dashboard not initialized");
    error.code = "NOT_INITIALIZED";
    throw error;
  }
  const cached = readCachePayload();
  if (!forceCollect && cached && !cacheIsStale(cached)) {
    return cached;
  }
  return runCollect();
}

function serveFile(res, filePath) {
  if (!filePath || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    send(res, 404, "Not found");
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  send(res, 200, fs.readFileSync(filePath), MIME_TYPES[ext] || "application/octet-stream");
}

async function handleRequest(req, res) {
  const url = new URL(req.url, "http://127.0.0.1");

  if (url.pathname === "/api/refresh") {
    if (!isInitialized()) {
      send(res, 409, JSON.stringify({ ok: false, code: "NOT_INITIALIZED", error: "Dashboard not initialized" }, null, 2), MIME_TYPES[".json"]);
      return;
    }
    try {
      const payload = await runCollect();
      send(res, 200, JSON.stringify({ ok: true, generatedAt: payload.generatedAt }, null, 2), MIME_TYPES[".json"]);
    } catch (error) {
      send(res, 500, JSON.stringify({ ok: false, error: String(error && error.message ? error.message : error) }, null, 2), MIME_TYPES[".json"]);
    }
    return;
  }

  if (url.pathname === "/api/data") {
    try {
      const payload = await getDataPayload({
        forceCollect: url.searchParams.get("force") === "1"
      });
      send(res, 200, JSON.stringify(payload, null, 2), MIME_TYPES[".json"]);
    } catch (error) {
      if (error && error.code === "NOT_INITIALIZED") {
        send(res, 409, JSON.stringify({ ok: false, code: "NOT_INITIALIZED", error: "Dashboard not initialized" }, null, 2), MIME_TYPES[".json"]);
        return;
      }
      send(res, 500, JSON.stringify({ ok: false, error: String(error && error.message ? error.message : error) }, null, 2), MIME_TYPES[".json"]);
    }
    return;
  }

  if (url.pathname === "/api/initialize") {
    if (req.method !== "POST") {
      send(res, 405, JSON.stringify({ ok: false, error: "Method not allowed" }, null, 2), MIME_TYPES[".json"]);
      return;
    }
    try {
      const payload = await runCollect();
      send(res, 200, JSON.stringify({
        ok: true,
        initialized: true,
        generatedAt: payload.generatedAt
      }, null, 2), MIME_TYPES[".json"]);
    } catch (error) {
      send(res, 500, JSON.stringify({ ok: false, error: String(error && error.message ? error.message : error) }, null, 2), MIME_TYPES[".json"]);
    }
    return;
  }

  if (url.pathname === "/api/settings") {
    if (req.method === "GET") {
      send(res, 200, JSON.stringify({
        ok: true,
        configPath: CONFIG_PATH,
        ...collectState()
      }, null, 2), MIME_TYPES[".json"]);
      return;
    }
    if (req.method !== "POST") {
      send(res, 405, JSON.stringify({ ok: false, error: "Method not allowed" }, null, 2), MIME_TYPES[".json"]);
      return;
    }
    try {
      const rawBody = await readBody(req);
      const body = rawBody ? JSON.parse(rawBody) : {};
      runtimeConfig = writeConfig({
        refreshMinutes: body.refreshMinutes,
        officialProfileEnabled: body.officialProfileEnabled,
        snapshotRetentionDays: body.snapshotRetentionDays
      });
      const refreshMs = scheduleRefresh();
      send(res, 200, JSON.stringify({
        ok: true,
        refreshMinutes: runtimeConfig.refreshMinutes,
        officialProfileEnabled: !runtimeConfig.officialProfile || runtimeConfig.officialProfile.enabled !== false,
        snapshotRetentionDays: Math.max(0, Number(runtimeConfig.snapshotRetentionDays) || 0),
        refreshMs
      }, null, 2), MIME_TYPES[".json"]);
    } catch (error) {
      send(res, 400, JSON.stringify({ ok: false, error: String(error && error.message ? error.message : error) }, null, 2), MIME_TYPES[".json"]);
    }
    return;
  }

  if (url.pathname === "/api/status") {
    send(res, 200, JSON.stringify({
      ok: !lastCollectError,
      cachePath: CACHE_PATH,
      configPath: CONFIG_PATH,
      error: lastCollectError ? String(lastCollectError.message || lastCollectError) : null,
      ...collectState()
    }, null, 2), MIME_TYPES[".json"]);
    return;
  }

  if (url.pathname.startsWith("/data/")) {
    serveFile(res, safeJoin(DATA_ROOT, url.pathname.replace(/^\/data\//, "")));
    return;
  }

  const requestPath = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
  serveFile(res, safeJoin(WEB_ROOT, requestPath));
}

async function main() {
  runtimeConfig = readConfig();
  const refreshMs = scheduleRefresh();

  const host = (runtimeConfig.server && runtimeConfig.server.host) || "127.0.0.1";
  const port = Number(runtimeConfig.server && runtimeConfig.server.port) || 8765;
  const server = http.createServer((req, res) => {
    handleRequest(req, res).catch((error) => {
      send(res, 500, String(error && error.stack ? error.stack : error));
    });
  });
  server.listen(port, host, () => {
    console.log(`Codex usage dashboard: http://${host}:${port}`);
    console.log(`Refresh interval: ${Math.round(refreshMs / 60000)} minutes`);
  });
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error && error.stack ? error.stack : String(error));
    process.exit(1);
  });
}

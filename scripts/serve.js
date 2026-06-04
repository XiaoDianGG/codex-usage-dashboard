#!/usr/bin/env node
"use strict";

const fs = require("fs");
const http = require("http");
const path = require("path");
const {
  collectUsage,
  readConfig,
  writeConfig,
  loadHistoryArchiveStatus,
  loadHistorySnapshotSummary,
  pruneHistorySnapshotsByRetention,
  vacuumHistoryArchive,
  clearHistoryArchive,
  CACHE_PATH,
  CONFIG_PATH,
  PROJECT_ROOT
} = require("./collect-usage");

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

function send(res, statusCode, body, contentType = "text/plain; charset=utf-8", extraHeaders = {}) {
  res.writeHead(statusCode, {
    "Content-Type": contentType,
    "Cache-Control": "no-store, no-cache, must-revalidate",
    Pragma: "no-cache",
    Expires: "0",
    ...extraHeaders
  });
  res.end(body);
}

function buildAttachmentName(prefix, extension) {
  const stamp = new Date().toISOString().replace(/[:]/g, "-").replace(/\.\d{3}Z$/, "Z");
  return `${prefix}-${stamp}.${extension}`;
}

function csvCell(value) {
  const text = value == null ? "" : String(value);
  if (!/[",\n]/.test(text)) {
    return text;
  }
  return `"${text.replace(/"/g, "\"\"")}"`;
}

function toCsv(rows, columns) {
  const header = columns.map((column) => csvCell(column.header)).join(",");
  const body = rows.map((row) => columns.map((column) => csvCell(column.value(row))).join(","));
  return [header, ...body].join("\n");
}

function parseDateOnly(value, mode) {
  const text = String(value || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return null;
  }
  return new Date(`${text}T${mode === "end" ? "23:59:59.999" : "00:00:00.000"}Z`);
}

function filterHistoryRowsByRange(rows, fromValue, toValue) {
  const from = fromValue ? parseDateOnly(fromValue, "start") : null;
  const to = toValue ? parseDateOnly(toValue, "end") : null;
  if (!fromValue && !toValue) {
    return rows;
  }
  return rows.filter((row) => {
    const stamp = row && row.bucketStart ? Date.parse(row.bucketStart) : Date.parse(row && row.generatedAt ? row.generatedAt : "");
    if (!Number.isFinite(stamp)) {
      return false;
    }
    if (from && stamp < from.getTime()) {
      return false;
    }
    if (to && stamp > to.getTime()) {
      return false;
    }
    return true;
  });
}

function resolveTrendScope(payload, selection) {
  const merged = payload && payload.merged ? payload.merged : {};
  const scopes = merged.trendScopes || {};
  if (!selection || !selection.trendScopeType || selection.trendScopeType === "all" || !selection.trendScopeId) {
    return null;
  }
  if (selection.trendScopeType === "model") {
    return scopes.models && scopes.models[selection.trendScopeId] ? scopes.models[selection.trendScopeId] : null;
  }
  if (selection.trendScopeType === "project") {
    return scopes.projects && scopes.projects[selection.trendScopeId] ? scopes.projects[selection.trendScopeId] : null;
  }
  return null;
}

function resolveToolScope(payload, selection) {
  const scopes = payload && payload.merged && payload.merged.toolUsage && payload.merged.toolUsage.scopes
    ? payload.merged.toolUsage.scopes
    : {};
  if (!selection || !selection.toolScopeId) {
    return null;
  }
  return scopes[selection.toolScopeId] || null;
}

function filterScopedSessions(rows, type, id) {
  const list = Array.isArray(rows) ? rows : [];
  if (!type || !id) {
    return list;
  }
  if (type === "model") {
    return list.filter((row) => row && row.modelId === id);
  }
  if (type === "project") {
    return list.filter((row) => row && row.projectId === id);
  }
  return list;
}

function resolveScopeCollection(payload, type) {
  const merged = payload && payload.merged ? payload.merged : {};
  const scopes = merged.trendScopes || {};
  if (type === "model") {
    return {
      summary: merged.models || null,
      entries: scopes.models || {}
    };
  }
  if (type === "project") {
    return {
      summary: merged.projects || null,
      entries: scopes.projects || {}
    };
  }
  return {
    summary: null,
    entries: {}
  };
}

function buildScopeExport(payload, type, id) {
  const { summary, entries } = resolveScopeCollection(payload, type);
  const selectedEntry = id ? entries[id] || null : null;
  const scopeSessions = selectedEntry
    ? filterScopedSessions(payload && payload.merged && payload.merged.topSessions, type, id).slice(0, 12)
    : [];
  return {
    exportedAt: new Date().toISOString(),
    type,
    selection: {
      id: selectedEntry ? selectedEntry.id : null,
      label: selectedEntry ? selectedEntry.label : null
    },
    generatedAt: payload.generatedAt || null,
    source: payload.source || {},
    summary,
    scope: selectedEntry,
    coverageTrend: selectedEntry && selectedEntry.coverageTrend ? selectedEntry.coverageTrend : null,
    cacheEfficiency: selectedEntry && selectedEntry.cacheEfficiency ? selectedEntry.cacheEfficiency : null,
    volatilityTrend: selectedEntry && selectedEntry.volatility ? selectedEntry.volatility : null,
    topSessions: scopeSessions,
    rows: summary && Array.isArray(summary.rows) ? summary.rows : []
  };
}

function buildCurrentViewExport(payload, selection) {
  const merged = payload && payload.merged ? payload.merged : {};
  const trendScope = resolveTrendScope(payload, selection);
  const toolScope = resolveToolScope(payload, selection);
  const granularity = selection && selection.granularity ? selection.granularity : "day";
  const trendRows = trendScope
    ? (((trendScope.metrics || {}).total || {})[granularity] || [])
    : ((((merged.trend || {}).metrics || {}).total || {})[granularity] || []);
  return {
    exportedAt: new Date().toISOString(),
    selection: {
      granularity,
      trendScopeType: selection && selection.trendScopeType ? selection.trendScopeType : "all",
      trendScopeId: selection && selection.trendScopeId ? selection.trendScopeId : null,
      toolScopeId: selection && selection.toolScopeId ? selection.toolScopeId : null
    },
    generatedAt: payload.generatedAt || null,
    source: payload.source || {},
    official: {
      profile: payload.official && payload.official.profile ? payload.official.profile : null,
      usage: payload.official && payload.official.usage ? payload.official.usage : null,
      monthly: payload.official && payload.official.monthly ? payload.official.monthly : null
    },
    merged: {
      summary: merged.summary || null,
      totals: merged.totals || null,
      todayToken: merged.todayToken || null,
      quota: merged.quota || null,
      monthly: merged.monthly || null,
      trend: {
        granularity,
        scope: trendScope ? {
          type: selection.trendScopeType,
          id: selection.trendScopeId,
          label: trendScope.label || selection.trendScopeId,
          source: trendScope.source || null
        } : null,
        rows: trendRows
      },
      toolUsage: toolScope ? {
        scope: {
          id: selection.toolScopeId,
          label: toolScope.label || selection.toolScopeId,
          source: toolScope.source || null
        },
        entry: toolScope
      } : {
        scope: null,
        entry: merged.toolUsage || null
      },
      coverageTrend: trendScope && trendScope.coverageTrend ? trendScope.coverageTrend : (merged.coverageTrend || null),
      volatilityTrend: trendScope && trendScope.volatility ? trendScope.volatility : (merged.volatilityTrend || null),
      topSessions: filterScopedSessions(merged.topSessions, selection && selection.trendScopeType, selection && selection.trendScopeId),
      cacheEfficiency: trendScope && trendScope.cacheEfficiency ? trendScope.cacheEfficiency : (merged.cacheEfficiency || null)
    }
  };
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

  if (url.pathname === "/api/export/current.json") {
    try {
      const payload = await getDataPayload({
        forceCollect: url.searchParams.get("force") === "1"
      });
      send(
        res,
        200,
        JSON.stringify(payload, null, 2),
        MIME_TYPES[".json"],
        {
          "Content-Disposition": `attachment; filename="${buildAttachmentName("codex-usage-current", "json")}"`
        }
      );
    } catch (error) {
      if (error && error.code === "NOT_INITIALIZED") {
        send(res, 409, JSON.stringify({ ok: false, code: "NOT_INITIALIZED", error: "Dashboard not initialized" }, null, 2), MIME_TYPES[".json"]);
        return;
      }
      send(res, 500, JSON.stringify({ ok: false, error: String(error && error.message ? error.message : error) }, null, 2), MIME_TYPES[".json"]);
    }
    return;
  }

  if (url.pathname === "/api/export/view.json") {
    try {
      const payload = await getDataPayload({
        forceCollect: url.searchParams.get("force") === "1"
      });
      const selection = {
        granularity: url.searchParams.get("granularity") || "day",
        trendScopeType: url.searchParams.get("trendScopeType") || "all",
        trendScopeId: url.searchParams.get("trendScopeId") || null,
        toolScopeId: url.searchParams.get("toolScopeId") || null
      };
      send(
        res,
        200,
        JSON.stringify(buildCurrentViewExport(payload, selection), null, 2),
        MIME_TYPES[".json"],
        {
          "Content-Disposition": `attachment; filename="${buildAttachmentName("codex-usage-view", "json")}"`
        }
      );
    } catch (error) {
      if (error && error.code === "NOT_INITIALIZED") {
        send(res, 409, JSON.stringify({ ok: false, code: "NOT_INITIALIZED", error: "Dashboard not initialized" }, null, 2), MIME_TYPES[".json"]);
        return;
      }
      send(res, 500, JSON.stringify({ ok: false, error: String(error && error.message ? error.message : error) }, null, 2), MIME_TYPES[".json"]);
    }
    return;
  }

  if (url.pathname === "/api/export/models.json" || url.pathname === "/api/export/projects.json") {
    try {
      const payload = await getDataPayload({
        forceCollect: url.searchParams.get("force") === "1"
      });
      const type = url.pathname.includes("/models.") ? "model" : "project";
      const id = url.searchParams.get("id") || null;
      send(
        res,
        200,
        JSON.stringify(buildScopeExport(payload, type, id), null, 2),
        MIME_TYPES[".json"],
        {
          "Content-Disposition": `attachment; filename="${buildAttachmentName(type === "model" ? "codex-usage-models" : "codex-usage-projects", "json")}"`
        }
      );
    } catch (error) {
      if (error && error.code === "NOT_INITIALIZED") {
        send(res, 409, JSON.stringify({ ok: false, code: "NOT_INITIALIZED", error: "Dashboard not initialized" }, null, 2), MIME_TYPES[".json"]);
        return;
      }
      send(res, 500, JSON.stringify({ ok: false, error: String(error && error.message ? error.message : error) }, null, 2), MIME_TYPES[".json"]);
    }
    return;
  }

  if (url.pathname === "/api/export/history.csv") {
    const limit = Math.max(1, Math.min(5000, Number(url.searchParams.get("limit")) || 500));
    const rows = filterHistoryRowsByRange(
      loadHistorySnapshotSummary(limit),
      url.searchParams.get("from"),
      url.searchParams.get("to")
    );
    const csv = toCsv(rows, [
      { header: "bucket_start", value: (row) => row.bucketStart },
      { header: "generated_at", value: (row) => row.generatedAt },
      { header: "recorded_at", value: (row) => row.recordedAt },
      { header: "official_ok", value: (row) => row.officialOk ? 1 : 0 },
      { header: "official_fetched_at", value: (row) => row.officialFetchedAt },
      { header: "today_tokens", value: (row) => row.todayTokens },
      { header: "last7_tokens", value: (row) => row.last7Tokens },
      { header: "month_tokens", value: (row) => row.monthTokens },
      { header: "all_time_tokens", value: (row) => row.allTimeTokens }
    ]);
    send(
      res,
      200,
      `${csv}\n`,
      "text/csv; charset=utf-8",
      {
        "Content-Disposition": `attachment; filename="${buildAttachmentName("codex-usage-history", "csv")}"`
      }
    );
    return;
  }

  if (url.pathname === "/api/export/archive-summary.json") {
    const summary = loadHistoryArchiveStatus();
    send(
      res,
      200,
      JSON.stringify({
        exportedAt: new Date().toISOString(),
        retentionDays: Math.max(0, Number(runtimeConfig.snapshotRetentionDays) || 0),
        summary
      }, null, 2),
      MIME_TYPES[".json"],
      {
        "Content-Disposition": `attachment; filename="${buildAttachmentName("codex-usage-archive-summary", "json")}"`
      }
    );
    return;
  }

  if (url.pathname === "/api/export/history.json") {
    const limit = Math.max(1, Math.min(5000, Number(url.searchParams.get("limit")) || 500));
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const rows = filterHistoryRowsByRange(loadHistorySnapshotSummary(limit), from, to);
    send(
      res,
      200,
      JSON.stringify({
        exportedAt: new Date().toISOString(),
        retentionDays: Math.max(0, Number(runtimeConfig.snapshotRetentionDays) || 0),
        limit,
        range: {
          from: from || null,
          to: to || null
        },
        rows
      }, null, 2),
      MIME_TYPES[".json"],
      {
        "Content-Disposition": `attachment; filename="${buildAttachmentName("codex-usage-history", "json")}"`
      }
    );
    return;
  }

  if (url.pathname === "/api/archive/status") {
    const summary = loadHistoryArchiveStatus();
    send(res, 200, JSON.stringify({
      ok: true,
      retentionDays: Math.max(0, Number(runtimeConfig.snapshotRetentionDays) || 0),
      summary
    }, null, 2), MIME_TYPES[".json"]);
    return;
  }

  if (url.pathname === "/api/archive/prune") {
    if (req.method !== "POST") {
      send(res, 405, JSON.stringify({ ok: false, error: "Method not allowed" }, null, 2), MIME_TYPES[".json"]);
      return;
    }
    const retentionDays = Math.max(0, Number(runtimeConfig.snapshotRetentionDays) || 0);
    const result = pruneHistorySnapshotsByRetention(retentionDays);
    if (!result.ok) {
      send(res, 500, JSON.stringify(result, null, 2), MIME_TYPES[".json"]);
      return;
    }
    send(res, 200, JSON.stringify(result, null, 2), MIME_TYPES[".json"]);
    return;
  }

  if (url.pathname === "/api/archive/vacuum") {
    if (req.method !== "POST") {
      send(res, 405, JSON.stringify({ ok: false, error: "Method not allowed" }, null, 2), MIME_TYPES[".json"]);
      return;
    }
    const result = vacuumHistoryArchive();
    if (!result.ok) {
      send(res, 500, JSON.stringify(result, null, 2), MIME_TYPES[".json"]);
      return;
    }
    send(res, 200, JSON.stringify(result, null, 2), MIME_TYPES[".json"]);
    return;
  }

  if (url.pathname === "/api/archive/reset") {
    if (req.method !== "POST") {
      send(res, 405, JSON.stringify({ ok: false, error: "Method not allowed" }, null, 2), MIME_TYPES[".json"]);
      return;
    }
    const result = clearHistoryArchive();
    if (!result.ok) {
      send(res, 500, JSON.stringify(result, null, 2), MIME_TYPES[".json"]);
      return;
    }
    send(res, 200, JSON.stringify(result, null, 2), MIME_TYPES[".json"]);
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

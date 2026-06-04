#!/usr/bin/env node
"use strict";

const fs = require("fs");
const https = require("https");
const path = require("path");
const os = require("os");
const readline = require("readline");
const { execFileSync } = require("child_process");
const { DatabaseSync } = require("node:sqlite");

const PROJECT_ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(PROJECT_ROOT, "data", "config.json");
const CONFIG_EXAMPLE_PATH = path.join(PROJECT_ROOT, "data", "config.example.json");
const CACHE_PATH = path.join(PROJECT_ROOT, "data", "usage-cache.json");
const HISTORY_DB_PATH = path.join(PROJECT_ROOT, "data", "usage-history.sqlite");
const SNAPSHOT_INTERVAL_MS = 10 * 60 * 1000;
const OFFICIAL_PROFILE_TIMEOUT_MS = 8000;
const OFFICIAL_ACCOUNTS_CHECK_VERSION = "v4-2023-04-27";
const DESKTOP_USER_AGENT = "Codex Desktop/26.601.21317 (Macintosh; Intel Mac OS X; arm64)";
const MODEL_COLOR_PALETTE = [
  "#73e6f7",
  "#ae95ff",
  "#ffd669",
  "#ff90c0",
  "#9db6c8",
  "#8ef4c3",
  "#f6a86e",
  "#b9f26d"
];

function defaultConfig() {
  return readJson(CONFIG_EXAMPLE_PATH, {
    refreshMinutes: 1,
    codexHome: "~/.codex",
    pathDisplay: "basename",
    server: { host: "127.0.0.1", port: 8765 },
    officialProfile: { enabled: true },
    snapshotRetentionDays: 180,
    categories: []
  });
}

function looksLikeUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || "").trim());
}

function expandHome(input) {
  if (!input || input === "~") {
    return os.homedir();
  }
  if (input.startsWith("~/")) {
    return path.join(os.homedir(), input.slice(2));
  }
  return input;
}

function readJson(filePath, fallback) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function readConfig() {
  const config = readJson(CONFIG_PATH, defaultConfig());
  return {
    refreshMinutes: Math.max(1, Number(config.refreshMinutes) || 1),
    codexHome: expandHome(config.codexHome || "~/.codex"),
    pathDisplay: config.pathDisplay || "basename",
    snapshotRetentionDays: Math.max(0, Number(config.snapshotRetentionDays) || 0),
    categories: Array.isArray(config.categories) ? config.categories : [],
    server: config.server || { host: "127.0.0.1", port: 8765 },
    officialProfile: {
      enabled: !config.officialProfile || config.officialProfile.enabled !== false
    }
  };
}

function writeConfig(patch) {
  const current = readJson(CONFIG_PATH, defaultConfig());
  const next = {
    ...current,
    server: {
      ...(current.server || {}),
      ...((patch && patch.server) || {})
    }
  };
  if (patch && Object.prototype.hasOwnProperty.call(patch, "codexHome")) {
    next.codexHome = patch.codexHome;
  }
  if (patch && Object.prototype.hasOwnProperty.call(patch, "pathDisplay")) {
    next.pathDisplay = patch.pathDisplay;
  }
  if (patch && Object.prototype.hasOwnProperty.call(patch, "categories")) {
    next.categories = patch.categories;
  }
  if (patch && Object.prototype.hasOwnProperty.call(patch, "refreshMinutes")) {
    next.refreshMinutes = Math.max(1, Number(patch.refreshMinutes) || 1);
  }
  if (patch && Object.prototype.hasOwnProperty.call(patch, "snapshotRetentionDays")) {
    next.snapshotRetentionDays = Math.max(0, Number(patch.snapshotRetentionDays) || 0);
  }
  if (patch && Object.prototype.hasOwnProperty.call(patch, "officialProfileEnabled")) {
    next.officialProfile = {
      ...(current.officialProfile || {}),
      enabled: patch.officialProfileEnabled !== false
    };
  }
  delete next.officialProfileEnabled;
  ensureDir(path.dirname(CONFIG_PATH));
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2) + "\n", "utf8");
  return readConfig();
}

function dashboardUrlFromConfig(config) {
  const server = config && config.server ? config.server : { host: "127.0.0.1", port: 8765 };
  const host = server.host || "127.0.0.1";
  const port = Number(server.port) || 8765;
  return `http://${host}:${port}`;
}

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function snapshotBucketStartIso(now = new Date()) {
  const nowMs = now instanceof Date ? now.getTime() : Number(now) || Date.now();
  const bucketMs = Math.floor(nowMs / SNAPSHOT_INTERVAL_MS) * SNAPSHOT_INTERVAL_MS;
  return new Date(bucketMs).toISOString();
}

function openHistoryDb() {
  ensureDir(path.dirname(HISTORY_DB_PATH));
  const db = new DatabaseSync(HISTORY_DB_PATH);
  db.exec(`
    CREATE TABLE IF NOT EXISTS snapshots (
      bucket_start TEXT PRIMARY KEY,
      generated_at TEXT NOT NULL,
      recorded_at TEXT NOT NULL,
      official_ok INTEGER NOT NULL,
      official_fetched_at TEXT,
      today_tokens INTEGER NOT NULL,
      last7_tokens INTEGER NOT NULL,
      month_tokens INTEGER NOT NULL,
      all_time_tokens INTEGER NOT NULL,
      payload_json TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_snapshots_generated_at ON snapshots (generated_at DESC);
    CREATE INDEX IF NOT EXISTS idx_snapshots_official_ok ON snapshots (official_ok, generated_at DESC);
  `);
  return db;
}

function loadRecentArchivedSnapshots(limit = 48) {
  let db;
  try {
    db = openHistoryDb();
    const rows = db.prepare(`
      SELECT payload_json
      FROM snapshots
      ORDER BY generated_at DESC
      LIMIT ?
    `).all(Math.max(1, Number(limit) || 48));
    return rows
      .map((row) => {
        try {
          return row && row.payload_json ? JSON.parse(row.payload_json) : null;
        } catch {
          return null;
        }
      })
      .filter(Boolean);
  } catch {
    return [];
  } finally {
    if (db) {
      db.close();
    }
  }
}

function loadHistorySnapshotSummary(limit = 500) {
  let db;
  try {
    db = openHistoryDb();
    const rows = db.prepare(`
      SELECT
        bucket_start,
        generated_at,
        recorded_at,
        official_ok,
        official_fetched_at,
        today_tokens,
        last7_tokens,
        month_tokens,
        all_time_tokens
      FROM snapshots
      ORDER BY generated_at DESC
      LIMIT ?
    `).all(Math.max(1, Number(limit) || 500));
    return rows.map((row) => ({
      bucketStart: row.bucket_start || null,
      generatedAt: row.generated_at || null,
      recordedAt: row.recorded_at || null,
      officialOk: Number(row.official_ok) === 1,
      officialFetchedAt: row.official_fetched_at || null,
      todayTokens: Math.max(0, Number(row.today_tokens) || 0),
      last7Tokens: Math.max(0, Number(row.last7_tokens) || 0),
      monthTokens: Math.max(0, Number(row.month_tokens) || 0),
      allTimeTokens: Math.max(0, Number(row.all_time_tokens) || 0)
    }));
  } catch {
    return [];
  } finally {
    if (db) {
      db.close();
    }
  }
}

function loadHistoryArchiveStatus() {
  let db;
  try {
    db = openHistoryDb();
    const aggregate = db.prepare(`
      SELECT
        COUNT(*) AS snapshot_count,
        SUM(CASE WHEN official_ok = 1 THEN 1 ELSE 0 END) AS official_snapshot_count,
        MIN(generated_at) AS earliest_generated_at,
        MAX(generated_at) AS latest_generated_at,
        MIN(bucket_start) AS earliest_bucket_start,
        MAX(bucket_start) AS latest_bucket_start
      FROM snapshots
    `).get() || {};
    const pageCount = db.prepare("PRAGMA page_count").get() || {};
    const freelistCount = db.prepare("PRAGMA freelist_count").get() || {};
    const quickCheckRow = db.prepare("PRAGMA quick_check").get() || {};
    const stat = fs.existsSync(HISTORY_DB_PATH) ? fs.statSync(HISTORY_DB_PATH) : null;
    const lastSnapshotAgeMs = aggregate.latest_generated_at
      ? Math.max(0, Date.now() - Date.parse(aggregate.latest_generated_at))
      : null;
    const fragmentationRatio = Math.max(
      0,
      Math.min(
        1,
        (Number(freelistCount.freelist_count) || 0) / Math.max(1, Number(pageCount.page_count) || 0)
      )
    );
    return {
      path: HISTORY_DB_PATH,
      exists: Boolean(stat),
      sizeBytes: stat ? Math.max(0, Number(stat.size) || 0) : 0,
      snapshotCount: Math.max(0, Number(aggregate.snapshot_count) || 0),
      officialSnapshotCount: Math.max(0, Number(aggregate.official_snapshot_count) || 0),
      earliestGeneratedAt: aggregate.earliest_generated_at || null,
      latestGeneratedAt: aggregate.latest_generated_at || null,
      earliestBucketStart: aggregate.earliest_bucket_start || null,
      latestBucketStart: aggregate.latest_bucket_start || null,
      lastSnapshotAgeMs,
      pageCount: Math.max(0, Number(pageCount.page_count) || 0),
      freePageCount: Math.max(0, Number(freelistCount.freelist_count) || 0),
      fragmentationRatio,
      integrityOk: String(quickCheckRow.quick_check || "").toLowerCase() === "ok",
      integrityMessage: quickCheckRow.quick_check || null
    };
  } catch {
    return {
      path: HISTORY_DB_PATH,
      exists: false,
      sizeBytes: 0,
      snapshotCount: 0,
      officialSnapshotCount: 0,
      earliestGeneratedAt: null,
      latestGeneratedAt: null,
      earliestBucketStart: null,
      latestBucketStart: null,
      lastSnapshotAgeMs: null,
      pageCount: 0,
      freePageCount: 0,
      fragmentationRatio: 0,
      integrityOk: false,
      integrityMessage: null
    };
  } finally {
    if (db) {
      db.close();
    }
  }
}

function vacuumHistoryArchive() {
  let db;
  try {
    const before = loadHistoryArchiveStatus();
    db = openHistoryDb();
    db.exec("VACUUM");
    const summary = loadHistoryArchiveStatus();
    return {
      ok: true,
      operation: "vacuum",
      beforeSizeBytes: before.sizeBytes || 0,
      afterSizeBytes: summary.sizeBytes || 0,
      reclaimedBytes: Math.max(0, (before.sizeBytes || 0) - (summary.sizeBytes || 0)),
      summary
    };
  } catch (error) {
    return {
      ok: false,
      operation: "vacuum",
      error: error && error.message ? error.message : String(error),
      summary: loadHistoryArchiveStatus()
    };
  } finally {
    if (db) {
      db.close();
    }
  }
}

function clearHistoryArchive() {
  let db;
  try {
    db = openHistoryDb();
    const deleted = db.prepare("DELETE FROM snapshots").run();
    db.exec("VACUUM");
    const summary = loadHistoryArchiveStatus();
    return {
      ok: true,
      operation: "reset",
      deleted: Number(deleted && deleted.changes) || 0,
      summary
    };
  } catch (error) {
    return {
      ok: false,
      operation: "reset",
      deleted: 0,
      error: error && error.message ? error.message : String(error),
      summary: loadHistoryArchiveStatus()
    };
  } finally {
    if (db) {
      db.close();
    }
  }
}

function pruneHistorySnapshots(db, retentionDays, now = new Date()) {
  const days = Math.max(0, Number(retentionDays) || 0);
  if (days <= 0) {
    return 0;
  }
  const cutoffIso = new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
  const result = db.prepare("DELETE FROM snapshots WHERE generated_at < ?").run(cutoffIso);
  return Number(result && result.changes) || 0;
}

function pruneHistorySnapshotsByRetention(retentionDays, now = new Date()) {
  let db;
  try {
    db = openHistoryDb();
    const changes = pruneHistorySnapshots(db, retentionDays, now);
    return {
      ok: true,
      pruned: changes,
      retentionDays: Math.max(0, Number(retentionDays) || 0),
      summary: loadHistoryArchiveStatus()
    };
  } catch (error) {
    return {
      ok: false,
      pruned: 0,
      retentionDays: Math.max(0, Number(retentionDays) || 0),
      error: error && error.message ? error.message : String(error),
      summary: loadHistoryArchiveStatus()
    };
  } finally {
    if (db) {
      db.close();
    }
  }
}

function persistHistorySnapshot(payload, retentionDays, now = new Date()) {
  let db;
  try {
    db = openHistoryDb();
    const bucketStart = snapshotBucketStartIso(now);
    const exists = db.prepare("SELECT bucket_start FROM snapshots WHERE bucket_start = ?").get(bucketStart);
    const pruned = pruneHistorySnapshots(db, retentionDays, now);
    if (exists) {
      return { inserted: false, bucketStart, pruned };
    }
    const mergedTotals = payload && payload.merged && payload.merged.totals ? payload.merged.totals : {};
    const official = payload && payload.official ? payload.official : {};
    const archivePayload = {
      generatedAt: payload.generatedAt,
      status: payload.status,
      official: {
        profile: official.profile || null,
        usage: official.usage || null,
        monthly: official.monthly || null
      },
      merged: {
        totals: mergedTotals || null,
        quota: payload && payload.merged ? payload.merged.quota || null : null,
        monthly: payload && payload.merged ? payload.merged.monthly || null : null,
        summary: payload && payload.merged ? payload.merged.summary || null : null
      }
    };
    const officialFetchedAt = [
      official.profile && official.profile.fetchedAt,
      official.usage && official.usage.fetchedAt,
      official.monthly && official.monthly.fetchedAt
    ].filter(Boolean).sort().at(-1) || null;
    const anyOfficialOk = Boolean(
      (official.profile && official.profile.ok)
      || (official.usage && official.usage.ok)
      || (official.monthly && official.monthly.ok)
    );
    db.prepare(`
      INSERT INTO snapshots (
        bucket_start,
        generated_at,
        recorded_at,
        official_ok,
        official_fetched_at,
        today_tokens,
        last7_tokens,
        month_tokens,
        all_time_tokens,
        payload_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      bucketStart,
      payload.generatedAt,
      new Date().toISOString(),
      anyOfficialOk ? 1 : 0,
      officialFetchedAt,
      Math.max(0, Number(payload.merged && payload.merged.todayToken && payload.merged.todayToken.total_tokens) || 0),
      Math.max(0, Number(mergedTotals && mergedTotals.last7Days && mergedTotals.last7Days.total_tokens) || 0),
      Math.max(0, Number(mergedTotals && mergedTotals.month && mergedTotals.month.total_tokens) || 0),
      Math.max(0, Number(mergedTotals && mergedTotals.allTime && mergedTotals.allTime.total_tokens) || 0),
      JSON.stringify(archivePayload)
    );
    return { inserted: true, bucketStart, pruned };
  } catch (error) {
    return {
      inserted: false,
      bucketStart: snapshotBucketStartIso(now),
      pruned: 0,
      error: error && error.message ? error.message : String(error)
    };
  } finally {
    if (db) {
      db.close();
    }
  }
}

function walkJsonlFiles(dirPath, files = []) {
  if (!fs.existsSync(dirPath)) {
    return files;
  }
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      walkJsonlFiles(fullPath, files);
    } else if (entry.isFile() && entry.name.endsWith(".jsonl")) {
      files.push(fullPath);
    }
  }
  return files;
}

function fileSessionId(filePath) {
  const match = path.basename(filePath).match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.jsonl$/i);
  return match ? match[1] : path.basename(filePath, ".jsonl");
}

function emptyUsage() {
  return {
    input_tokens: 0,
    cached_input_tokens: 0,
    output_tokens: 0,
    reasoning_output_tokens: 0,
    total_tokens: 0
  };
}

function normalizeUsage(raw) {
  const base = emptyUsage();
  if (!raw || typeof raw !== "object") {
    return base;
  }
  for (const key of Object.keys(base)) {
    base[key] = Math.max(0, Number(raw[key]) || 0);
  }
  return base;
}

function addUsage(target, delta) {
  for (const key of Object.keys(target)) {
    target[key] += Math.max(0, Number(delta[key]) || 0);
  }
}

function diffUsage(current, previous, fallbackLast) {
  if (!previous) {
    return normalizeUsage(current);
  }
  const delta = emptyUsage();
  for (const key of Object.keys(delta)) {
    delta[key] = Math.max(0, (Number(current[key]) || 0) - (Number(previous[key]) || 0));
  }
  if (delta.total_tokens === 0 && fallbackLast && current.total_tokens < previous.total_tokens) {
    return normalizeUsage(fallbackLast);
  }
  return delta;
}

function startOfBeijingDay(now = new Date()) {
  const nowMs = now instanceof Date ? now.getTime() : Number(now) || Date.now();
  const beijingOffsetMs = 8 * 60 * 60 * 1000;
  return Math.floor((nowMs + beijingOffsetMs) / (24 * 60 * 60 * 1000)) * (24 * 60 * 60 * 1000) - beijingOffsetMs;
}

function startOfBeijingMonth(now = new Date()) {
  const nowMs = now instanceof Date ? now.getTime() : Number(now) || Date.now();
  const beijingOffsetMs = 8 * 60 * 60 * 1000;
  const shifted = new Date(nowMs + beijingOffsetMs);
  return Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), 1) - beijingOffsetMs;
}

function minutesToMs(minutes) {
  return Math.max(0, Number(minutes) || 0) * 60 * 1000;
}

function safeIso(ms) {
  if (!Number.isFinite(ms) || ms <= 0) {
    return null;
  }
  return new Date(ms).toISOString();
}

function normalizeUnixMs(value, fallbackSeconds) {
  const direct = Number(value);
  if (Number.isFinite(direct) && direct > 1000000000000) {
    return direct;
  }
  const seconds = Number(fallbackSeconds);
  if (Number.isFinite(seconds) && seconds > 0) {
    return seconds * 1000;
  }
  return 0;
}

function displayPath(input, mode) {
  if (!input) {
    return "";
  }
  if (mode === "full") {
    return input;
  }
  const normalized = String(input).replace(/[\\/]+$/, "");
  return path.basename(normalized) || normalized;
}

function loadThreadRows(codexHome) {
  const dbPath = path.join(codexHome, "state_5.sqlite");
  if (!fs.existsSync(dbPath)) {
    return [];
  }
  const query = [
    "select id, substr(title, 1, 500) as title, cwd, tokens_used, model, created_at, updated_at,",
    "created_at_ms, updated_at_ms,",
    "substr(first_user_message, 1, 500) as first_user_message,",
    "substr(preview, 1, 500) as preview",
    "from threads"
  ].join(" ");
  try {
    const output = execFileSync("sqlite3", ["-json", dbPath, query], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      maxBuffer: 32 * 1024 * 1024
    });
    return JSON.parse(output || "[]");
  } catch {
    return [];
  }
}

function normalizeSessionDisplayTitle(...candidates) {
  for (const candidate of candidates) {
    const text = String(candidate || "").replace(/\s+/g, " ").trim();
    if (!text || /^untitled session$/i.test(text)) {
      continue;
    }
    if (text.length <= 72) {
      return text;
    }
    return `${text.slice(0, 72).trimEnd()}...`;
  }
  return "Untitled session";
}

function normalizeModelKey(value) {
  const text = String(value || "").trim();
  if (!text) {
    return "unknown";
  }
  return text.toLowerCase();
}

function titleCaseWords(value) {
  return String(value || "")
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function normalizeModelLabel(value) {
  const text = String(value || "").trim();
  if (!text) {
    return "未识别";
  }
  if (/^gpt-/i.test(text)) {
    return text.toUpperCase().replace(/^GPT-/i, "GPT-");
  }
  if (/^codex$/i.test(text)) {
    return "Codex";
  }
  if (/^codex[-_]/i.test(text)) {
    return titleCaseWords(text.replace(/^codex[-_]?/i, "Codex ").replace(/[-_]+/g, " "));
  }
  return titleCaseWords(text.replace(/[-_]+/g, " "));
}

function resolveModelMeta(...values) {
  const raw = firstNonEmpty(...values);
  if (!raw) {
    return {
      key: "unknown",
      label: "未识别"
    };
  }
  return {
    key: normalizeModelKey(raw),
    label: normalizeModelLabel(raw)
  };
}

function accumulateModelUsage(map, modelMeta, delta, timestamp) {
  const key = modelMeta && modelMeta.key ? modelMeta.key : "unknown";
  const label = modelMeta && modelMeta.label ? modelMeta.label : "未识别";
  const existing = map.get(key) || {
    id: key,
    label,
    usage: emptyUsage(),
    sessionCount: 0,
    lastSeenAt: null
  };
  existing.label = existing.label || label;
  addUsage(existing.usage, delta);
  if (timestamp) {
    existing.lastSeenAt = safeIso(timestamp) || existing.lastSeenAt;
  }
  map.set(key, existing);
}

async function parseJsonlFile(filePath) {
  const session = {
    id: fileSessionId(filePath),
    filePaths: [filePath],
    cwd: "",
    title: "",
    firstUserText: "",
    userTexts: [],
    toolNames: [],
    toolInputs: [],
    toolEvents: [],
    userMessageTimestamps: [],
    assistantMessageTimestamps: [],
    localImageCount: 0,
    threadModel: "",
    events: []
  };
  const seenEvents = new Set();
  let activeModel = "";
  const stream = fs.createReadStream(filePath, { encoding: "utf8" });
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  for await (const line of rl) {
    if (!line.trim()) {
      continue;
    }
    let row;
    try {
      row = JSON.parse(line);
    } catch {
      continue;
    }
    const payload = row.payload || {};
    const ts = Date.parse(row.timestamp || payload.timestamp || "");

    if (row.type === "session_meta" && payload) {
      session.id = payload.id || session.id;
      session.cwd = payload.cwd || session.cwd;
      session.title = payload.thread_name || payload.title || session.title;
      session.threadModel = payload.model || session.threadModel;
      continue;
    }

    if (row.type === "turn_context" && payload) {
      activeModel = firstNonEmpty(payload.model, activeModel) || "";
      session.threadModel = session.threadModel || activeModel;
      continue;
    }

    if (row.type === "event_msg" && payload.type === "user_message" && !session.firstUserText) {
      session.firstUserText = String(payload.message || payload.text || "").slice(0, 500);
    }

    if (row.type === "event_msg" && payload.type === "user_message") {
      const text = String(payload.message || payload.text || "").trim();
      if (text && session.userTexts.length < 8) {
        session.userTexts.push(text.slice(0, 500));
      }
      if (Number.isFinite(ts)) {
        session.userMessageTimestamps.push(ts);
      }
      if (Array.isArray(payload.local_images)) {
        session.localImageCount += payload.local_images.length;
      }
    }

    if (row.type === "response_item" && payload && payload.type === "message" && payload.role === "assistant" && Number.isFinite(ts)) {
      session.assistantMessageTimestamps.push(ts);
    }

    if (row.type === "response_item" && payload && (payload.type === "function_call" || payload.type === "custom_tool_call")) {
      if (payload.name) {
        session.toolNames.push(String(payload.name));
        if (Number.isFinite(ts)) {
          session.toolEvents.push({
            name: String(payload.name),
            ts
          });
        }
      }
      const rawInput = typeof payload.arguments === "string"
        ? payload.arguments
        : typeof payload.input === "string"
          ? payload.input
          : "";
      if (rawInput && session.toolInputs.length < 12) {
        session.toolInputs.push(rawInput.slice(0, 800));
      }
    }

    if (row.type !== "event_msg" || payload.type !== "token_count") {
      continue;
    }

    const totalUsage = normalizeUsage(payload.info && payload.info.total_token_usage);
    const lastUsage = normalizeUsage(payload.info && payload.info.last_token_usage);
    const key = `${ts}|${totalUsage.total_tokens}|${lastUsage.total_tokens}`;
    if (!Number.isFinite(ts) || seenEvents.has(key)) {
      continue;
    }
    seenEvents.add(key);
    session.events.push({
      ts,
      timestamp: new Date(ts).toISOString(),
      totalUsage,
      lastUsage,
      modelContextWindow: Number(payload.info && payload.info.model_context_window) || null,
      rateLimits: payload.rate_limits || null,
      model: resolveModelMeta(
        payload.rate_limits && payload.rate_limits.limit_name,
        activeModel,
        session.threadModel,
        payload.rate_limits && payload.rate_limits.limit_id
      )
    });
  }
  return session;
}

function mergeSession(target, incoming) {
  target.filePaths = Array.from(new Set([...(target.filePaths || []), ...(incoming.filePaths || [])]));
  target.cwd = target.cwd || incoming.cwd || "";
  target.title = target.title || incoming.title || "";
  target.firstUserText = target.firstUserText || incoming.firstUserText || "";
  target.userTexts = Array.from(new Set([...(target.userTexts || []), ...(incoming.userTexts || [])])).slice(0, 8);
  target.toolNames = Array.from(new Set([...(target.toolNames || []), ...(incoming.toolNames || [])]));
  target.toolInputs = Array.from(new Set([...(target.toolInputs || []), ...(incoming.toolInputs || [])])).slice(0, 12);
  const seenToolEvents = new Set((target.toolEvents || []).map((row) => `${row.ts}|${row.name}`));
  for (const event of incoming.toolEvents || []) {
    const key = `${event.ts}|${event.name}`;
    if (!seenToolEvents.has(key)) {
      target.toolEvents.push(event);
      seenToolEvents.add(key);
    }
  }
  target.localImageCount = (target.localImageCount || 0) + (incoming.localImageCount || 0);
  target.threadModel = target.threadModel || incoming.threadModel || "";
  const seen = new Set((target.events || []).map((event) => `${event.ts}|${event.totalUsage.total_tokens}|${event.lastUsage.total_tokens}`));
  for (const event of incoming.events || []) {
    const key = `${event.ts}|${event.totalUsage.total_tokens}|${event.lastUsage.total_tokens}`;
    if (!seen.has(key)) {
      target.events.push(event);
      seen.add(key);
    }
  }
}

function buildSessionHaystacks(session) {
  const textHaystack = [
    session.title,
    session.cwd,
    session.firstUserText,
    ...(session.userTexts || []),
    session.preview,
    session.threadTitle,
    session.firstUserMessage
  ].filter(Boolean).join(" ").toLowerCase();
  const toolHaystack = [
    ...(session.toolNames || []),
    ...(session.toolInputs || [])
  ].filter(Boolean).join(" ").toLowerCase();
  return { textHaystack, toolHaystack };
}

function countKeywordHits(haystack, keywords) {
  let hits = 0;
  for (const keyword of keywords) {
    if (haystack.includes(String(keyword).toLowerCase())) {
      hits += 1;
    }
  }
  return hits;
}

function scoreSessionCategories(session, categories) {
  const scores = new Map();
  const { textHaystack, toolHaystack } = buildSessionHaystacks(session);

  for (const category of categories) {
    if (category.id === "other") {
      continue;
    }
    const keywords = Array.isArray(category.keywords) ? category.keywords : [];
    const hits = countKeywordHits(textHaystack, keywords);
    if (hits > 0) {
      scores.set(category.id, Math.min(8, hits * 2));
    }
  }

  const addScore = (id, amount) => {
    scores.set(id, (scores.get(id) || 0) + amount);
  };

  if (session.localImageCount > 0) {
    addScore("image", 6);
  }

  if (/\b(imagegen|view_image|screenshot|image_query)\b/.test(toolHaystack)) {
    addScore("image", 5);
  }
  if (/\b(search_query|find|open|click|tool_search|browser|web)\b/.test(toolHaystack)) {
    addScore("research", 4);
  }
  if (/\b(docx|xlsx|csv|spreadsheet|sheet|documents)\b/.test(textHaystack + " " + toolHaystack)) {
    addScore("docs", 5);
  }
  if (/\b(ppt|pptx|slide|slides|presentation|deck)\b/.test(textHaystack + " " + toolHaystack)) {
    addScore("slides", 5);
  }
  if (/(apply_patch|write_stdin|npm |npx |pnpm |yarn |tsx |tsc |vite |react|typescript|javascript|python|prisma|server\/|src\/)/.test(toolHaystack)) {
    addScore("coding", 4);
  }
  if (/\b(src\/|server\/|package\.json|schema\.prisma|\.tsx\b|\.ts\b|\.js\b|修复|代码|前端|后端|接口|页面)\b/.test(textHaystack + " " + toolHaystack)) {
    addScore("coding", 3);
  }
  if (/\b(review|audit|security|漏洞|审计|复核|研究|搜索|浏览)\b/.test(textHaystack)) {
    addScore("research", 3);
  }

  if (scores.size === 0) {
    if (/\b(src|server|frontend|backend|api|prisma|repo|project)\b/.test(textHaystack)) {
      addScore("coding", 1);
    } else {
      addScore("other", 1);
    }
  }

  return scores;
}

function scaleUsage(usage, ratio) {
  const scaled = emptyUsage();
  for (const key of Object.keys(scaled)) {
    scaled[key] = (Number(usage[key]) || 0) * ratio;
  }
  return scaled;
}

function roundUsage(usage) {
  const rounded = emptyUsage();
  for (const key of Object.keys(rounded)) {
    rounded[key] = Math.round(Number(usage[key]) || 0);
  }
  return rounded;
}

function buildCacheEfficiencyWindow(usage) {
  const normalized = roundUsage(normalizeUsage(usage));
  const inputTokens = Math.max(0, Number(normalized.input_tokens) || 0);
  const cachedTokens = Math.min(inputTokens, Math.max(0, Number(normalized.cached_input_tokens) || 0));
  const freshInputTokens = Math.max(0, inputTokens - cachedTokens);
  const outputTokens = Math.max(0, Number(normalized.output_tokens) || 0);
  const totalTokens = Math.max(0, Number(normalized.total_tokens) || 0);
  const hitRate = inputTokens > 0 ? Math.max(0, Math.min(100, (cachedTokens / inputTokens) * 100)) : null;
  const outputShare = totalTokens > 0 ? Math.max(0, Math.min(100, (outputTokens / totalTokens) * 100)) : null;
  return {
    inputTokens,
    cachedTokens,
    freshInputTokens,
    outputTokens,
    totalTokens,
    hitRate,
    outputShare
  };
}

function buildCacheEfficiencyRankRows(rows, limit = 3) {
  return (Array.isArray(rows) ? rows : [])
    .map((row) => {
      const inputTokens = Math.max(0, Number(row.inputTokens) || 0);
      const cachedTokens = Math.max(0, Number(row.cachedTokens) || 0);
      const hitRate = inputTokens > 0 ? Math.max(0, Math.min(100, (cachedTokens / inputTokens) * 100)) : null;
      return {
        id: row.id,
        label: row.label || row.id || "未识别",
        inputTokens,
        cachedTokens,
        hitRate,
        tokens: Math.max(0, Number(row.tokens) || 0)
      };
    })
    .filter((row) => row.inputTokens > 0)
    .sort((a, b) => {
      const cachedDelta = (b.cachedTokens || 0) - (a.cachedTokens || 0);
      if (cachedDelta !== 0) {
        return cachedDelta;
      }
      return (b.tokens || 0) - (a.tokens || 0);
    })
    .slice(0, limit);
}

function normalizeProjectMeta(cwd, cwdDisplay) {
  const display = firstNonEmpty(cwdDisplay, cwd) || "未归档";
  return {
    id: normalizeModelKey(display),
    label: display,
    path: cwd || ""
  };
}

function hashString(value) {
  let hash = 0;
  const text = String(value || "");
  for (let index = 0; index < text.length; index += 1) {
    hash = ((hash << 5) - hash) + text.charCodeAt(index);
    hash |= 0;
  }
  return hash;
}

function colorForScopedKey(value) {
  return MODEL_COLOR_PALETTE[Math.abs(hashString(value)) % MODEL_COLOR_PALETTE.length];
}

function integerPercentRows(rows, total) {
  if (!rows.length || total <= 0) {
    return rows.map((row) => ({ ...row, percent: 0 }));
  }
  const scaled = rows.map((row) => {
    const exact = (Number(row.tokens) || 0) / total * 100;
    const base = Math.floor(exact);
    return {
      row,
      exact,
      base,
      remainder: exact - base
    };
  });
  let remaining = Math.max(0, 100 - scaled.reduce((sum, item) => sum + item.base, 0));
  scaled.sort((a, b) => b.remainder - a.remainder);
  for (const item of scaled) {
    if (remaining <= 0) {
      break;
    }
    item.base += 1;
    remaining -= 1;
  }
  return scaled
    .sort((a, b) => (Number(b.row.tokens) || 0) - (Number(a.row.tokens) || 0))
    .map((item) => ({ ...item.row, percent: item.base }));
}

function keywordMatches(haystack, keywords) {
  return keywords
    .filter((keyword) => haystack.includes(String(keyword).toLowerCase()))
    .slice(0, 3);
}

function classifySessionDetails(session, categories) {
  const scores = scoreSessionCategories(session, categories);
  const { textHaystack, toolHaystack } = buildSessionHaystacks(session);
  const sorted = Array.from(scores.entries())
    .map(([id, score]) => ({ id, score }))
    .sort((a, b) => b.score - a.score);
  const primary = sorted[0] || { id: "other", score: 0 };
  const reasonParts = [];
  const toolSignals = [];

  if (session.localImageCount > 0) {
    toolSignals.push(`本地图片 ${session.localImageCount} 张`);
  }
  if (/(imagegen|view_image|screenshot|image_query)/.test(toolHaystack)) {
    toolSignals.push("图片工具");
  }
  if (/(search_query|find|open|click|tool_search|browser)/.test(toolHaystack)) {
    toolSignals.push("浏览检索工具");
  }
  if (/(apply_patch|write_stdin|npm |npx |pnpm |yarn |tsx |tsc |vite |react|typescript|javascript|python|prisma|server\/|src\/)/.test(toolHaystack)) {
    toolSignals.push("代码工具");
  }
  if (toolSignals.length) {
    reasonParts.push(`工具信号：${toolSignals.join("、")}`);
  }

  const primaryCategory = categories.find((item) => item.id === primary.id);
  const matchedKeywords = primaryCategory
    ? keywordMatches(textHaystack, Array.isArray(primaryCategory.keywords) ? primaryCategory.keywords : [])
    : [];
  if (matchedKeywords.length) {
    reasonParts.push(`关键词：${matchedKeywords.join("、")}`);
  }

  if (session.cwd) {
    const cwdName = path.basename(session.cwd);
    if (cwdName) {
      reasonParts.push(`目录：${cwdName}`);
    }
  }

  const competitors = sorted
    .slice(0, 3)
    .map((item) => `${categoryLabel(item.id, categories)} ${item.score}`)
    .join(" / ");
  if (competitors) {
    reasonParts.push(`得分：${competitors}`);
  }

  return {
    primaryCategoryId: primary.id,
    scores,
    reason: reasonParts.join("；")
  };
}

function categoryLabel(id, categories) {
  const category = categories.find((item) => item.id === id);
  return category ? category.label : id;
}

function categoryColor(id, categories) {
  const category = categories.find((item) => item.id === id);
  return category ? category.color : "#A9BAC7";
}

function usageFromTotal(total) {
  const usage = emptyUsage();
  usage.total_tokens = Math.max(0, Math.round(Number(total) || 0));
  return usage;
}

function isoDateUtc(input) {
  return new Date(input).toISOString().slice(0, 10);
}

function isoMonthUtcFromTs(ts) {
  return isoDateUtc(ts).slice(0, 7);
}

function isoYearUtcFromTs(ts) {
  return isoDateUtc(ts).slice(0, 4);
}

function isoMonthUtc(dateString) {
  return String(dateString || "").slice(0, 7);
}

function startOfUtcWeekIso(ts) {
  const date = new Date(ts);
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const offset = (start.getUTCDay() + 6) % 7;
  start.setUTCDate(start.getUTCDate() - offset);
  return start.toISOString().slice(0, 10);
}

function accumulateUsageMap(map, key, usage) {
  const existing = map.get(key) || emptyUsage();
  addUsage(existing, usage);
  map.set(key, existing);
}

function createTimelineMaps() {
  return {
    day: new Map(),
    week: new Map(),
    month: new Map(),
    year: new Map()
  };
}

function createUsageWindows() {
  return {
    today: emptyUsage(),
    last7Days: emptyUsage(),
    month: emptyUsage(),
    allTime: emptyUsage()
  };
}

function ensureScopedTimelineEntry(map, id, meta) {
  const existing = map.get(id) || {
    id,
    label: meta.label || id,
    color: meta.color || "#73e6f7",
    metrics: createTimelineMaps(),
    usageWindows: createUsageWindows(),
    lastSeenAt: null
  };
  existing.label = meta.label || existing.label;
  existing.color = meta.color || existing.color;
  map.set(id, existing);
  return existing;
}

function accumulateScopedTimeline(map, id, meta, timestamp, usage, windowBounds) {
  if (!id || !Number.isFinite(timestamp)) {
    return;
  }
  const entry = ensureScopedTimelineEntry(map, id, meta);
  accumulateUsageMap(entry.metrics.day, isoDateUtc(timestamp), usage);
  accumulateUsageMap(entry.metrics.week, startOfUtcWeekIso(timestamp), usage);
  accumulateUsageMap(entry.metrics.month, isoMonthUtcFromTs(timestamp), usage);
  accumulateUsageMap(entry.metrics.year, isoYearUtcFromTs(timestamp), usage);
  addUsage(entry.usageWindows.allTime, usage);
  if (windowBounds) {
    if (timestamp >= windowBounds.todayStart) {
      addUsage(entry.usageWindows.today, usage);
    }
    if (timestamp >= windowBounds.sevenDaysStart) {
      addUsage(entry.usageWindows.last7Days, usage);
    }
    if (timestamp >= windowBounds.monthStart) {
      addUsage(entry.usageWindows.month, usage);
    }
  }
  entry.lastSeenAt = safeIso(timestamp) || entry.lastSeenAt;
}

function formatTimelineLabel(key, granularity) {
  switch (granularity) {
    case "day":
    case "week":
      return key.slice(5).replace("-", "/");
    case "month":
      return key;
    case "year":
      return key;
    default:
      return key;
  }
}

function buildTimelineRowsFromUsageMap(map, granularity, limit) {
  const sorted = Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  const sliced = limit ? sorted.slice(-limit) : sorted;
  return sliced.map(([key, usage]) => ({
    key,
    label: formatTimelineLabel(key, granularity),
    fullLabel: key,
    totalTokens: Math.round(Number(usage.total_tokens) || 0),
    inputTokens: Math.round(Number(usage.input_tokens) || 0),
    outputTokens: Math.round(Number(usage.output_tokens) || 0),
    cachedTokens: Math.round(Number(usage.cached_input_tokens) || 0)
  }));
}

function buildTimelineRowsFromTotalBuckets(rows, granularity, limit) {
  const sliced = limit ? rows.slice(-limit) : rows.slice();
  return sliced.map((row) => ({
    key: row.startDate,
    label: formatTimelineLabel(row.startDate, granularity),
    fullLabel: row.startDate,
    totalTokens: Math.round(Number(row.tokens) || 0),
    inputTokens: 0,
    outputTokens: 0,
    cachedTokens: 0
  }));
}

function buildLocalTimeline(localMaps) {
  return {
    total: {
      day: buildTimelineRowsFromUsageMap(localMaps.day, "day", 31),
      week: buildTimelineRowsFromUsageMap(localMaps.week, "week", 12),
      month: buildTimelineRowsFromUsageMap(localMaps.month, "month", 12),
      year: buildTimelineRowsFromUsageMap(localMaps.year, "year")
    },
    input: {
      day: buildTimelineRowsFromUsageMap(localMaps.day, "day", 31),
      week: buildTimelineRowsFromUsageMap(localMaps.week, "week", 12),
      month: buildTimelineRowsFromUsageMap(localMaps.month, "month", 12),
      year: buildTimelineRowsFromUsageMap(localMaps.year, "year")
    },
    output: {
      day: buildTimelineRowsFromUsageMap(localMaps.day, "day", 31),
      week: buildTimelineRowsFromUsageMap(localMaps.week, "week", 12),
      month: buildTimelineRowsFromUsageMap(localMaps.month, "month", 12),
      year: buildTimelineRowsFromUsageMap(localMaps.year, "year")
    },
    cached: {
      day: buildTimelineRowsFromUsageMap(localMaps.day, "day", 31),
      week: buildTimelineRowsFromUsageMap(localMaps.week, "week", 12),
      month: buildTimelineRowsFromUsageMap(localMaps.month, "month", 12),
      year: buildTimelineRowsFromUsageMap(localMaps.year, "year")
    }
  };
}

function buildScopedCoverageTrend(scopeDayRows, totalDayRows) {
  const baseRows = Array.isArray(totalDayRows) ? totalDayRows.slice(-7) : [];
  if (!baseRows.length) {
    return {
      mode: "scope_share",
      rows: [],
      averageCoverageRatio: null,
      averageAlignmentRatio: null,
      matchedDays: 0,
      alerts: [],
      bestDay: null,
      worstDay: null
    };
  }
  const scopeMap = new Map((Array.isArray(scopeDayRows) ? scopeDayRows : []).map((row) => [row.key, row]));
  const preliminary = baseRows.map((baseRow) => {
    const baseTokens = Math.max(0, Number(baseRow.totalTokens) || 0);
    const scopeRow = scopeMap.get(baseRow.key);
    const scopeTokens = Math.max(0, Number(scopeRow && scopeRow.totalTokens) || 0);
    const shareRatio = baseTokens > 0 ? scopeTokens / baseTokens : (scopeTokens === 0 ? 1 : null);
    return {
      key: baseRow.key,
      label: baseRow.label,
      fullLabel: baseRow.fullLabel,
      officialTokens: baseTokens,
      localTokens: scopeTokens,
      deltaTokens: baseTokens - scopeTokens,
      coverageRatio: shareRatio
    };
  });
  const validRows = preliminary.filter((row) => Number.isFinite(row.coverageRatio));
  const averageShareRatio = validRows.length
    ? validRows.reduce((sum, row) => sum + row.coverageRatio, 0) / validRows.length
    : null;
  const threshold = Number.isFinite(averageShareRatio)
    ? Math.max(0.03, averageShareRatio * 0.2)
    : 0.05;
  const rows = preliminary.map((row) => {
    if (!Number.isFinite(row.coverageRatio)) {
      return {
        ...row,
        gapRatio: 0,
        status: "unbounded"
      };
    }
    const gapRatio = Math.abs(row.coverageRatio - (averageShareRatio || 0));
    const status = gapRatio <= threshold
      ? "matched"
      : row.coverageRatio >= (averageShareRatio || 0)
        ? "above"
        : "below";
    return {
      ...row,
      gapRatio,
      status
    };
  });
  const ranked = rows
    .filter((row) => Number.isFinite(row.coverageRatio))
    .slice()
    .sort((left, right) => Number(right.coverageRatio) - Number(left.coverageRatio));
  const alerts = rows
    .filter((row) => row.status !== "matched" && row.gapRatio >= threshold)
    .slice()
    .sort((left, right) => right.gapRatio - left.gapRatio)
    .slice(0, 2);
  return {
    mode: "scope_share",
    rows,
    averageCoverageRatio: averageShareRatio,
    averageAlignmentRatio: averageShareRatio,
    matchedDays: rows.filter((row) => row.status === "matched").length,
    alerts,
    bestDay: ranked[0] || null,
    worstDay: ranked.length ? ranked[ranked.length - 1] : null
  };
}

function buildScopedTimeline(rowsMap, totalDayRows) {
  const entries = {};
  for (const [id, row] of rowsMap.entries()) {
    const totalMetrics = {
      day: buildTimelineRowsFromUsageMap(row.metrics.day, "day", 31),
      week: buildTimelineRowsFromUsageMap(row.metrics.week, "week", 12),
      month: buildTimelineRowsFromUsageMap(row.metrics.month, "month", 12),
      year: buildTimelineRowsFromUsageMap(row.metrics.year, "year")
    };
    const scopedCache = {
      today: buildCacheEfficiencyWindow(row.usageWindows.today),
      last7Days: buildCacheEfficiencyWindow(row.usageWindows.last7Days),
      month: buildCacheEfficiencyWindow(row.usageWindows.month),
      allTime: buildCacheEfficiencyWindow(row.usageWindows.allTime),
      deltaHitRate: null
    };
    scopedCache.deltaHitRate = (
      Number.isFinite(Number(scopedCache.last7Days.hitRate))
      && Number.isFinite(Number(scopedCache.month.hitRate))
    )
      ? Number(scopedCache.last7Days.hitRate) - Number(scopedCache.month.hitRate)
      : null;
    entries[id] = {
      id: row.id,
      label: row.label,
      color: row.color,
      lastSeenAt: row.lastSeenAt || null,
      metrics: {
        total: totalMetrics
      },
      cacheEfficiency: scopedCache,
      coverageTrend: buildScopedCoverageTrend(totalMetrics.day, totalDayRows),
      volatility: buildVolatilityTrend(totalMetrics.day),
      source: "local_breakdown"
    };
  }
  return entries;
}

function buildOfficialHeatmap(rows) {
  const daily = Array.isArray(rows)
    ? rows
      .map((row) => ({
        startDate: String(row.startDate || row.key || ""),
        tokens: Math.max(0, Number(row.tokens ?? row.totalTokens) || 0)
      }))
      .filter((row) => row.startDate)
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
    : [];
  if (!daily.length) {
    return {
      startDate: null,
      endDate: null,
      maxDayTokens: 0,
      activeDays: 0,
      totalDays: 0,
      totalTokens: 0,
      days: []
    };
  }

  const dayMap = new Map(daily.map((row) => [row.startDate, row.tokens]));
  const startDate = daily[0].startDate;
  const endDate = daily[daily.length - 1].startDate;
  const startMs = Date.parse(`${startDate}T00:00:00.000Z`);
  const endMs = Date.parse(`${endDate}T00:00:00.000Z`);
  const maxDayTokens = daily.reduce((max, row) => Math.max(max, row.tokens), 0);
  const totalTokens = daily.reduce((sum, row) => sum + row.tokens, 0);
  const activeDays = daily.filter((row) => row.tokens > 0).length;
  const days = [];

  for (let cursor = startMs; cursor <= endMs; cursor += 24 * 60 * 60 * 1000) {
    const isoDate = new Date(cursor).toISOString().slice(0, 10);
    const tokens = dayMap.get(isoDate) || 0;
    const weekday = (new Date(`${isoDate}T00:00:00.000Z`).getUTCDay() + 6) % 7;
    days.push({
      date: isoDate,
      tokens,
      weekday,
      intensity: maxDayTokens > 0 ? tokens / maxDayTokens : 0
    });
  }

  return {
    startDate,
    endDate,
    maxDayTokens,
    activeDays,
    totalDays: days.length,
    totalTokens,
    days
  };
}

function buildCoverageTrend(officialDayRows, localDayRows, options = {}) {
  const localTailKeys = new Set(Array.isArray(options.localTailKeys) ? options.localTailKeys : []);
  const officialRows = Array.isArray(officialDayRows) ? officialDayRows.slice(-7) : [];
  if (!officialRows.length) {
    return {
      rows: [],
      averageCoverageRatio: null,
      matchedDays: 0,
      bestDay: null,
      worstDay: null
    };
  }
  const localMap = new Map((Array.isArray(localDayRows) ? localDayRows : []).map((row) => [row.key, row]));
  const rows = officialRows.map((officialRow) => {
    const isLocalTail = localTailKeys.has(officialRow.key) || Boolean(officialRow.localTail);
    const localRow = localMap.get(officialRow.key);
    const localTotal = Math.max(0, Number(localRow && localRow.totalTokens) || 0);
    const officialTotal = isLocalTail
      ? localTotal
      : Math.max(0, Number(officialRow.totalTokens) || 0);
    const deltaTokens = isLocalTail ? 0 : officialTotal - localTotal;
    let coverageRatio = null;
    if (officialTotal > 0) {
      coverageRatio = localTotal / officialTotal;
    } else if (localTotal === 0) {
      coverageRatio = 1;
    }
    const gapRatio = isLocalTail ? 0 : (officialTotal > 0 ? Math.abs(deltaTokens) / officialTotal : 0);
    const status = isLocalTail
      ? "matched"
      : coverageRatio == null
      ? "unbounded"
      : coverageRatio >= 0.95 && coverageRatio <= 1.05
        ? "matched"
        : coverageRatio < 0.95
          ? "below"
          : "above";
    return {
      key: officialRow.key,
      label: officialRow.label,
      fullLabel: officialRow.fullLabel,
      officialTokens: officialTotal,
      localTokens: localTotal,
      deltaTokens,
      coverageRatio,
      gapRatio,
      status,
      localTail: isLocalTail
    };
  });
  const rowsWithCoverage = rows.filter((row) => Number.isFinite(row.coverageRatio) && !row.localTail);
  const averageCoverageRatio = rowsWithCoverage.length
    ? rowsWithCoverage.reduce((sum, row) => sum + row.coverageRatio, 0) / rowsWithCoverage.length
    : null;
  const averageAlignmentRatio = rowsWithCoverage.length
    ? rowsWithCoverage.reduce((sum, row) => {
      const coverage = Number(row.coverageRatio);
      return sum + Math.max(0, 1 - Math.abs(1 - coverage));
    }, 0) / rowsWithCoverage.length
    : null;
  const matchedDays = rows.filter((row) => row.status === "matched" && !row.localTail).length;
  const ranked = rowsWithCoverage.slice().sort((a, b) => a.gapRatio - b.gapRatio);
  const alerts = rowsWithCoverage
    .filter((row) => row.status !== "matched" && row.gapRatio >= 0.15)
    .sort((a, b) => b.gapRatio - a.gapRatio)
    .slice(0, 2);
  return {
    rows,
    averageCoverageRatio,
    averageAlignmentRatio,
    matchedDays,
    alerts,
    bestDay: ranked.length ? ranked[0] : null,
    worstDay: ranked.length ? ranked[ranked.length - 1] : null
  };
}

function buildVolatilityTrend(dayRows) {
  const rows = Array.isArray(dayRows) ? dayRows.slice(-7) : [];
  if (!rows.length) {
    return {
      rows: [],
      averageTokens: null,
      peakDay: null,
      quietDay: null,
      alerts: []
    };
  }
  const normalizedRows = rows.map((row) => ({
    key: row.key,
    label: row.label,
    fullLabel: row.fullLabel,
    totalTokens: Math.max(0, Number(row.totalTokens) || 0)
  }));
  const averageTokens = normalizedRows.reduce((sum, row) => sum + row.totalTokens, 0) / normalizedRows.length;
  const withDeviation = normalizedRows.map((row) => {
    const deltaTokens = row.totalTokens - averageTokens;
    const deviationRatio = averageTokens > 0 ? Math.abs(deltaTokens) / averageTokens : 0;
    return {
      ...row,
      deltaTokens,
      deviationRatio,
      direction: deltaTokens >= 0 ? "high" : "low"
    };
  });
  const ranked = withDeviation.slice().sort((a, b) => b.totalTokens - a.totalTokens);
  const alerts = withDeviation
    .filter((row) => row.deviationRatio >= 0.25)
    .sort((a, b) => b.deviationRatio - a.deviationRatio)
    .slice(0, 2);
  return {
    rows: withDeviation,
    averageTokens,
    peakDay: ranked[0] || null,
    quietDay: ranked.length ? ranked[ranked.length - 1] : null,
    alerts
  };
}

function buildSessionStats(sessionRows) {
  const rows = Array.isArray(sessionRows)
    ? sessionRows
      .map((row) => ({
        id: row.id,
        title: row.title || "Untitled session",
        totalTokens: Math.max(0, Number(row.totalTokens) || 0),
        spanMs: Number.isFinite(Number(row.spanMs)) ? Math.max(0, Number(row.spanMs)) : null,
        updatedAt: row.updatedAt || null
      }))
      .filter((row) => row.totalTokens > 0)
    : [];
  if (!rows.length) {
    return {
      sessionCount: 0,
      averageTokens: null,
      medianTokens: null,
      averageSpanMs: null,
      peakSession: null,
      longestSession: null,
      alerts: []
    };
  }
  const sortedByTokens = rows.slice().sort((a, b) => b.totalTokens - a.totalTokens);
  const sortedTokenValues = rows.map((row) => row.totalTokens).sort((a, b) => a - b);
  const averageTokens = rows.reduce((sum, row) => sum + row.totalTokens, 0) / rows.length;
  const middleIndex = Math.floor(sortedTokenValues.length / 2);
  const medianTokens = sortedTokenValues.length % 2 === 1
    ? sortedTokenValues[middleIndex]
    : (sortedTokenValues[middleIndex - 1] + sortedTokenValues[middleIndex]) / 2;
  const rowsWithSpan = rows.filter((row) => Number.isFinite(row.spanMs) && row.spanMs > 0);
  const averageSpanMs = rowsWithSpan.length
    ? rowsWithSpan.reduce((sum, row) => sum + row.spanMs, 0) / rowsWithSpan.length
    : null;
  const peakSession = sortedByTokens[0] || null;
  const longestSession = rowsWithSpan.length
    ? rowsWithSpan.slice().sort((a, b) => (b.spanMs || 0) - (a.spanMs || 0))[0]
    : null;
  const alerts = [];
  if (peakSession) {
    alerts.push({
      type: "peak",
      title: peakSession.title,
      totalTokens: peakSession.totalTokens,
      spanMs: peakSession.spanMs,
      updatedAt: peakSession.updatedAt
    });
  }
  if (longestSession && (!peakSession || longestSession.id !== peakSession.id)) {
    alerts.push({
      type: "longest",
      title: longestSession.title,
      totalTokens: longestSession.totalTokens,
      spanMs: longestSession.spanMs,
      updatedAt: longestSession.updatedAt
    });
  }
  return {
    sessionCount: rows.length,
    averageTokens,
    medianTokens,
    averageSpanMs,
    peakSession,
    longestSession,
    alerts: alerts.slice(0, 2)
  };
}

function beijingHourOfTs(timestamp) {
  const ms = Number(timestamp) || 0;
  return new Date(ms + 8 * 60 * 60 * 1000).getUTCHours();
}

function beijingWeekdayIndexOfTs(timestamp) {
  const ms = Number(timestamp) || 0;
  return (new Date(ms + 8 * 60 * 60 * 1000).getUTCDay() + 6) % 7;
}

function isoDateBeijing(timestamp) {
  const ms = Number(timestamp) || 0;
  return new Date(ms + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function weekdayLabelFromIndex(index) {
  return ["周一", "周二", "周三", "周四", "周五", "周六", "周日"][index] || "--";
}

function formatMonthDay(dateKey) {
  const text = String(dateKey || "");
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text.slice(5).replace("-", "/") : text;
}

function ensureActivityDay(activityDayMap, dateKey, weekdayIndex) {
  if (!activityDayMap.has(dateKey)) {
    activityDayMap.set(dateKey, {
      dateKey,
      weekday: weekdayIndex,
      weekdayLabel: weekdayLabelFromIndex(weekdayIndex),
      dateLabel: formatMonthDay(dateKey),
      totalTokens: 0,
      hours: Array.from({ length: 24 }, (_, hour) => ({
        key: `${dateKey}-${String(hour).padStart(2, "0")}`,
        label: `${String(hour).padStart(2, "0")}:00`,
        hour,
        totalTokens: 0
      }))
    });
  }
  return activityDayMap.get(dateKey);
}

function buildActivityPattern(hourBuckets, weekdayBuckets, activityDayMap) {
  const hours = Array.from({ length: 24 }, (_, hour) => ({
    key: String(hour).padStart(2, "0"),
    label: `${String(hour).padStart(2, "0")}:00`,
    hour,
    totalTokens: Math.max(0, Number(hourBuckets[hour]) || 0)
  }));
  const weekdayLabels = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
  const weekdays = weekdayLabels.map((label, index) => ({
    key: String(index),
    label,
    weekday: index,
    totalTokens: Math.max(0, Number(weekdayBuckets[index]) || 0)
  }));
  const recentDays = Array.from(activityDayMap.values())
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
    .slice(0, 7)
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
    .map((day) => ({
      key: day.dateKey,
      dateKey: day.dateKey,
      label: day.weekdayLabel,
      weekday: day.weekday,
      weekdayLabel: day.weekdayLabel,
      dateLabel: day.dateLabel,
      fullLabel: `${day.weekdayLabel} ${day.dateLabel}`,
      totalTokens: Math.max(0, Number(day.totalTokens) || 0)
    }));
  const totalTokens = hours.reduce((sum, row) => sum + row.totalTokens, 0);
  const peakHour = hours.slice().sort((a, b) => b.totalTokens - a.totalTokens)[0] || null;
  const peakWeekday = weekdays.slice().sort((a, b) => b.totalTokens - a.totalTokens)[0] || null;
  const nightTokens = hours
    .filter((row) => row.hour < 6 || row.hour >= 22)
    .reduce((sum, row) => sum + row.totalTokens, 0);
  const latestDay = recentDays.length ? recentDays[recentDays.length - 1] : null;
  const latestDayHours = latestDay && activityDayMap.has(latestDay.dateKey)
    ? activityDayMap.get(latestDay.dateKey).hours.map((row) => ({
        ...row,
        totalTokens: Math.max(0, Number(row.totalTokens) || 0)
      }))
    : [];
  const latestDayPeakHour = latestDayHours.slice().sort((a, b) => b.totalTokens - a.totalTokens)[0] || null;
  const dayHours = Object.fromEntries(
    recentDays.map((day) => [
      day.dateKey,
      (activityDayMap.get(day.dateKey)?.hours || []).map((row) => ({
        ...row,
        totalTokens: Math.max(0, Number(row.totalTokens) || 0)
      }))
    ])
  );
  return {
    hours,
    weekdays,
    recentDays,
    latestDateKey: latestDay ? latestDay.dateKey : null,
    latestDay,
    latestDayHours,
    latestDayPeakHour,
    dayHours,
    totalTokens,
    peakHour,
    peakWeekday,
    nightShare: totalTokens > 0 ? nightTokens / totalTokens : null
  };
}

function buildDaySessionHighlights(rows, limit = 3) {
  const byDay = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || !row.dayKey) {
      continue;
    }
    const existing = byDay.get(row.dayKey) || [];
      existing.push({
        id: row.id,
        title: row.title,
        hasBreakdown: Boolean(Number(row.inputTokens) || Number(row.outputTokens) || Number(row.cachedTokens)),
        totalTokens: Math.max(0, Number(row.totalTokens) || 0),
        inputTokens: Math.max(0, Number(row.inputTokens) || 0),
        outputTokens: Math.max(0, Number(row.outputTokens) || 0),
        cachedTokens: Math.max(0, Number(row.cachedTokens) || 0),
        freshInputTokens: Math.max(0, Number(row.freshInputTokens) || 0),
      category: row.category || "其他",
      projectId: row.projectId || null,
      project: row.project || row.cwdDisplay || row.cwd || "",
      modelId: row.modelId || null,
      model: row.model || "未识别",
      spanMs: Number.isFinite(Number(row.spanMs)) ? Math.max(0, Number(row.spanMs)) : null,
      updatedAt: row.updatedAt || null
    });
    byDay.set(row.dayKey, existing);
  }
  const result = {};
  for (const [dayKey, dayRows] of byDay.entries()) {
    result[dayKey] = dayRows
      .sort((a, b) => b.totalTokens - a.totalTokens)
      .slice(0, limit);
  }
  return result;
}

function normalizeToolLabel(value) {
  const text = String(value || "").trim();
  if (!text) {
    return "未识别";
  }
  return text
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function classifyToolBucket(name) {
  const normalized = normalizeModelKey(name);
  if (/^(apply_patch|exec_command|write_stdin)$/.test(normalized)) {
    return { id: "code", label: "代码工具", color: "#ae95ff" };
  }
  if (/^(search_query|open|click|find|tool_search|browser)/.test(normalized)) {
    return { id: "browse", label: "浏览检索", color: "#73e6f7" };
  }
  if (/^(imagegen|view_image|screenshot|image_query)/.test(normalized)) {
    return { id: "image", label: "图片工具", color: "#ff90c0" };
  }
  if (/^(render_docx|render_table|render_chart|render_artifact|validate_artifact|export_artifact_package|deploy)/.test(normalized)) {
    return { id: "artifact", label: "文档报表", color: "#ffd669" };
  }
  return { id: "other", label: "其他工具", color: "#a9bac7" };
}

function buildToolUsage(toolEvents, monthStart, nowMs = Date.now()) {
  const bucketMap = new Map();
  const overallToolMap = new Map();
  const recentDayMap = new Map();
  const dayMs = 24 * 60 * 60 * 1000;
  const recentStart = startOfBeijingDay(nowMs) - 6 * dayMs;
  let totalCalls = 0;
  const activeSessions = new Set();
  for (const row of Array.isArray(toolEvents) ? toolEvents : []) {
    if (!row || !Number.isFinite(Number(row.ts))) {
      continue;
    }
    const eventTs = Number(row.ts);
    const bucket = classifyToolBucket(row.name);
    if (eventTs >= recentStart) {
      const dayKey = isoDateBeijing(eventTs);
      const dayRow = recentDayMap.get(dayKey) || {
        key: dayKey,
        calls: 0,
        sessions: new Set(),
        buckets: new Map()
      };
      dayRow.calls += 1;
      if (row.sessionId) {
        dayRow.sessions.add(row.sessionId);
      }
      dayRow.buckets.set(bucket.id, {
        id: bucket.id,
        label: bucket.label,
        color: bucket.color,
        calls: (dayRow.buckets.get(bucket.id)?.calls || 0) + 1
          ,
        sessions: (() => {
          const existingSessions = dayRow.buckets.get(bucket.id)?.sessions;
          const next = existingSessions instanceof Set ? existingSessions : new Set();
          if (row.sessionId) {
            next.add(row.sessionId);
          }
          return next;
        })()
      });
      recentDayMap.set(dayKey, dayRow);
    }
    if (eventTs < monthStart) {
      continue;
    }
    const bucketRow = bucketMap.get(bucket.id) || {
      id: bucket.id,
      label: bucket.label,
      color: bucket.color,
      calls: 0,
      sessions: new Set(),
      tools: new Map()
    };
    bucketRow.calls += 1;
    totalCalls += 1;
    if (row.sessionId) {
      bucketRow.sessions.add(row.sessionId);
      activeSessions.add(row.sessionId);
    }
    const toolKey = normalizeModelKey(row.name);
    bucketRow.tools.set(toolKey, (bucketRow.tools.get(toolKey) || 0) + 1);
    overallToolMap.set(toolKey, {
      key: toolKey,
      label: normalizeToolLabel(row.name),
      calls: (overallToolMap.get(toolKey)?.calls || 0) + 1
    });
    bucketMap.set(bucket.id, bucketRow);
  }
  const rows = Array.from(bucketMap.values())
    .map((row) => {
      const topTools = Array.from(row.tools.entries())
        .map(([toolKey, calls]) => ({
          key: toolKey,
          label: normalizeToolLabel(toolKey),
          calls
        }))
        .sort((a, b) => b.calls - a.calls)
        .slice(0, 2);
      return {
        id: row.id,
        label: row.label,
        color: row.color,
        calls: row.calls,
        sessionCount: row.sessions.size,
        percent: totalCalls > 0 ? (row.calls / totalCalls) * 100 : 0,
        topTools
      };
    })
    .sort((a, b) => b.calls - a.calls);
  const topTool = Array.from(overallToolMap.values()).sort((a, b) => b.calls - a.calls)[0] || null;
  const recentDays = [];
  for (let cursor = recentStart; cursor <= startOfBeijingDay(nowMs); cursor += dayMs) {
    const dayKey = isoDateBeijing(cursor);
    const dayRow = recentDayMap.get(dayKey);
    const topBucket = dayRow
      ? Array.from(dayRow.buckets.values()).sort((a, b) => b.calls - a.calls)[0] || null
      : null;
    recentDays.push({
      key: dayKey,
      label: dayKey.slice(5).replace("-", "/"),
      calls: dayRow ? dayRow.calls : 0,
      sessionCount: dayRow ? dayRow.sessions.size : 0,
      topBucket
    });
  }
  const peakDay = recentDays.slice().sort((a, b) => b.calls - a.calls)[0] || null;
  const recent7TotalCalls = recentDays.reduce((sum, row) => sum + Math.max(0, Number(row.calls) || 0), 0);
  const recent7ActiveSessions = new Set(
    Array.from(recentDayMap.values()).flatMap((row) => Array.from(row.sessions))
  ).size;
  const scopeIds = new Set([
    ...bucketMap.keys(),
    ...Array.from(recentDayMap.values()).flatMap((row) => Array.from(row.buckets.keys()))
  ]);
  const scopes = {};
  for (const scopeId of scopeIds) {
    const monthRow = bucketMap.get(scopeId);
    const recentScopeDays = [];
    for (let cursor = recentStart; cursor <= startOfBeijingDay(nowMs); cursor += dayMs) {
      const dayKey = isoDateBeijing(cursor);
      const dayBucket = recentDayMap.get(dayKey)?.buckets.get(scopeId) || null;
      recentScopeDays.push({
        key: dayKey,
        label: dayKey.slice(5).replace("-", "/"),
        calls: dayBucket ? dayBucket.calls : 0,
        sessionCount: dayBucket && dayBucket.sessions instanceof Set ? dayBucket.sessions.size : 0
      });
    }
    const scopePeakDay = recentScopeDays.slice().sort((a, b) => b.calls - a.calls)[0] || null;
    scopes[scopeId] = {
      id: scopeId,
      label: monthRow ? monthRow.label : (recentDayMap.values().next().value?.buckets.get(scopeId)?.label || "其他工具"),
      color: monthRow ? monthRow.color : (recentDayMap.values().next().value?.buckets.get(scopeId)?.color || "#a9bac7"),
      calls: monthRow ? monthRow.calls : 0,
      sessionCount: monthRow ? monthRow.sessions.size : 0,
      topTools: monthRow
        ? Array.from(monthRow.tools.entries())
          .map(([toolKey, calls]) => ({
            key: toolKey,
            label: normalizeToolLabel(toolKey),
            calls
          }))
          .sort((a, b) => b.calls - a.calls)
          .slice(0, 2)
        : [],
      recentDays: recentScopeDays,
      recent7TotalCalls: recentScopeDays.reduce((sum, row) => sum + Math.max(0, Number(row.calls) || 0), 0),
      recent7ActiveSessions: new Set(
        recentScopeDays.flatMap((row) => {
          const bucket = recentDayMap.get(row.key)?.buckets.get(scopeId);
          return bucket && bucket.sessions instanceof Set ? Array.from(bucket.sessions) : [];
        })
      ).size,
      peakDay: scopePeakDay
    };
  }
  return {
    period: "month",
    totalCalls,
    activeSessions: activeSessions.size,
    uniqueTools: overallToolMap.size,
    topTool,
    rows,
    recentDays,
    recent7TotalCalls,
    recent7ActiveSessions,
    peakDay,
    scopes
  };
}

function buildDayToolHighlights(toolEvents, limit = 3) {
  const byDay = new Map();
  for (const row of Array.isArray(toolEvents) ? toolEvents : []) {
    if (!row || !Number.isFinite(Number(row.ts))) {
      continue;
    }
    const dayKey = isoDateBeijing(row.ts);
    const bucket = classifyToolBucket(row.name);
    const dayBuckets = byDay.get(dayKey) || new Map();
    const existing = dayBuckets.get(bucket.id) || {
      id: bucket.id,
      label: bucket.label,
      color: bucket.color,
      calls: 0,
      sessions: new Set(),
      tools: new Map(),
      modelIds: new Set(),
      projectIds: new Set()
    };
    existing.calls += 1;
    if (row.sessionId) {
      existing.sessions.add(row.sessionId);
    }
    if (row.modelId) {
      existing.modelIds.add(row.modelId);
    }
    if (row.projectId) {
      existing.projectIds.add(row.projectId);
    }
    const toolKey = normalizeModelKey(row.name);
    existing.tools.set(toolKey, {
      key: toolKey,
      label: normalizeToolLabel(row.name),
      calls: (existing.tools.get(toolKey)?.calls || 0) + 1
    });
    dayBuckets.set(bucket.id, existing);
    byDay.set(dayKey, dayBuckets);
  }
  const result = {};
  for (const [dayKey, dayBuckets] of byDay.entries()) {
    result[dayKey] = Array.from(dayBuckets.values())
      .map((row) => ({
        id: row.id,
        label: row.label,
        color: row.color,
        calls: row.calls,
        sessionCount: row.sessions.size,
        topTools: Array.from(row.tools.values()).sort((a, b) => b.calls - a.calls).slice(0, 2),
        modelIds: Array.from(row.modelIds),
        projectIds: Array.from(row.projectIds)
      }))
      .sort((a, b) => b.calls - a.calls)
      .slice(0, limit);
  }
  return result;
}

function buildSessionToolSummary(toolEvents, limit = 2) {
  const bucketMap = new Map();
  const toolMap = new Map();
  let totalCalls = 0;
  for (const event of Array.isArray(toolEvents) ? toolEvents : []) {
    if (!event || !event.name) {
      continue;
    }
    totalCalls += 1;
    const bucket = classifyToolBucket(event.name);
    bucketMap.set(bucket.id, {
      id: bucket.id,
      label: bucket.label,
      color: bucket.color,
      calls: (bucketMap.get(bucket.id)?.calls || 0) + 1
    });
    const toolKey = normalizeModelKey(event.name);
    toolMap.set(toolKey, {
      key: toolKey,
      label: normalizeToolLabel(event.name),
      calls: (toolMap.get(toolKey)?.calls || 0) + 1
    });
  }
  const topBucket = Array.from(bucketMap.values()).sort((a, b) => b.calls - a.calls)[0] || null;
  const topTools = Array.from(toolMap.values())
    .sort((a, b) => b.calls - a.calls)
    .slice(0, limit);
  return {
    totalCalls,
    topBucket,
    topTools
  };
}

function buildOfficialDerived(official, now = new Date()) {
  const daily = Array.isArray(official.dailyUsageBuckets)
    ? official.dailyUsageBuckets.slice().sort((a, b) => a.startDate.localeCompare(b.startDate))
    : [];
  const weekly = Array.isArray(official.weeklyUsageBuckets)
    ? official.weeklyUsageBuckets.slice().sort((a, b) => a.startDate.localeCompare(b.startDate))
    : [];
  const cumulativeDaily = Array.isArray(official.cumulativeDailyUsageBuckets)
    ? official.cumulativeDailyUsageBuckets.slice().sort((a, b) => a.startDate.localeCompare(b.startDate))
    : [];
  const todayKey = now.toISOString().slice(0, 10);
  const currentMonthKey = todayKey.slice(0, 7);
  const dailyMap = new Map(daily.map((row) => [row.startDate, Math.max(0, Number(row.tokens) || 0)]));
  const todayTotal = dailyMap.has(todayKey) ? dailyMap.get(todayKey) : null;
  const last7Total = daily
    .slice(-7)
    .reduce((sum, row) => sum + Math.max(0, Number(row.tokens) || 0), 0);
  const monthTotal = daily
    .filter((row) => isoMonthUtc(row.startDate) === currentMonthKey)
    .reduce((sum, row) => sum + Math.max(0, Number(row.tokens) || 0), 0);
  const allTimeTotal = Math.max(0, Number(official.summary && official.summary.totalTextTokens) || 0);
  const latestDailyDate = daily.length ? daily[daily.length - 1].startDate : null;

  return {
    totals: {
      today: todayTotal == null ? null : usageFromTotal(todayTotal),
      last7Days: daily.length ? usageFromTotal(last7Total) : null,
      month: daily.length ? usageFromTotal(monthTotal) : null,
      allTime: allTimeTotal > 0 ? usageFromTotal(allTimeTotal) : null
    },
    timeline: {
      total: {
        day: buildTimelineRowsFromTotalBuckets(daily, "day", 31),
        week: buildTimelineRowsFromTotalBuckets(weekly, "week", 12),
        month: buildTimelineRowsFromTotalBuckets(cumulativeDaily, "day", 31),
        year: []
      }
    },
    availability: {
      hasTodayBucket: todayTotal != null,
      latestDailyDate,
      dailyCount: daily.length,
      weeklyCount: weekly.length
    }
  };
}

function mergeTimelineRows(primaryRows, breakdownRows) {
  const breakdownMap = new Map((breakdownRows || []).map((row) => [row.key, row]));
  return (primaryRows || []).map((row) => {
    const totalTokens = Math.max(0, Number(row.totalTokens) || 0);
    const breakdown = breakdownMap.get(row.key);
    if (!breakdown) {
      return {
        ...row,
        inputTokens: 0,
        outputTokens: 0,
        cachedTokens: 0
      };
    }
    const localTotal = Math.max(0, Number(breakdown.totalTokens) || 0);
    if (!localTotal || !totalTokens) {
      return {
        ...row,
        inputTokens: 0,
        outputTokens: 0,
        cachedTokens: 0
      };
    }
    const ratio = totalTokens / localTotal;
    return {
      ...row,
      inputTokens: Math.round((Number(breakdown.inputTokens) || 0) * ratio),
      outputTokens: Math.round((Number(breakdown.outputTokens) || 0) * ratio),
      cachedTokens: Math.round((Number(breakdown.cachedTokens) || 0) * ratio)
    };
  });
}

function mergeTimelineRowsWithLocalTail(primaryRows, breakdownRows) {
  const mergedRows = mergeTimelineRows(primaryRows, breakdownRows);
  const mergedKeys = new Set(mergedRows.map((row) => row.key));
  const latestPrimaryKey = Array.isArray(primaryRows) && primaryRows.length
    ? primaryRows[primaryRows.length - 1].key
    : null;
  const localTailRows = (Array.isArray(breakdownRows) ? breakdownRows : [])
    .filter((row) => {
      if (!row || !row.key || mergedKeys.has(row.key)) {
        return false;
      }
      if (!latestPrimaryKey) {
        return true;
      }
      return String(row.key) > String(latestPrimaryKey);
    })
    .map((row) => ({
      key: row.key,
      label: row.label,
      fullLabel: row.fullLabel,
      totalTokens: Math.max(0, Number(row.totalTokens) || 0),
      inputTokens: Math.max(0, Number(row.inputTokens) || 0),
      outputTokens: Math.max(0, Number(row.outputTokens) || 0),
      cachedTokens: Math.max(0, Number(row.cachedTokens) || 0),
      localTail: true
    }));
  return {
    rows: mergedRows.concat(localTailRows),
    appendedKeys: localTailRows.map((row) => row.key)
  };
}

function buildMergedTimeline(officialTimeline, localTimeline, officialOk) {
  const totalDayMerge = officialOk && officialTimeline.total.day.length
    ? mergeTimelineRowsWithLocalTail(officialTimeline.total.day, localTimeline.total.day)
    : {
        rows: localTimeline.total.day,
        appendedKeys: []
      };
  const totalDay = totalDayMerge.rows;
  const totalWeek = officialOk && officialTimeline.total.week.length
    ? mergeTimelineRows(officialTimeline.total.week, localTimeline.total.week)
    : localTimeline.total.week;
  return {
    metrics: {
      total: {
        day: totalDay,
        week: totalWeek,
        month: localTimeline.total.month,
        year: localTimeline.total.year
      },
      input: localTimeline.input,
      output: localTimeline.output,
      cached: localTimeline.cached
    },
    sources: {
      day: {
        total: officialOk && officialTimeline.total.day.length
          ? (totalDayMerge.appendedKeys.length ? "official_vs_local" : "official")
          : "local_fallback",
        input: "local_breakdown",
        output: "local_breakdown",
        cached: "local_breakdown"
      },
      week: {
        total: officialOk && officialTimeline.total.week.length ? "official" : "local_fallback",
        input: "local_breakdown",
        output: "local_breakdown",
        cached: "local_breakdown"
      },
      month: {
        total: "local_fallback",
        input: "local_breakdown",
        output: "local_breakdown",
        cached: "local_breakdown"
      },
      year: {
        total: "local_fallback",
        input: "local_breakdown",
        output: "local_breakdown",
        cached: "local_breakdown"
      }
    },
    localTailKeys: {
      day: totalDayMerge.appendedKeys
    }
  };
}

function pickMergedUsage(primary, fallback) {
  return primary && Number.isFinite(Number(primary.total_tokens)) ? primary : fallback;
}

function pickArchivedOfficialTotal(snapshot, key) {
  if (!snapshot || !snapshot.merged || !snapshot.merged.totals || !snapshot.merged.totals[key]) {
    return null;
  }
  return normalizeUsage(snapshot.merged.totals[key]);
}

function buildSessionEnvelopeFilename() {
  return ["auth", "json"].join(".");
}

function readSessionEnvelope(codexHome) {
  const sessionEnvelopePath = path.join(codexHome, buildSessionEnvelopeFilename());
  return readJson(sessionEnvelopePath, null);
}

function decodeJwtClaims(token) {
  try {
    if (!token || typeof token !== "string") {
      return null;
    }
    const [, payload] = token.split(".");
    if (!payload) {
      return null;
    }
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

function uniqueNonEmpty(values) {
  return [...new Set(
    (Array.isArray(values) ? values : [])
      .map((value) => (value == null ? null : String(value).trim()))
      .filter(Boolean)
  )];
}

function readSessionCredential(codexHome) {
  const sessionEnvelope = readSessionEnvelope(codexHome);
  const tokens = sessionEnvelope && sessionEnvelope.tokens && typeof sessionEnvelope.tokens === "object" ? sessionEnvelope.tokens : {};
  const idClaims = decodeJwtClaims(tokens.id_token);
  const accessClaims = decodeJwtClaims(tokens.access_token);
  const authClaims = (idClaims && idClaims["https://api.openai.com/auth"]) || (accessClaims && accessClaims["https://api.openai.com/auth"]) || {};
  const organizations = Array.isArray(authClaims.organizations) ? authClaims.organizations : [];
  return {
    sessionToken: tokens.access_token || null,
    sessionAccountId: tokens.account_id || authClaims.chatgpt_account_id || null,
    accountUserId: firstNonEmpty(
      authClaims.chatgpt_account_user_id,
      accessClaims && accessClaims["https://api.openai.com/auth"] && accessClaims["https://api.openai.com/auth"].chatgpt_account_user_id
    ),
    organizationIds: uniqueNonEmpty(organizations.map((org) => org && org.id)),
    defaultOrganizationId: firstNonEmpty(...organizations.filter((org) => org && org.is_default).map((org) => org.id)),
    chatgptUserId: firstNonEmpty(authClaims.chatgpt_user_id, accessClaims && accessClaims["https://api.openai.com/auth"] && accessClaims["https://api.openai.com/auth"].chatgpt_user_id)
  };
}

function firstNonEmpty(...values) {
  for (const value of values) {
    if (value == null) {
      continue;
    }
    const text = String(value).trim();
    if (text) {
      return text;
    }
  }
  return null;
}

function parseResetMs(value) {
  if (value == null || value === "") {
    return 0;
  }
  if (typeof value === "string" && !/^\d+(\.\d+)?$/.test(value)) {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return 0;
  }
  if (numeric > 1000000000000) {
    return numeric;
  }
  if (numeric > 1000000000) {
    return numeric * 1000;
  }
  return 0;
}

function parseWindowMinutes(raw) {
  if (!raw || typeof raw !== "object") {
    return 0;
  }
  const direct = Number(raw.window_minutes ?? raw.windowMinutes ?? raw.limit_window_minutes ?? raw.limitWindowMinutes);
  if (Number.isFinite(direct) && direct > 0) {
    return direct;
  }
  const seconds = Number(raw.limit_window_seconds ?? raw.limitWindowSeconds);
  if (Number.isFinite(seconds) && seconds > 0) {
    return Math.round(seconds / 60);
  }
  return 0;
}

function buildQuotaWindow(raw, nowMs) {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const windowMinutes = parseWindowMinutes(raw);
  const resetMs = parseResetMs(raw.resets_at ?? raw.reset_at ?? raw.resetAt);
  if (windowMinutes <= 0 || resetMs <= 0) {
    return null;
  }
  const usedPercent = Math.max(0, Math.min(100, Number(raw.used_percent ?? raw.usedPercent) || 0));
  const remainingSeconds = Math.max(0, Math.floor((resetMs - nowMs) / 1000));
  return {
    usedPercent,
    remainingPercent: Math.max(0, 100 - usedPercent),
    windowMinutes,
    resetsAt: safeIso(resetMs),
    remainingSeconds,
    stale: resetMs <= nowMs
  };
}

function isValidQuotaWindow(raw) {
  return Boolean(buildQuotaWindow(raw, Date.now()));
}

function truncateJsonLabel(value, fallback = "--") {
  if (value == null) {
    return fallback;
  }
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (typeof value === "object") {
    if (typeof value.enabled === "boolean") {
      return value.enabled ? "已启用" : "已关闭";
    }
    const picked = firstNonEmpty(
      value.label,
      value.name,
      value.title,
      value.status,
      value.state,
      value.type,
      value.plan_type,
      value.planType,
      value.description,
      value.reason
    );
    if (picked) {
      return picked;
    }
  }
  const compact = JSON.stringify(value);
  if (!compact) {
    return fallback;
  }
  return compact.length > 80 ? `${compact.slice(0, 80)}...` : compact;
}

function normalizeMetaField(value) {
  if (value == null) {
    return null;
  }
  if (typeof value === "object") {
    if (Object.prototype.hasOwnProperty.call(value, "has_credits")) {
      return {
        label: value.has_credits ? "有 Credits" : "无 Credits",
        raw: value
      };
    }
    if (Object.prototype.hasOwnProperty.call(value, "reached")) {
      return {
        label: value.reached ? "已触发" : "未触发",
        raw: value
      };
    }
  }
  return {
    label: truncateJsonLabel(value),
    raw: value
  };
}

function normalizeAdditionalRateLimits(input, nowMs) {
  const rows = Array.isArray(input) ? input : [];
  return rows.map((item, index) => {
    const nestedRateLimit = item && typeof item === "object"
      ? (item.rate_limit || item.rateLimit || null)
      : null;
    const primary = buildQuotaWindow(
      nestedRateLimit && typeof nestedRateLimit === "object"
        ? (nestedRateLimit.primary_window || nestedRateLimit.primaryWindow || null)
        : item,
      nowMs
    );
    const secondary = buildQuotaWindow(
      nestedRateLimit && typeof nestedRateLimit === "object"
        ? (nestedRateLimit.secondary_window || nestedRateLimit.secondaryWindow || null)
        : null,
      nowMs
    );
    const window = primary || secondary;
    return {
      name: firstNonEmpty(
        item && item.limit_name,
        item && item.limitName,
        item && item.name,
        item && item.model,
        item && item.label,
        item && item.type
      ) || `限制 ${index + 1}`,
      limitName: firstNonEmpty(item && item.limit_name, item && item.limitName, item && item.name) || null,
      meteredFeature: firstNonEmpty(item && item.metered_feature, item && item.meteredFeature) || null,
      primary,
      secondary,
      usedPercent: window ? window.usedPercent : 0,
      remainingPercent: window ? window.remainingPercent : 0,
      windowMinutes: window ? window.windowMinutes : parseWindowMinutes(item),
      resetsAt: window ? window.resetsAt : safeIso(parseResetMs(item && (item.resets_at ?? item.reset_at ?? item.resetAt))),
      remainingSeconds: window ? window.remainingSeconds : 0,
      stale: window ? window.stale : false
    };
  }).filter((row) => row.primary || row.secondary || row.windowMinutes > 0 || row.resetsAt || row.usedPercent > 0);
}

function pickAdditionalQuota(rows, matcher) {
  const list = Array.isArray(rows) ? rows : [];
  const match = list.find((row) => matcher(row));
  if (!match || (!match.primary && !match.secondary)) {
    return null;
  }
  return {
    label: match.name || match.limitName || null,
    limitName: match.limitName || match.name || null,
    meteredFeature: match.meteredFeature || null,
    primary: match.primary || null,
    secondary: match.secondary || null
  };
}

async function fetchOfficialJson(codexHome, requestPath, options = {}) {
  if (options.enabled === false) {
    return {
      ok: false,
      reason: "disabled"
    };
  }

  const credential = readSessionCredential(codexHome);
  const sessionToken = credential.sessionToken;
  const sessionAccountId = credential.sessionAccountId;
  if (!sessionToken) {
    return {
      ok: false,
      reason: "missing_session_credential"
    };
  }

  try {
    const response = await new Promise((resolve, reject) => {
      const req = https.request({
        hostname: "chatgpt.com",
        path: `/backend-api${requestPath}`,
        method: options.method || "GET",
        headers: {
          Authorization: `Bearer ${sessionToken}`,
          Accept: "application/json",
          ...(sessionAccountId ? { "ChatGPT-Account-Id": sessionAccountId } : {}),
          "User-Agent": DESKTOP_USER_AGENT
        }
      }, (res) => {
        let rawBody = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          rawBody += chunk;
        });
        res.on("end", () => {
          let parsedBody = null;
          try {
            parsedBody = rawBody ? JSON.parse(rawBody) : null;
          } catch {
            parsedBody = null;
          }
          resolve({
            status: Number(res.statusCode) || 0,
            ok: Boolean(res.statusCode && res.statusCode >= 200 && res.statusCode < 300),
            rawBody,
            parsedBody
          });
        });
      });
      req.on("error", reject);
      req.setTimeout(OFFICIAL_PROFILE_TIMEOUT_MS, () => {
        req.destroy(Object.assign(new Error(`Official profile fetch timed out after ${OFFICIAL_PROFILE_TIMEOUT_MS}ms`), { name: "AbortError" }));
      });
      req.end();
    });
    if (!response.ok) {
      const isCloudflareChallenge = response.status === 403
        && /challenge-platform|Enable JavaScript and cookies to continue|__cf_chl/i.test(response.rawBody);
      return {
        ok: false,
        reason: isCloudflareChallenge ? "cloudflare_challenge" : "http_error",
        status: response.status,
        detail: firstNonEmpty(
          response.parsedBody && response.parsedBody.detail,
          response.parsedBody && response.parsedBody.message,
          response.parsedBody && response.parsedBody.error && response.parsedBody.error.message
        ),
        bodyPreview: response.rawBody.slice(0, 240)
      };
    }
    return {
      ok: true,
      fetchedAt: new Date().toISOString(),
      payload: response.parsedBody,
      accountId: sessionAccountId
    };
  } catch (error) {
    if (error && error.name == "AbortError") {
      return {
        ok: false,
        reason: "timeout",
        message: `Official profile fetch timed out after ${OFFICIAL_PROFILE_TIMEOUT_MS}ms`
      };
    }
    return {
      ok: false,
      reason: "network_error",
      message: String(error && error.message ? error.message : error)
    };
  }
}

function mapOfficialUsageBuckets(rows) {
  return Array.isArray(rows)
    ? rows.map((row) => ({
        startDate: String(row.start_date || row.startDate || ""),
        tokens: Math.max(0, Number(row.tokens) || 0)
      })).filter((row) => row.startDate)
    : [];
}

async function fetchOfficialAccountsCheck(codexHome, options = {}) {
  const versionedResult = await fetchOfficialJson(
    codexHome,
    `/accounts/check/${OFFICIAL_ACCOUNTS_CHECK_VERSION}`,
    options
  );
  const result = versionedResult.ok
    ? versionedResult
    : await fetchOfficialJson(codexHome, "/wham/accounts/check", options);
  if (!result.ok) {
    return result;
  }
  const payload = result.payload || {};
  const accounts = Array.isArray(payload.accounts)
    ? payload.accounts
    : payload.accounts && typeof payload.accounts === "object"
      ? Object.entries(payload.accounts).map(([id, row]) => ({
          id,
          ...(row && typeof row === "object" ? row : {})
        }))
      : [];
  const accountOrdering = Array.isArray(payload.account_ordering) ? payload.account_ordering.map(String) : [];
  const rawNormalizedAccounts = accounts.map((row) => {
    const account = row && row.account && typeof row.account === "object" ? row.account : row;
    return {
      rowId: firstNonEmpty(row && row.id) || null,
      id: firstNonEmpty(row && row.id, account && account.account_id) || null,
      accountId: firstNonEmpty(account && account.account_id, row && row.account_id) || null,
      accountUserId: firstNonEmpty(
        account && account.account_user_id,
        row && row.account_user_id,
        row && row.accountUserId
      ) || null,
      organizationId: firstNonEmpty(account && account.organization_id, row && row.organization_id) || null,
      name: firstNonEmpty(account && account.name, row && row.name) || null,
      structure: firstNonEmpty(account && account.structure, row && row.structure) || "unknown",
      workspaceType: firstNonEmpty(account && account.workspace_type, row && row.workspace_type) || null,
      planType: firstNonEmpty(account && account.plan_type, row && row.plan_type, row && row.planType) || null,
      accountUserRole: firstNonEmpty(account && account.account_user_role, row && row.account_user_role, row && row.accountUserRole) || null,
      entitlement: row && row.entitlement ? row.entitlement : null
    };
  }).filter((row) => row.id || row.accountId);
  const defaultAccountId = firstNonEmpty(
    payload.default_account_id,
    payload.defaultAccountId,
    accountOrdering[0],
    rawNormalizedAccounts.find((row) => row.rowId === "default")?.accountId,
    rawNormalizedAccounts[0]?.accountId,
    rawNormalizedAccounts[0]?.id
  ) || null;
  const normalizedAccountMap = new Map();
  for (const row of rawNormalizedAccounts) {
    const key = firstNonEmpty(row.accountId, row.id);
    if (!key) {
      continue;
    }
    const existing = normalizedAccountMap.get(key);
    const isDefault = defaultAccountId === row.accountId || defaultAccountId === row.id || row.rowId === "default";
    if (!existing) {
      normalizedAccountMap.set(key, {
        ...row,
        isDefault
      });
      continue;
    }
    normalizedAccountMap.set(key, {
      ...existing,
      id: existing.id || row.id,
      accountId: existing.accountId || row.accountId,
      accountUserId: existing.accountUserId || row.accountUserId,
      organizationId: existing.organizationId || row.organizationId,
      name: existing.name || row.name,
      structure: existing.structure !== "unknown" ? existing.structure : row.structure,
      workspaceType: existing.workspaceType || row.workspaceType,
      planType: existing.planType || row.planType,
      accountUserRole: existing.accountUserRole || row.accountUserRole,
      entitlement: existing.entitlement || row.entitlement,
      isDefault: existing.isDefault || isDefault
    });
  }
  const normalizedAccounts = Array.from(normalizedAccountMap.values()).sort((left, right) => {
    if (left.isDefault && !right.isDefault) {
      return -1;
    }
    if (!left.isDefault && right.isDefault) {
      return 1;
    }
    const leftOrder = accountOrdering.indexOf(firstNonEmpty(left.accountId, left.id));
    const rightOrder = accountOrdering.indexOf(firstNonEmpty(right.accountId, right.id));
    if (leftOrder !== rightOrder) {
      if (leftOrder === -1) {
        return 1;
      }
      if (rightOrder === -1) {
        return -1;
      }
      return leftOrder - rightOrder;
    }
    return String(firstNonEmpty(left.accountId, left.id)).localeCompare(String(firstNonEmpty(right.accountId, right.id)));
  });
  return {
    ok: true,
    fetchedAt: result.fetchedAt,
    defaultAccountId,
    accountOrdering,
    accounts: normalizedAccounts
  };
}

async function fetchOfficialProfile(codexHome, options = {}) {
  const result = await fetchOfficialJson(codexHome, "/wham/profiles/me", options);
  if (!result.ok) {
    return result;
  }
  const payload = result.payload || {};
  const stats = payload.stats || {};
  return {
    ok: true,
    fetchedAt: result.fetchedAt,
    profile: {
      username: payload.profile && payload.profile.username ? String(payload.profile.username) : null,
      displayName: payload.profile && payload.profile.display_name ? String(payload.profile.display_name) : null
    },
    summary: {
      totalTextTokens: Math.max(0, Number(stats.lifetime_tokens) || 0),
      peakDailyTokens: Math.max(0, Number(stats.peak_daily_tokens) || 0),
      currentStreakDays: Math.max(0, Number(stats.current_streak_days) || 0),
      longestStreakDays: Math.max(0, Number(stats.longest_streak_days) || 0),
      longestTaskDurationMs: Math.max(0, Number(stats.longest_running_turn_sec) || 0) * 1000
    },
    dailyUsageBuckets: mapOfficialUsageBuckets(stats.daily_usage_buckets),
    cumulativeDailyUsageBuckets: mapOfficialUsageBuckets(stats.cumulative_daily_usage_buckets),
    weeklyUsageBuckets: mapOfficialUsageBuckets(stats.weekly_usage_buckets)
  };
}

async function fetchOfficialUsage(codexHome, nowMs, options = {}) {
  const result = await fetchOfficialJson(codexHome, "/wham/usage", options);
  if (!result.ok) {
    return result;
  }
  const payload = result.payload || {};
  const rateLimit = payload.rate_limit || payload.rateLimit || payload;
  return {
    ok: true,
    fetchedAt: result.fetchedAt,
    accountId: firstNonEmpty(payload.account_id, payload.accountId) || null,
    userId: firstNonEmpty(payload.user_id, payload.userId) || null,
    quota: {
      primary: buildQuotaWindow(rateLimit.primary_window || rateLimit.primaryWindow || payload.primary_window || payload.primary, nowMs),
      secondary: buildQuotaWindow(rateLimit.secondary_window || rateLimit.secondaryWindow || payload.secondary_window || payload.secondary, nowMs),
      planType: firstNonEmpty(payload.plan_type, payload.planType, rateLimit.plan_type, rateLimit.planType) || null,
      credits: normalizeMetaField(payload.credits ?? rateLimit.credits ?? null),
      spendControl: normalizeMetaField(payload.spend_control ?? payload.spendControl ?? rateLimit.spend_control ?? rateLimit.spendControl ?? null),
      rateLimitReachedType: firstNonEmpty(
        payload.rate_limit_reached_type,
        payload.rateLimitReachedType,
        rateLimit.rate_limit_reached_type,
        rateLimit.rateLimitReachedType
      ) || null,
      additionalRateLimits: normalizeAdditionalRateLimits(
        payload.additional_rate_limits
          || payload.additionalRateLimits
          || rateLimit.additional_rate_limits
          || rateLimit.additionalRateLimits,
        nowMs
      )
    }
  };
}

async function fetchOfficialMonthlyUsage(codexHome, accountsCheck, usageCheck, options = {}) {
  if (options.enabled === false) {
    return {
      ok: false,
      reason: "disabled"
    };
  }
  const candidateIds = [];
  const seenCandidateIds = new Set();
  const pushCandidate = (id, kind, name = null) => {
    const normalizedId = firstNonEmpty(id);
    if (!normalizedId || !looksLikeUuid(normalizedId) || seenCandidateIds.has(normalizedId)) {
      return;
    }
    seenCandidateIds.add(normalizedId);
    candidateIds.push({
      id: normalizedId,
      kind,
      name
    });
  };
  const officialAccounts = accountsCheck && accountsCheck.ok && Array.isArray(accountsCheck.accounts)
    ? accountsCheck.accounts
    : [];
  const workspaceAccounts = officialAccounts.filter(
    (account) => account.structure !== "personal" || firstNonEmpty(account.workspaceType)
  );
  const onlyPersonalAccounts = officialAccounts.length > 0 && workspaceAccounts.length === 0;
  if (onlyPersonalAccounts) {
    const personalResult = await fetchOfficialJson(
      codexHome,
      "/subscriptions/auto_top_up/settings",
      options
    );
    if (!personalResult.ok) {
      return {
        ok: false,
        reason: "personal_monthly_settings_failed",
        status: personalResult.status || null,
        detail: personalResult.detail || null,
        message: personalResult.message || null,
        accounts: officialAccounts,
        attempts: [
          {
            id: "personal",
            kind: "personal_auto_top_up",
            ok: false,
            reason: personalResult.reason || null,
            status: personalResult.status || null,
            detail: personalResult.detail || null
          }
        ]
      };
    }
    const payload = personalResult.payload || {};
    const rawMonthlyLimit = payload.recharge_monthly_limit ?? payload.rechargeMonthlyLimit;
    const monthlyLimit = rawMonthlyLimit == null ? null : Number(rawMonthlyLimit);
    if (Number.isFinite(monthlyLimit) && monthlyLimit > 0) {
      return {
        ok: true,
        fetchedAt: personalResult.fetchedAt,
        usage: {
          currentUsage: null,
          effectiveLimit: monthlyLimit,
          usedPercent: null,
          remainingPercent: null,
          requestState: payload.is_enabled ? "自动充值已启用" : "自动充值未启用",
          accountScope: "personal_auto_top_up",
          limitConfigured: true,
          autoTopUpEnabled: Boolean(payload.is_enabled)
        }
      };
    }
    return {
      ok: true,
      fetchedAt: personalResult.fetchedAt,
      usage: {
        currentUsage: null,
        effectiveLimit: null,
        usedPercent: null,
        remainingPercent: null,
        requestState: payload.is_enabled ? "自动充值已启用" : "自动充值未启用",
        accountScope: "personal_auto_top_up",
        limitConfigured: false,
        autoTopUpEnabled: Boolean(payload.is_enabled),
        rechargeThreshold: payload.recharge_threshold ?? null,
        rechargeTarget: payload.recharge_target ?? null,
        message: "官方已返回个人月度设置，当前未配置自动充值月度上限"
      }
    };
  }
  for (const account of workspaceAccounts) {
    pushCandidate(account.accountId, account.structure || "workspace", account.name || null);
    pushCandidate(account.id, `${account.structure || "workspace"}_alias`, account.name || null);
    pushCandidate(account.organizationId, `${account.structure || "workspace"}_organization`, account.name || null);
  }
  if (!candidateIds.length) {
    return {
      ok: false,
      reason: officialAccounts.length > 0 ? "workspace_account_unavailable" : "missing_account_id",
      accounts: officialAccounts,
      attempts: []
    };
  }
  const attempts = [];
  let lastFailure = null;
  for (const candidate of candidateIds) {
    const result = await fetchOfficialJson(
      codexHome,
      `/accounts/${candidate.id}/spend-controls/current-user/monthly-usage`,
      options
    );
    attempts.push({
      id: candidate.id,
      kind: candidate.kind,
      name: candidate.name || null,
      ok: result.ok,
      reason: result.reason || null,
      status: result.status || null,
      detail: result.detail || null
    });
    if (!result.ok) {
      lastFailure = result;
      continue;
    }
    const payload = result.payload || {};
    const rawCurrentUsage = payload.current_month_usage
      ?? payload.currentMonthUsage
      ?? payload.current_usage
      ?? payload.currentUsage;
    const rawEffectiveLimit = payload.effective_monthly_limit
      ?? payload.effectiveMonthlyLimit
      ?? payload.monthly_limit
      ?? payload.monthlyLimit
      ?? payload.limit;
    const currentUsage = rawCurrentUsage == null ? null : Math.max(0, Number(rawCurrentUsage) || 0);
    const effectiveLimit = rawEffectiveLimit == null ? null : Math.max(0, Number(rawEffectiveLimit) || 0);
    const explicitUsedPercent = Number(payload.used_percent ?? payload.usedPercent);
    const usedPercent = Number.isFinite(explicitUsedPercent)
      ? Math.max(0, Math.min(100, explicitUsedPercent))
      : (currentUsage != null && effectiveLimit != null && effectiveLimit > 0
        ? Math.max(0, Math.min(100, (currentUsage / effectiveLimit) * 100))
        : null);
    return {
      ok: true,
      fetchedAt: result.fetchedAt,
      usage: {
        currentUsage,
        effectiveLimit,
        usedPercent,
        remainingPercent: usedPercent == null ? null : Math.max(0, 100 - usedPercent),
        requestState: firstNonEmpty(
          payload.workspace_request_status,
          payload.workspaceRequestStatus,
          payload.request_status,
          payload.requestStatus
        ) || null,
        accountScope: candidate.kind
      }
    };
  }
  const cloudflareChallenge = attempts.some((attempt) => attempt.reason === "cloudflare_challenge");
  if (cloudflareChallenge) {
    return {
      ok: false,
      reason: "workspace_account_challenge",
      message: "Monthly usage candidates exposed by the current login state are protected behind a browser challenge",
      detail: "Cloudflare challenge returned for one or more monthly usage account candidates",
      accounts: officialAccounts,
      attempts
    };
  }
  const workspaceRequired = attempts.some((attempt) => attempt.status === 401 && /workspace account/i.test(attempt.detail || ""));
  if (workspaceRequired) {
    return {
      ok: false,
      reason: "workspace_context_required",
      message: "Monthly usage requires a workspace account context that is not exposed by the current local login state",
      detail: "Must use workspace account for this operation",
      accounts: officialAccounts,
      attempts
    };
  }
  if (onlyPersonalAccounts) {
    return {
      ok: false,
      reason: "workspace_account_unavailable",
      message: "The current official account list only exposes personal accounts; no workspace account is available for monthly usage",
      accounts: officialAccounts,
      attempts
    };
  }
  return {
    ...(lastFailure || {
      ok: false,
      reason: "unknown"
    }),
    accounts: officialAccounts,
    attempts
  };
}

async function collectUsage(options = {}) {
  const config = readConfig();
  const codexHome = expandHome(options.codexHome || config.codexHome);
  const now = new Date();
  const nowMs = now.getTime();
  const todayStart = startOfBeijingDay(now);
  const sevenDaysStart = nowMs - 7 * 24 * 60 * 60 * 1000;
  const monthStart = startOfBeijingMonth(now);
  const files = [
    ...walkJsonlFiles(path.join(codexHome, "sessions")),
    ...walkJsonlFiles(path.join(codexHome, "archived_sessions"))
  ];

  const sessionMap = new Map();
  for (const filePath of files) {
    const parsed = await parseJsonlFile(filePath);
    const id = parsed.id || fileSessionId(filePath);
    if (!sessionMap.has(id)) {
      sessionMap.set(id, parsed);
    } else {
      mergeSession(sessionMap.get(id), parsed);
    }
  }

  const threadRows = loadThreadRows(codexHome);
  for (const row of threadRows) {
    const existing = sessionMap.get(row.id) || {
      id: row.id,
      filePaths: [],
      cwd: "",
      title: "",
      firstUserText: "",
      userTexts: [],
      toolNames: [],
      toolInputs: [],
      toolEvents: [],
      threadModel: "",
      events: []
    };
    existing.threadTitle = row.title || existing.threadTitle || "";
    existing.cwd = existing.cwd || row.cwd || "";
    existing.firstUserMessage = row.first_user_message || existing.firstUserMessage || "";
    existing.preview = row.preview || existing.preview || "";
    existing.threadModel = existing.threadModel || row.model || "";
    existing.createdAtMs = normalizeUnixMs(row.created_at_ms, row.created_at);
    existing.updatedAtMs = normalizeUnixMs(row.updated_at_ms, row.updated_at);
    existing.threadTokensUsed = Number(row.tokens_used) || 0;
    sessionMap.set(row.id, existing);
  }

  const today = emptyUsage();
  const last7Days = emptyUsage();
  const month = emptyUsage();
  const allTime = emptyUsage();
  const byCategory = new Map();
  const byModel = new Map();
  const byProject = new Map();
  const localTimelineMaps = createTimelineMaps();
  const modelTimelineMap = new Map();
  const projectTimelineMap = new Map();
  const monthlyToolEvents = [];
  const activityHourBuckets = Array.from({ length: 24 }, () => 0);
  const activityWeekdayBuckets = Array.from({ length: 7 }, () => 0);
  const activityDayMap = new Map();
  let latestPrimaryRate = null;
  let latestSecondaryRate = null;
  let latestPrimaryRateTs = 0;
  let latestSecondaryRateTs = 0;
  let latestQuotaMetaTs = 0;
  let latestPlanType = null;
  let latestRateLimitReachedType = null;
  let sampleCount = 0;
  let eventCount = 0;
  let todayConversationCount = 0;
  let todayModelReturnCount = 0;
  let primaryWindowUsage = emptyUsage();
  let secondaryWindowUsage = emptyUsage();
  const scopeWindowBounds = { todayStart, sevenDaysStart, monthStart };
  const sessionSummaries = [];
  const monthlySessionSummaries = [];
  const sessionDaySummaries = [];

  for (const session of sessionMap.values()) {
    session.toolEvents = Array.isArray(session.toolEvents) ? session.toolEvents : [];
    session.userMessageTimestamps = Array.isArray(session.userMessageTimestamps) ? session.userMessageTimestamps : [];
    session.assistantMessageTimestamps = Array.isArray(session.assistantMessageTimestamps) ? session.assistantMessageTimestamps : [];
    session.events.sort((a, b) => a.ts - b.ts);
    session.toolEvents.sort((a, b) => a.ts - b.ts);
    todayConversationCount += session.userMessageTimestamps.filter((ts) => Number.isFinite(ts) && ts >= todayStart).length;
    todayModelReturnCount += session.assistantMessageTimestamps.filter((ts) => Number.isFinite(ts) && ts >= todayStart).length;
    let previousUsage = null;
    let sessionTotal = emptyUsage();
    let sessionMonthTotal = emptyUsage();
    const sessionMonthModels = new Map();
    const sessionAllModels = new Map();
    const sessionDayUsageMap = new Map();
    const sessionCwd = session.cwd || "";
    const sessionCwdDisplay = displayPath(sessionCwd, config.pathDisplay);
    const projectMeta = normalizeProjectMeta(sessionCwd, sessionCwdDisplay);
    const classification = classifySessionDetails(session, config.categories);
    const categoryScores = classification.scores;
    const categoryId = classification.primaryCategoryId;

    for (const event of session.events) {
      eventCount += 1;
      sampleCount += 1;
      const delta = diffUsage(event.totalUsage, previousUsage, event.lastUsage);
      previousUsage = event.totalUsage;
      addUsage(allTime, delta);
      addUsage(sessionTotal, delta);
      accumulateUsageMap(sessionDayUsageMap, isoDateUtc(event.ts), delta);
      accumulateUsageMap(localTimelineMaps.day, isoDateUtc(event.ts), delta);
      accumulateUsageMap(localTimelineMaps.week, startOfUtcWeekIso(event.ts), delta);
      accumulateUsageMap(localTimelineMaps.month, isoMonthUtcFromTs(event.ts), delta);
      accumulateUsageMap(localTimelineMaps.year, isoYearUtcFromTs(event.ts), delta);
      const eventModelKey = event.model && event.model.key ? event.model.key : "unknown";
      accumulateScopedTimeline(
        modelTimelineMap,
        eventModelKey,
        {
          label: event.model && event.model.label ? event.model.label : "未识别",
          color: colorForScopedKey(eventModelKey)
        },
        event.ts,
        delta,
        scopeWindowBounds
      );
      accumulateScopedTimeline(
        projectTimelineMap,
        projectMeta.id,
        {
          label: projectMeta.label,
          color: colorForScopedKey(projectMeta.id)
        },
        event.ts,
        delta,
        scopeWindowBounds
      );
      if (event.ts >= todayStart) {
        addUsage(today, delta);
      }
      accumulateModelUsage(sessionAllModels, event.model, delta, event.ts);
      if (event.ts >= sevenDaysStart) {
        addUsage(last7Days, delta);
      }
      if (event.ts >= monthStart) {
        addUsage(month, delta);
        addUsage(sessionMonthTotal, delta);
        accumulateModelUsage(sessionMonthModels, event.model, delta, event.ts);
        const hourIndex = beijingHourOfTs(event.ts);
        const weekdayIndex = beijingWeekdayIndexOfTs(event.ts);
        const beijingDateKey = isoDateBeijing(event.ts);
        activityHourBuckets[hourIndex] += Math.max(0, Number(delta.total_tokens) || 0);
        activityWeekdayBuckets[weekdayIndex] += Math.max(0, Number(delta.total_tokens) || 0);
        const activityDay = ensureActivityDay(activityDayMap, beijingDateKey, weekdayIndex);
        activityDay.totalTokens += Math.max(0, Number(delta.total_tokens) || 0);
        activityDay.hours[hourIndex].totalTokens += Math.max(0, Number(delta.total_tokens) || 0);
      }
      if (event.rateLimits) {
        const hasValidPrimary = isValidQuotaWindow(event.rateLimits.primary);
        const hasValidSecondary = isValidQuotaWindow(event.rateLimits.secondary);
        if (hasValidPrimary && event.ts >= latestPrimaryRateTs) {
          latestPrimaryRate = event.rateLimits.primary;
          latestPrimaryRateTs = event.ts;
        }
        if (hasValidSecondary && event.ts >= latestSecondaryRateTs) {
          latestSecondaryRate = event.rateLimits.secondary;
          latestSecondaryRateTs = event.ts;
        }
        if ((hasValidPrimary || hasValidSecondary) && event.ts >= latestQuotaMetaTs) {
          latestQuotaMetaTs = event.ts;
          latestPlanType = event.rateLimits.plan_type || null;
          latestRateLimitReachedType = event.rateLimits.rate_limit_reached_type || null;
        }
      }
    }

    if (session.events.length === 0 && session.threadTokensUsed > 0) {
      const fallbackTs = session.updatedAtMs || nowMs;
      const fallback = {
        ...emptyUsage(),
        total_tokens: session.threadTokensUsed
      };
      addUsage(allTime, fallback);
      addUsage(sessionTotal, fallback);
      accumulateUsageMap(sessionDayUsageMap, isoDateUtc(fallbackTs), fallback);
      accumulateUsageMap(localTimelineMaps.day, isoDateUtc(fallbackTs), fallback);
      accumulateUsageMap(localTimelineMaps.week, startOfUtcWeekIso(fallbackTs), fallback);
      accumulateUsageMap(localTimelineMaps.month, isoMonthUtcFromTs(fallbackTs), fallback);
      accumulateUsageMap(localTimelineMaps.year, isoYearUtcFromTs(fallbackTs), fallback);
      const fallbackModel = resolveModelMeta(session.threadModel);
      accumulateScopedTimeline(
        modelTimelineMap,
        fallbackModel.key,
        {
          label: fallbackModel.label,
          color: colorForScopedKey(fallbackModel.key)
        },
        fallbackTs,
        fallback,
        scopeWindowBounds
      );
      accumulateScopedTimeline(
        projectTimelineMap,
        projectMeta.id,
        {
          label: projectMeta.label,
          color: colorForScopedKey(projectMeta.id)
        },
        fallbackTs,
        fallback,
        scopeWindowBounds
      );
      if (fallbackTs >= todayStart) {
        addUsage(today, fallback);
      }
      accumulateModelUsage(sessionAllModels, fallbackModel, fallback, fallbackTs);
      if (fallbackTs >= sevenDaysStart) {
        addUsage(last7Days, fallback);
      }
      if (fallbackTs >= monthStart) {
        addUsage(month, fallback);
        addUsage(sessionMonthTotal, fallback);
        accumulateModelUsage(sessionMonthModels, resolveModelMeta(session.threadModel), fallback, fallbackTs);
        const hourIndex = beijingHourOfTs(fallbackTs);
        const weekdayIndex = beijingWeekdayIndexOfTs(fallbackTs);
        const beijingDateKey = isoDateBeijing(fallbackTs);
        activityHourBuckets[hourIndex] += Math.max(0, Number(fallback.total_tokens) || 0);
        activityWeekdayBuckets[weekdayIndex] += Math.max(0, Number(fallback.total_tokens) || 0);
        const activityDay = ensureActivityDay(activityDayMap, beijingDateKey, weekdayIndex);
        activityDay.totalTokens += Math.max(0, Number(fallback.total_tokens) || 0);
        activityDay.hours[hourIndex].totalTokens += Math.max(0, Number(fallback.total_tokens) || 0);
      }
    }

    if (sessionMonthTotal.total_tokens > 0) {
      const totalScore = Array.from(categoryScores.values()).reduce((sum, value) => sum + value, 0) || 1;
      for (const [id, score] of categoryScores.entries()) {
        const existing = byCategory.get(id) || emptyUsage();
        addUsage(existing, scaleUsage(sessionMonthTotal, score / totalScore));
        byCategory.set(id, existing);
      }

      for (const modelRow of sessionMonthModels.values()) {
        const existing = byModel.get(modelRow.id) || {
          id: modelRow.id,
          label: modelRow.label,
          usage: emptyUsage(),
          sessionCount: 0,
          lastSeenAt: null
        };
        addUsage(existing.usage, modelRow.usage);
        existing.sessionCount += 1;
        existing.lastSeenAt = modelRow.lastSeenAt || existing.lastSeenAt;
        byModel.set(modelRow.id, existing);
      }

      const existingProject = byProject.get(projectMeta.id) || {
        id: projectMeta.id,
        label: projectMeta.label,
        path: session.cwd || "",
        usage: emptyUsage(),
        sessionCount: 0,
        lastSeenAt: null
      };
      addUsage(existingProject.usage, sessionMonthTotal);
      existingProject.sessionCount += 1;
      existingProject.lastSeenAt = safeIso(session.updatedAtMs || (session.events.at(-1) && session.events.at(-1).ts)) || existingProject.lastSeenAt;
      byProject.set(projectMeta.id, existingProject);
    }

    const dominantSessionModel = Array.from(sessionAllModels.values())
      .map((row) => ({
        id: row.id,
        label: row.label,
        tokens: Math.max(0, Number(row.usage && row.usage.total_tokens) || 0)
      }))
      .sort((a, b) => b.tokens - a.tokens)[0] || resolveModelMeta(session.threadModel);
    const lastEventTs = session.events.length ? session.events.at(-1).ts : null;
    const createdAtMs = Number.isFinite(Number(session.createdAtMs)) ? Number(session.createdAtMs) : null;
    const updatedAtMs = Number.isFinite(Number(session.updatedAtMs)) ? Number(session.updatedAtMs) : null;
    const effectiveEndMs = updatedAtMs || lastEventTs || createdAtMs;
    const spanMs = createdAtMs && effectiveEndMs && effectiveEndMs >= createdAtMs
      ? effectiveEndMs - createdAtMs
      : null;
    const sessionToolSummary = buildSessionToolSummary(session.toolEvents, 2);

    if (sessionTotal.total_tokens > 0) {
      sessionSummaries.push({
        id: session.id,
        title: normalizeSessionDisplayTitle(
          session.threadTitle,
          session.title,
          session.firstUserMessage,
          session.firstUserText,
          session.preview
        ),
        cwd: session.cwd || "",
        cwdDisplay: displayPath(session.cwd || "", config.pathDisplay),
        categoryId,
        category: categoryLabel(categoryId, config.categories),
        projectId: projectMeta.id,
        project: projectMeta.label,
        modelId: dominantSessionModel && dominantSessionModel.id ? dominantSessionModel.id : "unknown",
        model: dominantSessionModel && dominantSessionModel.label ? dominantSessionModel.label : "未识别",
        classificationReason: classification.reason,
        totalTokens: sessionTotal.total_tokens,
        inputTokens: sessionTotal.input_tokens,
        outputTokens: sessionTotal.output_tokens,
        cachedTokens: sessionTotal.cached_input_tokens,
        freshInputTokens: Math.max(0, sessionTotal.input_tokens - sessionTotal.cached_input_tokens),
        hasBreakdown: Boolean(sessionTotal.input_tokens || sessionTotal.output_tokens || sessionTotal.cached_input_tokens),
        toolCalls: sessionToolSummary.totalCalls,
        toolBucketId: sessionToolSummary.topBucket ? sessionToolSummary.topBucket.id : null,
        toolBucket: sessionToolSummary.topBucket ? sessionToolSummary.topBucket.label : null,
        topTools: sessionToolSummary.topTools,
        spanMs,
        updatedAt: safeIso(effectiveEndMs)
      });

      for (const [dayKey, dayUsage] of sessionDayUsageMap.entries()) {
        sessionDaySummaries.push({
          dayKey,
          id: session.id,
          title: normalizeSessionDisplayTitle(
            session.threadTitle,
            session.title,
            session.firstUserMessage,
            session.firstUserText,
            session.preview
          ),
          cwd: session.cwd || "",
          cwdDisplay: displayPath(session.cwd || "", config.pathDisplay),
          category: categoryLabel(categoryId, config.categories),
          projectId: projectMeta.id,
          project: projectMeta.label,
          modelId: dominantSessionModel && dominantSessionModel.id ? dominantSessionModel.id : "unknown",
          model: dominantSessionModel && dominantSessionModel.label ? dominantSessionModel.label : "未识别",
          totalTokens: dayUsage.total_tokens,
          inputTokens: dayUsage.input_tokens,
          outputTokens: dayUsage.output_tokens,
          cachedTokens: dayUsage.cached_input_tokens,
          freshInputTokens: Math.max(0, dayUsage.input_tokens - dayUsage.cached_input_tokens),
          spanMs,
          updatedAt: safeIso(effectiveEndMs)
        });
      }
    }

    if (sessionMonthTotal.total_tokens > 0) {
      monthlySessionSummaries.push({
        id: session.id,
        title: normalizeSessionDisplayTitle(
          session.threadTitle,
          session.title,
          session.firstUserMessage,
          session.firstUserText,
          session.preview
        ),
        totalTokens: sessionMonthTotal.total_tokens,
        spanMs,
        updatedAt: safeIso(effectiveEndMs)
      });
    }

    for (const toolEvent of session.toolEvents) {
      if (Number(toolEvent.ts) >= monthStart) {
        monthlyToolEvents.push({
          sessionId: session.id,
          projectId: projectMeta.id,
          modelId: dominantSessionModel && dominantSessionModel.id ? dominantSessionModel.id : "unknown",
          name: toolEvent.name,
          ts: toolEvent.ts
        });
      }
    }
  }

  const categoryRows = integerPercentRows(Array.from(byCategory.entries())
    .map(([id, usage]) => ({
      id,
      label: categoryLabel(id, config.categories),
      color: categoryColor(id, config.categories),
      usage: roundUsage(usage),
      tokens: Math.round(usage.total_tokens)
    }))
    .sort((a, b) => b.tokens - a.tokens), month.total_tokens);

  const modelRows = integerPercentRows(Array.from(byModel.values())
    .map((row, index) => ({
      id: row.id,
      label: row.label,
      color: colorForScopedKey(row.id),
      usage: roundUsage(row.usage),
      tokens: Math.round(row.usage.total_tokens),
      inputTokens: Math.round(row.usage.input_tokens),
      outputTokens: Math.round(row.usage.output_tokens),
      cachedTokens: Math.round(row.usage.cached_input_tokens),
      sessionCount: Math.max(0, Number(row.sessionCount) || 0),
      lastSeenAt: row.lastSeenAt || null
    }))
    .sort((a, b) => b.tokens - a.tokens), month.total_tokens);

  const projectRows = integerPercentRows(Array.from(byProject.values())
    .map((row, index) => ({
      id: row.id,
      label: row.label,
      path: row.path,
      color: colorForScopedKey(row.id),
      usage: roundUsage(row.usage),
      tokens: Math.round(row.usage.total_tokens),
      inputTokens: Math.round(row.usage.input_tokens),
      outputTokens: Math.round(row.usage.output_tokens),
      cachedTokens: Math.round(row.usage.cached_input_tokens),
      sessionCount: Math.max(0, Number(row.sessionCount) || 0),
      lastSeenAt: row.lastSeenAt || null
    }))
    .sort((a, b) => b.tokens - a.tokens), month.total_tokens);

  if ((latestPrimaryRate || latestSecondaryRate) && (latestPrimaryRateTs > 0 || latestSecondaryRateTs > 0)) {
    const primaryWindowStart = latestPrimaryRateTs > 0
      ? latestPrimaryRateTs - minutesToMs(latestPrimaryRate && latestPrimaryRate.window_minutes)
      : 0;
    const secondaryWindowStart = latestSecondaryRateTs > 0
      ? latestSecondaryRateTs - minutesToMs(latestSecondaryRate && latestSecondaryRate.window_minutes)
      : 0;

    for (const session of sessionMap.values()) {
      session.events.sort((a, b) => a.ts - b.ts);
      let previousUsage = null;
      for (const event of session.events) {
        const delta = diffUsage(event.totalUsage, previousUsage, event.lastUsage);
        previousUsage = event.totalUsage;
        if (primaryWindowStart > 0 && event.ts >= primaryWindowStart) {
          addUsage(primaryWindowUsage, delta);
        }
        if (secondaryWindowStart > 0 && event.ts >= secondaryWindowStart) {
          addUsage(secondaryWindowUsage, delta);
        }
      }
    }
  }

  const localQuota = {
    primary: buildQuotaWindow(latestPrimaryRate, nowMs),
    secondary: buildQuotaWindow(latestSecondaryRate, nowMs),
    planType: latestPlanType,
    credits: null,
    spendControl: null,
    rateLimitReachedType: latestRateLimitReachedType,
    additionalRateLimits: [],
    windowUsage: {
      primary: primaryWindowUsage,
      secondary: secondaryWindowUsage
    },
    lastSeenAt: safeIso(Math.max(latestPrimaryRateTs, latestSecondaryRateTs, latestQuotaMetaTs))
  };

  const officialProfile = await fetchOfficialProfile(codexHome, { enabled: config.officialProfile.enabled });
  const officialUsage = await fetchOfficialUsage(codexHome, nowMs, { enabled: config.officialProfile.enabled });
  const officialAccounts = await fetchOfficialAccountsCheck(codexHome, { enabled: config.officialProfile.enabled });
  const officialMonthly = await fetchOfficialMonthlyUsage(codexHome, officialAccounts, officialUsage, { enabled: config.officialProfile.enabled });
  const archivedSnapshots = (!officialProfile.ok || !officialMonthly.ok) ? loadRecentArchivedSnapshots() : [];
  const archivedProfileSnapshot = officialProfile.ok
    ? null
    : archivedSnapshots.find((snapshot) => snapshot && snapshot.official && snapshot.official.profile && snapshot.official.profile.ok) || null;
  const archivedMonthlySnapshot = officialMonthly.ok
    ? null
    : archivedSnapshots.find((snapshot) => snapshot && snapshot.official && snapshot.official.monthly && snapshot.official.monthly.ok && snapshot.merged && snapshot.merged.monthly) || null;
  const localTimeline = buildLocalTimeline(localTimelineMaps);
  const modelScopedTimeline = buildScopedTimeline(modelTimelineMap, localTimeline.metrics ? localTimeline.metrics.total?.day : localTimeline.total.day);
  const projectScopedTimeline = buildScopedTimeline(projectTimelineMap, localTimeline.metrics ? localTimeline.metrics.total?.day : localTimeline.total.day);
  const officialDerived = officialProfile.ok
    ? buildOfficialDerived(officialProfile, now)
    : {
        totals: {
          today: null,
          last7Days: null,
          month: null,
          allTime: null
        },
        timeline: {
          total: {
            day: [],
            week: [],
            month: [],
            year: []
          }
        },
        availability: {
          hasTodayBucket: false,
          latestDailyDate: null,
          dailyCount: 0,
          weeklyCount: 0
        }
      };

  const officialLast7ForPanel = officialProfile.ok
    ? officialDerived.totals.last7Days
    : pickArchivedOfficialTotal(archivedProfileSnapshot, "last7Days");
  const officialMonthForPanel = officialProfile.ok
    ? officialDerived.totals.month
    : pickArchivedOfficialTotal(archivedProfileSnapshot, "month");
  const officialAllTimeForPanel = officialProfile.ok
    ? officialDerived.totals.allTime
    : pickArchivedOfficialTotal(archivedProfileSnapshot, "allTime");

  const mergedTotals = {
    last7Days: pickMergedUsage(officialLast7ForPanel, last7Days),
    month: pickMergedUsage(officialMonthForPanel, month),
    allTime: pickMergedUsage(officialAllTimeForPanel, allTime)
  };

  const mergedTimeline = buildMergedTimeline(officialDerived.timeline, localTimeline, officialProfile.ok);
  const localBreakdown = {
    dialog: Math.max(0, allTime.total_tokens - allTime.cached_input_tokens),
    cached: allTime.cached_input_tokens
  };
  const cacheEfficiency = {
    today: buildCacheEfficiencyWindow(today),
    last7Days: buildCacheEfficiencyWindow(last7Days),
    month: buildCacheEfficiencyWindow(month),
    allTime: buildCacheEfficiencyWindow(allTime),
    deltaHitRate: null,
    topModels: [],
    topProjects: []
  };
  cacheEfficiency.deltaHitRate = (
    Number.isFinite(Number(cacheEfficiency.last7Days.hitRate))
    && Number.isFinite(Number(cacheEfficiency.month.hitRate))
  )
    ? Number(cacheEfficiency.last7Days.hitRate) - Number(cacheEfficiency.month.hitRate)
    : null;
  cacheEfficiency.topModels = buildCacheEfficiencyRankRows(modelRows, 3);
  cacheEfficiency.topProjects = buildCacheEfficiencyRankRows(projectRows, 3);
  const toolUsage = buildToolUsage(monthlyToolEvents, monthStart, nowMs);
  const daySessionHighlights = buildDaySessionHighlights(sessionDaySummaries, 3);
  const dayToolHighlights = buildDayToolHighlights(monthlyToolEvents, 3);
  const activityPattern = buildActivityPattern(activityHourBuckets, activityWeekdayBuckets, activityDayMap);
  const officialHeatmap = buildOfficialHeatmap(mergedTimeline.metrics.total.day);
  const coverageTrend = officialProfile.ok
    ? buildCoverageTrend(mergedTimeline.metrics.total.day, localTimeline.total.day, {
        localTailKeys: mergedTimeline.localTailKeys && mergedTimeline.localTailKeys.day
      })
    : {
      rows: [],
      averageCoverageRatio: null,
      averageAlignmentRatio: null,
      matchedDays: 0,
      alerts: [],
        bestDay: null,
        worstDay: null
      };
  const volatilityTrend = buildVolatilityTrend(mergedTimeline.metrics.total.day);
  const sessionStats = buildSessionStats(monthlySessionSummaries);
  const allTimeDelta = officialProfile.ok
    ? Math.max(0, Number(officialProfile.summary.totalTextTokens) || 0) - Math.max(0, Number(allTime.total_tokens) || 0)
    : null;
  const allTimeCoverageRatio = officialProfile.ok && Number(officialProfile.summary.totalTextTokens) > 0
    ? Math.max(0, Number(allTime.total_tokens) || 0) / Number(officialProfile.summary.totalTextTokens)
    : null;

  const officialQuotaUsable = officialUsage.ok && Boolean(
    officialUsage.quota.primary
    || officialUsage.quota.secondary
    || officialUsage.quota.planType
    || officialUsage.quota.credits
    || officialUsage.quota.spendControl
  );
  const mergedQuota = officialQuotaUsable
    ? {
        ...officialUsage.quota,
        spark: pickAdditionalQuota(
          officialUsage.quota.additionalRateLimits,
          (row) => /gpt-5\.3-codex-spark/i.test(String(firstNonEmpty(row && row.limitName, row && row.name) || ""))
        ),
        source: "official",
        windowUsage: localQuota.windowUsage,
        lastSeenAt: officialUsage.fetchedAt
      }
    : {
        ...localQuota,
        spark: null,
        source: localQuota.primary || localQuota.secondary ? "local_fallback" : "unavailable"
      };

  const officialMonthlyUsable = officialMonthly.ok && (
    (officialMonthly.usage.currentUsage != null && Number.isFinite(Number(officialMonthly.usage.currentUsage)))
    || (officialMonthly.usage.effectiveLimit != null && Number.isFinite(Number(officialMonthly.usage.effectiveLimit)))
    || Number.isFinite(Number(officialMonthly.usage.usedPercent))
  );
  const archivedMonthly = archivedMonthlySnapshot && archivedMonthlySnapshot.merged
    ? archivedMonthlySnapshot.merged.monthly
    : null;
  const mergedMonthly = officialMonthlyUsable
    ? {
        ...officialMonthly.usage,
        source: "official"
      }
    : officialMonthly.ok
      ? {
          ...officialMonthly.usage,
          source: officialMonthly.usage && officialMonthly.usage.accountScope === "personal_auto_top_up"
            ? "official_personal_settings"
            : "official"
        }
    : archivedMonthly
      ? {
          currentUsage: Math.max(0, Number(archivedMonthly.currentUsage) || 0),
          effectiveLimit: Math.max(0, Number(archivedMonthly.effectiveLimit) || 0),
          usedPercent: Number.isFinite(Number(archivedMonthly.usedPercent)) ? Number(archivedMonthly.usedPercent) : null,
          remainingPercent: Number.isFinite(Number(archivedMonthly.remainingPercent)) ? Number(archivedMonthly.remainingPercent) : null,
          requestState: archivedMonthly.requestState || null,
          source: "archived_official"
        }
      : {
          currentUsage: null,
          effectiveLimit: null,
          usedPercent: null,
          remainingPercent: null,
          requestState: null,
          source: officialMonthly.reason === "disabled" ? "disabled" : "unavailable",
          reason: officialMonthly.reason || null,
          message: officialMonthly.message || officialMonthly.detail || null
        };

  const mergedSummary = officialProfile.ok
    ? {
        totalTextTokens: officialProfile.summary.totalTextTokens,
        peakDailyTokens: officialProfile.summary.peakDailyTokens,
        currentStreakDays: officialProfile.summary.currentStreakDays,
        longestStreakDays: officialProfile.summary.longestStreakDays,
        longestTaskDurationMs: officialProfile.summary.longestTaskDurationMs
      }
    : archivedProfileSnapshot && archivedProfileSnapshot.merged
      ? archivedProfileSnapshot.merged.summary || null
      : null;

  const mergedSources = {
    todayToken: "local_breakdown",
    totals: {
      last7Days: officialProfile.ok && officialDerived.totals.last7Days
        ? "official"
        : officialLast7ForPanel ? "archived_official" : "local_fallback",
      month: officialProfile.ok && officialDerived.totals.month
        ? "official"
        : officialMonthForPanel ? "archived_official" : "local_fallback",
      allTime: officialProfile.ok && officialDerived.totals.allTime
        ? "official"
        : officialAllTimeForPanel ? "archived_official" : "local_fallback"
    },
    quota: mergedQuota.source,
    monthly: mergedMonthly.source,
    breakdown: "local_breakdown",
    cacheEfficiency: "local_breakdown",
    categories: "local_breakdown",
    models: "local_breakdown",
    projects: "local_breakdown",
    sessionStats: "local_breakdown",
    activityPattern: "local_breakdown",
    heatmap: officialHeatmap.days.length ? mergedTimeline.sources.day.total : "unavailable",
    coverageTrend: officialProfile.ok && coverageTrend.rows.length ? "official_vs_local" : "unavailable",
    volatilityTrend: mergedTimeline.metrics.total.day.length ? mergedTimeline.sources.day.total : "unavailable",
    topSessions: "local_breakdown",
    daySessionHighlights: "local_breakdown",
    dayToolHighlights: "local_breakdown",
    toolUsage: "local_breakdown",
    trend: mergedTimeline.sources,
    reconciliation: officialProfile.ok ? "official_vs_local" : "unavailable",
    summary: officialProfile.ok
      ? "official"
      : mergedSummary ? "archived_official" : "unavailable"
  };

  const payload = {
    generatedAt: now.toISOString(),
    status: config.officialProfile.enabled === false
      ? "local_only"
      : (officialProfile.ok && officialQuotaUsable && officialMonthlyUsable ? "ok" : "partial"),
    source: {
      codexHome,
      sessionFiles: files.length,
      threadRows: threadRows.length,
      tokenEvents: eventCount,
      officialProfile: officialProfile.ok ? "available" : (officialProfile.reason === "disabled" ? "disabled" : "unavailable"),
      officialUsage: officialUsage.ok ? "available" : (officialUsage.reason === "disabled" ? "disabled" : "unavailable"),
      officialMonthly: officialMonthly.ok ? "available" : (officialMonthly.reason === "disabled" ? "disabled" : "unavailable")
    },
    refresh: {
      minutes: config.refreshMinutes
    },
    retention: {
      snapshotDays: config.snapshotRetentionDays,
      snapshotIntervalMinutes: SNAPSHOT_INTERVAL_MS / 60000
    },
    display: {
      todayTimezone: "Asia/Shanghai"
    },
    official: {
      profile: officialProfile.ok
        ? {
            ok: true,
            fetchedAt: officialProfile.fetchedAt,
            profile: officialProfile.profile,
            summary: officialProfile.summary,
            availability: officialDerived.availability,
            buckets: {
              daily: officialProfile.dailyUsageBuckets,
              cumulativeDaily: officialProfile.cumulativeDailyUsageBuckets,
              weekly: officialProfile.weeklyUsageBuckets
            }
          }
        : {
            ok: false,
            fetchedAt: null,
            reason: officialProfile.reason || "unknown",
            status: officialProfile.status || null,
            message: officialProfile.message || null
          },
      usage: officialUsage.ok
        ? {
            ok: true,
            fetchedAt: officialUsage.fetchedAt,
            quota: officialUsage.quota
          }
        : {
            ok: false,
            fetchedAt: null,
            reason: officialUsage.reason || "unknown",
            status: officialUsage.status || null,
            message: officialUsage.message || null
          },
      accounts: officialAccounts.ok
        ? {
            ok: true,
            fetchedAt: officialAccounts.fetchedAt,
            defaultAccountId: officialAccounts.defaultAccountId,
            accountOrdering: officialAccounts.accountOrdering,
            accounts: officialAccounts.accounts
          }
        : {
            ok: false,
            fetchedAt: null,
            reason: officialAccounts.reason || "unknown",
            status: officialAccounts.status || null,
            message: officialAccounts.message || null
          },
      monthly: officialMonthly.ok
        ? {
            ok: true,
            fetchedAt: officialMonthly.fetchedAt,
            usage: officialMonthly.usage
          }
        : {
            ok: false,
            fetchedAt: null,
            reason: officialMonthly.reason || "unknown",
            status: officialMonthly.status || null,
            message: officialMonthly.message || null,
            detail: officialMonthly.detail || null,
            accounts: Array.isArray(officialMonthly.accounts) ? officialMonthly.accounts : [],
            attempts: Array.isArray(officialMonthly.attempts) ? officialMonthly.attempts : []
          }
    },
    archive: {
      path: HISTORY_DB_PATH,
      snapshotIntervalMinutes: SNAPSHOT_INTERVAL_MS / 60000,
      snapshotRetentionDays: config.snapshotRetentionDays,
      lastOfficialProfileSnapshotAt: archivedProfileSnapshot ? archivedProfileSnapshot.generatedAt || null : null,
      lastOfficialMonthlySnapshotAt: archivedMonthlySnapshot ? archivedMonthlySnapshot.generatedAt || null : null,
      summary: null
    },
    local: {
      totals: {
        today,
        last7Days,
        month,
        allTime
      },
      quota: localQuota,
      breakdown: localBreakdown,
      cacheEfficiency,
      categories: categoryRows,
      models: {
        period: "month",
        totalTokens: month.total_tokens,
        rows: modelRows
      },
      projects: {
        period: "month",
        totalTokens: month.total_tokens,
        rows: projectRows
      },
      sessionStats,
      activityPattern,
      timeline: localTimeline,
      topSessions: sessionSummaries
        .sort((a, b) => b.totalTokens - a.totalTokens)
        .slice(0, 12),
      daySessionHighlights,
      dayToolHighlights,
      toolUsage,
      todayInteraction: {
        conversationCount: todayConversationCount,
        modelReturnCount: todayModelReturnCount
      },
      samples: {
        tokenEvents: sampleCount,
        sessions: sessionSummaries.length
      }
    },
    merged: {
      todayToken: {
        total_tokens: today.total_tokens,
        source: mergedSources.todayToken,
        timezone: "Asia/Shanghai"
      },
      quota: mergedQuota,
      monthly: mergedMonthly,
      totals: mergedTotals,
      breakdown: localBreakdown,
      cacheEfficiency,
      samples: {
        tokenEvents: sampleCount,
        sessions: sessionSummaries.length
      },
      categories: categoryRows,
      models: {
        period: "month",
        totalTokens: month.total_tokens,
        rows: modelRows
      },
      projects: {
        period: "month",
        totalTokens: month.total_tokens,
        rows: projectRows
      },
      sessionStats,
      activityPattern,
      volatilityTrend,
      heatmap: officialHeatmap,
      coverageTrend,
      reconciliation: {
        officialAllTimeTokens: officialProfile.ok ? officialProfile.summary.totalTextTokens : null,
        localAllTimeTokens: Math.max(0, Number(allTime.total_tokens) || 0),
        deltaTokens: allTimeDelta,
        coverageRatio: allTimeCoverageRatio
      },
      trend: mergedTimeline,
      trendScopes: {
        models: modelScopedTimeline,
        projects: projectScopedTimeline
      },
      topSessions: sessionSummaries
        .sort((a, b) => b.totalTokens - a.totalTokens)
        .slice(0, 12),
      daySessionHighlights,
      dayToolHighlights,
      toolUsage,
      todayInteraction: {
        conversationCount: todayConversationCount,
        modelReturnCount: todayModelReturnCount
      },
      summary: mergedSummary,
      sources: mergedSources
    }
  };

  if (!options.dryRun) {
    payload.archiveSnapshot = persistHistorySnapshot(payload, config.snapshotRetentionDays, now);
    payload.archive.summary = loadHistoryArchiveStatus();
    ensureDir(path.dirname(CACHE_PATH));
    fs.writeFileSync(CACHE_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");
  } else {
    payload.archive.summary = loadHistoryArchiveStatus();
  }
  return payload;
}

if (require.main === module) {
  const dryRun = process.argv.includes("--dry-run");
  collectUsage({ dryRun })
    .then((payload) => {
      const line = [
        `status=${payload.status}`,
        `sessionFiles=${payload.source.sessionFiles}`,
        `tokenEvents=${payload.source.tokenEvents}`,
        `today=${payload.merged.todayToken.total_tokens}`,
        `last7Days=${payload.merged.totals.last7Days.total_tokens}`,
        `month=${payload.merged.totals.month.total_tokens}`
      ].join(" ");
      console.log(line);
      if (dryRun) {
        console.log(JSON.stringify(payload.merged.quota, null, 2));
      }
    })
    .catch((error) => {
      console.error(error && error.stack ? error.stack : String(error));
      process.exit(1);
    });
}

module.exports = {
  collectUsage,
  readConfig,
  writeConfig,
  dashboardUrlFromConfig,
  loadHistoryArchiveStatus,
  loadHistorySnapshotSummary,
  loadRecentArchivedSnapshots,
  openHistoryDb,
  pruneHistorySnapshotsByRetention,
  vacuumHistoryArchive,
  clearHistoryArchive,
  CACHE_PATH,
  HISTORY_DB_PATH,
  CONFIG_PATH,
  PROJECT_ROOT
};

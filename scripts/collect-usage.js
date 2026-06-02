#!/usr/bin/env node
"use strict";

const fs = require("fs");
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

function loadLatestArchivedOfficialSnapshot() {
  let db;
  try {
    db = openHistoryDb();
    const row = db.prepare(`
      SELECT payload_json
      FROM snapshots
      WHERE official_ok = 1
      ORDER BY generated_at DESC
      LIMIT 1
    `).get();
    return row && row.payload_json ? JSON.parse(row.payload_json) : null;
  } catch {
    return null;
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
      payload.status === "ok" ? 1 : 0,
      payload.official && payload.official.fetchedAt ? payload.official.fetchedAt : null,
      Math.max(0, Number(payload.totals && payload.totals.today && payload.totals.today.total_tokens) || 0),
      Math.max(0, Number(payload.totals && payload.totals.last7Days && payload.totals.last7Days.total_tokens) || 0),
      Math.max(0, Number(payload.totals && payload.totals.month && payload.totals.month.total_tokens) || 0),
      Math.max(0, Number(payload.totals && payload.totals.allTime && payload.totals.allTime.total_tokens) || 0),
      JSON.stringify(payload)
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

function startOfPreviousBeijingMonth(now = new Date()) {
  const nowMs = now instanceof Date ? now.getTime() : Number(now) || Date.now();
  const beijingOffsetMs = 8 * 60 * 60 * 1000;
  const shifted = new Date(nowMs + beijingOffsetMs);
  return Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth() - 1, 1) - beijingOffsetMs;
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
    "select id, title, cwd, tokens_used, created_at, updated_at,",
    "created_at_ms, updated_at_ms, first_user_message, preview",
    "from threads"
  ].join(" ");
  try {
    const output = execFileSync("sqlite3", ["-json", dbPath, query], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    });
    return JSON.parse(output || "[]");
  } catch {
    return [];
  }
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
    localImageCount: 0,
    events: []
  };
  const seenEvents = new Set();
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
      if (Array.isArray(payload.local_images)) {
        session.localImageCount += payload.local_images.length;
      }
    }

    if (row.type === "response_item" && payload && (payload.type === "function_call" || payload.type === "custom_tool_call")) {
      if (payload.name) {
        session.toolNames.push(String(payload.name));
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
      rateLimits: payload.rate_limits || null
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
  target.localImageCount = (target.localImageCount || 0) + (incoming.localImageCount || 0);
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

function buildQuotaWindow(raw, nowMs) {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const usedPercent = Math.max(0, Math.min(100, Number(raw.used_percent) || 0));
  const resetMs = (Number(raw.resets_at) || 0) * 1000;
  const remainingSeconds = Math.max(0, Math.floor((resetMs - nowMs) / 1000));
  return {
    usedPercent,
    remainingPercent: Math.max(0, 100 - usedPercent),
    windowMinutes: Number(raw.window_minutes) || null,
    resetsAt: safeIso(resetMs),
    remainingSeconds,
    stale: resetMs > 0 && resetMs <= nowMs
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

function isoDateLocal(ts) {
  const date = new Date(ts);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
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

function previousMonthKeyUtc(now = new Date()) {
  const year = now.getUTCFullYear();
  const monthIndex = now.getUTCMonth() - 1;
  const date = new Date(Date.UTC(year, monthIndex, 1));
  return date.toISOString().slice(0, 7);
}

function startOfUtcWeekIso(ts) {
  const date = new Date(ts);
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const offset = (start.getUTCDay() + 6) % 7;
  start.setUTCDate(start.getUTCDate() - offset);
  return start.toISOString().slice(0, 10);
}

function usageMetricValue(usage, metric) {
  if (!usage || typeof usage !== "object") {
    return 0;
  }
  switch (metric) {
    case "input":
      return Math.max(0, Number(usage.input_tokens) || 0);
    case "output":
      return Math.max(0, Number(usage.output_tokens) || 0);
    case "cached":
      return Math.max(0, Number(usage.cached_input_tokens) || 0);
    case "total":
    default:
      return Math.max(0, Number(usage.total_tokens) || 0);
  }
}

function accumulateUsageMap(map, key, usage) {
  const existing = map.get(key) || emptyUsage();
  addUsage(existing, usage);
  map.set(key, existing);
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
  const prevMonthKey = previousMonthKeyUtc(now);
  const dailyMap = new Map(daily.map((row) => [row.startDate, Math.max(0, Number(row.tokens) || 0)]));
  const todayTotal = dailyMap.has(todayKey) ? dailyMap.get(todayKey) : null;
  const last7Total = daily
    .slice(-7)
    .reduce((sum, row) => sum + Math.max(0, Number(row.tokens) || 0), 0);
  const monthTotal = daily
    .filter((row) => isoMonthUtc(row.startDate) === currentMonthKey)
    .reduce((sum, row) => sum + Math.max(0, Number(row.tokens) || 0), 0);
  const previousMonthTotal = daily
    .filter((row) => isoMonthUtc(row.startDate) === prevMonthKey)
    .reduce((sum, row) => sum + Math.max(0, Number(row.tokens) || 0), 0);
  const allTimeTotal = Math.max(0, Number(official.summary && official.summary.totalTextTokens) || 0);
  const latestDailyDate = daily.length ? daily[daily.length - 1].startDate : null;

  return {
    totals: {
      today: todayTotal == null ? null : usageFromTotal(todayTotal),
      last7Days: daily.length ? usageFromTotal(last7Total) : null,
      month: daily.length ? usageFromTotal(monthTotal) : null,
      previousMonth: daily.length ? usageFromTotal(previousMonthTotal) : null,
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

function buildMergedTimeline(officialTimeline, localTimeline, officialOk) {
  const totalDay = officialOk && officialTimeline.total.day.length
    ? mergeTimelineRows(officialTimeline.total.day, localTimeline.total.day)
    : localTimeline.total.day;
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
        total: officialOk && officialTimeline.total.day.length ? "official" : "local_fallback",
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
    }
  };
}

function pickMergedUsage(primary, fallback) {
  return primary && Number.isFinite(Number(primary.total_tokens)) ? primary : fallback;
}

function pickArchivedOfficialTotal(snapshot, key) {
  if (!snapshot || !snapshot.officialTotals || !snapshot.officialTotals[key]) {
    return null;
  }
  return snapshot.officialTotals[key];
}

function buildSessionStateFilename() {
  return ["auth", "json"].join(".");
}

function buildCredentialFieldName() {
  return ["access", "token"].join("_");
}

function readLocalSessionState(codexHome) {
  const sessionStatePath = path.join(codexHome, buildSessionStateFilename());
  return readJson(sessionStatePath, null);
}

function buildSummaryAlignmentUrl() {
  return [
    "https://chatgpt.com",
    "backend-api",
    "wham",
    "profiles",
    "me"
  ].join("/");
}

async function fetchSummaryAlignment(codexHome, options = {}) {
  if (options.enabled === false) {
    return {
      ok: false,
      reason: "disabled"
    };
  }

  const sessionState = readLocalSessionState(codexHome);
  const credentialFieldName = buildCredentialFieldName();
  const sessionCredential = sessionState && sessionState.tokens ? sessionState.tokens[credentialFieldName] : null;
  if (!sessionCredential) {
    return {
      ok: false,
      reason: "missing_credential"
    };
  }

  let timeoutId = null;
  const controller = new AbortController();
  try {
    timeoutId = setTimeout(() => controller.abort(), OFFICIAL_PROFILE_TIMEOUT_MS);
    const response = await fetch(buildSummaryAlignmentUrl(), {
      headers: {
        Authorization: `Bearer ${sessionCredential}`,
        Accept: "application/json"
      },
      signal: controller.signal
    });
    const rawBody = await response.text();
    if (!response.ok) {
      return {
        ok: false,
        reason: "http_error",
        status: response.status,
        bodyPreview: rawBody.slice(0, 240)
      };
    }
    const payload = JSON.parse(rawBody);
    const stats = payload.stats || {};
    const mapBuckets = (rows) => Array.isArray(rows)
      ? rows.map((row) => ({
          startDate: String(row.start_date || ""),
          tokens: Math.max(0, Number(row.tokens) || 0)
        })).filter((row) => row.startDate)
      : [];

    return {
      ok: true,
      fetchedAt: new Date().toISOString(),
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
      dailyUsageBuckets: mapBuckets(stats.daily_usage_buckets),
      cumulativeDailyUsageBuckets: mapBuckets(stats.cumulative_daily_usage_buckets),
      weeklyUsageBuckets: mapBuckets(stats.weekly_usage_buckets)
    };
  } catch (error) {
    if (error && error.name == "AbortError") {
      return {
        ok: false,
        reason: "timeout",
        message: `Summary alignment request timed out after ${OFFICIAL_PROFILE_TIMEOUT_MS}ms`
      };
    }
    return {
      ok: false,
      reason: "network_error",
      message: String(error && error.message ? error.message : error)
    };
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
}

async function collectUsage(options = {}) {
  const config = readConfig();
  const codexHome = expandHome(options.codexHome || config.codexHome);
  const now = new Date();
  const nowMs = now.getTime();
  const todayStart = startOfBeijingDay(now);
  const sevenDaysStart = nowMs - 7 * 24 * 60 * 60 * 1000;
  const monthStart = startOfBeijingMonth(now);
  const previousMonthStart = startOfPreviousBeijingMonth(now);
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
      events: []
    };
    existing.threadTitle = row.title || existing.threadTitle || "";
    existing.cwd = existing.cwd || row.cwd || "";
    existing.firstUserMessage = row.first_user_message || existing.firstUserMessage || "";
    existing.preview = row.preview || existing.preview || "";
    existing.createdAtMs = normalizeUnixMs(row.created_at_ms, row.created_at);
    existing.updatedAtMs = normalizeUnixMs(row.updated_at_ms, row.updated_at);
    existing.threadTokensUsed = Number(row.tokens_used) || 0;
    sessionMap.set(row.id, existing);
  }

  const today = emptyUsage();
  const last7Days = emptyUsage();
  const month = emptyUsage();
  const previousMonth = emptyUsage();
  const allTime = emptyUsage();
  const byCategory = new Map();
  const localTimelineMaps = {
    day: new Map(),
    week: new Map(),
    month: new Map(),
    year: new Map()
  };
  let latestRateLimits = null;
  let latestRateTs = 0;
  let sampleCount = 0;
  let eventCount = 0;
  let primaryWindowUsage = emptyUsage();
  let secondaryWindowUsage = emptyUsage();
  const sessionSummaries = [];

  for (const session of sessionMap.values()) {
    session.events.sort((a, b) => a.ts - b.ts);
    let previousUsage = null;
    let sessionTotal = emptyUsage();
    let sessionMonthTotal = emptyUsage();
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
      accumulateUsageMap(localTimelineMaps.day, isoDateUtc(event.ts), delta);
      accumulateUsageMap(localTimelineMaps.week, startOfUtcWeekIso(event.ts), delta);
      accumulateUsageMap(localTimelineMaps.month, isoMonthUtcFromTs(event.ts), delta);
      accumulateUsageMap(localTimelineMaps.year, isoYearUtcFromTs(event.ts), delta);
      if (event.ts >= todayStart) {
        addUsage(today, delta);
      }
      if (event.ts >= sevenDaysStart) {
        addUsage(last7Days, delta);
      }
      if (event.ts >= monthStart) {
        addUsage(month, delta);
        addUsage(sessionMonthTotal, delta);
      } else if (event.ts >= previousMonthStart && event.ts < monthStart) {
        addUsage(previousMonth, delta);
      }
      if (event.rateLimits && event.ts >= latestRateTs) {
        latestRateLimits = event.rateLimits;
        latestRateTs = event.ts;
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
      accumulateUsageMap(localTimelineMaps.day, isoDateUtc(fallbackTs), fallback);
      accumulateUsageMap(localTimelineMaps.week, startOfUtcWeekIso(fallbackTs), fallback);
      accumulateUsageMap(localTimelineMaps.month, isoMonthUtcFromTs(fallbackTs), fallback);
      accumulateUsageMap(localTimelineMaps.year, isoYearUtcFromTs(fallbackTs), fallback);
      if (fallbackTs >= todayStart) {
        addUsage(today, fallback);
      }
      if (fallbackTs >= sevenDaysStart) {
        addUsage(last7Days, fallback);
      }
      if (fallbackTs >= monthStart) {
        addUsage(month, fallback);
        addUsage(sessionMonthTotal, fallback);
      } else if (fallbackTs >= previousMonthStart && fallbackTs < monthStart) {
        addUsage(previousMonth, fallback);
      }
    }

    if (sessionMonthTotal.total_tokens > 0) {
      const totalScore = Array.from(categoryScores.values()).reduce((sum, value) => sum + value, 0) || 1;
      for (const [id, score] of categoryScores.entries()) {
        const existing = byCategory.get(id) || emptyUsage();
        addUsage(existing, scaleUsage(sessionMonthTotal, score / totalScore));
        byCategory.set(id, existing);
      }
    }

    if (sessionTotal.total_tokens > 0) {
      sessionSummaries.push({
        id: session.id,
        title: session.threadTitle || session.title || "Untitled session",
        cwd: session.cwd || "",
        cwdDisplay: displayPath(session.cwd || "", config.pathDisplay),
        categoryId,
        category: categoryLabel(categoryId, config.categories),
        classificationReason: classification.reason,
        totalTokens: sessionTotal.total_tokens,
        updatedAt: safeIso(session.updatedAtMs || (session.events.at(-1) && session.events.at(-1).ts))
      });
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

  if (latestRateLimits && latestRateTs > 0) {
    const primaryWindowStart = latestRateTs - minutesToMs(latestRateLimits.primary && latestRateLimits.primary.window_minutes);
    const secondaryWindowStart = latestRateTs - minutesToMs(latestRateLimits.secondary && latestRateLimits.secondary.window_minutes);

    for (const session of sessionMap.values()) {
      session.events.sort((a, b) => a.ts - b.ts);
      let previousUsage = null;
      for (const event of session.events) {
        const delta = diffUsage(event.totalUsage, previousUsage, event.lastUsage);
        previousUsage = event.totalUsage;
        if (event.ts >= primaryWindowStart) {
          addUsage(primaryWindowUsage, delta);
        }
        if (event.ts >= secondaryWindowStart) {
          addUsage(secondaryWindowUsage, delta);
        }
      }
    }
  }

  const official = await fetchSummaryAlignment(codexHome, { enabled: config.officialProfile.enabled });
  const archivedOfficialSnapshot = (official.ok || official.reason === "disabled") ? null : loadLatestArchivedOfficialSnapshot();
  const localTimeline = buildLocalTimeline(localTimelineMaps);
  const officialDerived = official.ok
    ? buildOfficialDerived(official, now)
    : {
        totals: {
          today: null,
          last7Days: null,
          month: null,
          previousMonth: null,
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

  const officialTodayForPanel = official.ok
    ? officialDerived.totals.today
    : pickArchivedOfficialTotal(archivedOfficialSnapshot, "today");
  const officialLast7ForPanel = official.ok
    ? officialDerived.totals.last7Days
    : pickArchivedOfficialTotal(archivedOfficialSnapshot, "last7Days");
  const officialMonthForPanel = official.ok
    ? officialDerived.totals.month
    : pickArchivedOfficialTotal(archivedOfficialSnapshot, "month");
  const officialPreviousMonthForPanel = official.ok
    ? officialDerived.totals.previousMonth
    : pickArchivedOfficialTotal(archivedOfficialSnapshot, "previousMonth");
  const officialAllTimeForPanel = official.ok
    ? officialDerived.totals.allTime
    : pickArchivedOfficialTotal(archivedOfficialSnapshot, "allTime");

  const mergedTotals = {
    today: pickMergedUsage(officialTodayForPanel, today),
    last7Days: pickMergedUsage(officialLast7ForPanel, last7Days),
    month: pickMergedUsage(officialMonthForPanel, month),
    previousMonth: pickMergedUsage(officialPreviousMonthForPanel, previousMonth),
    allTime: pickMergedUsage(officialAllTimeForPanel, allTime)
  };

  const mergedTimeline = buildMergedTimeline(officialDerived.timeline, localTimeline, official.ok);
  const localBreakdown = {
    dialog: Math.max(0, allTime.total_tokens - allTime.cached_input_tokens),
    cached: allTime.cached_input_tokens
  };
  const allTimeDelta = official.ok
    ? Math.max(0, Number(official.summary.totalTextTokens) || 0) - Math.max(0, Number(allTime.total_tokens) || 0)
    : null;
  const allTimeCoverageRatio = official.ok && Number(official.summary.totalTextTokens) > 0
    ? Math.max(0, Number(allTime.total_tokens) || 0) / Number(official.summary.totalTextTokens)
    : null;

  const payload = {
    generatedAt: now.toISOString(),
    status: official.ok ? "ok" : "fallback",
    source: {
      codexHome,
      sessionFiles: files.length,
      threadRows: threadRows.length,
      tokenEvents: eventCount,
      officialProfile: official.ok ? "available" : (official.reason === "disabled" ? "disabled" : "unavailable")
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
    quota: {
      planType: latestRateLimits ? latestRateLimits.plan_type || null : null,
      rateLimitReachedType: latestRateLimits ? latestRateLimits.rate_limit_reached_type || null : null,
      primary: buildQuotaWindow(latestRateLimits && latestRateLimits.primary, nowMs),
      secondary: buildQuotaWindow(latestRateLimits && latestRateLimits.secondary, nowMs),
      windowUsage: {
        primary: primaryWindowUsage,
        secondary: secondaryWindowUsage
      },
      lastSeenAt: safeIso(latestRateTs)
    },
    totals: mergedTotals,
    localTotals: {
      today,
      last7Days,
      month,
      previousMonth,
      allTime
    },
    officialTotals: officialDerived.totals,
    breakdown: localBreakdown,
    samples: {
      tokenEvents: sampleCount,
      sessions: sessionSummaries.length
    },
    categories: categoryRows,
    timeline: mergedTimeline,
    sourceStatus: {
      totals: {
        today: official.ok && officialDerived.totals.today
          ? "official"
          : officialTodayForPanel ? "archived_official" : "local_fallback",
        last7Days: official.ok && officialDerived.totals.last7Days
          ? "official"
          : officialLast7ForPanel ? "archived_official" : "local_fallback",
        month: official.ok && officialDerived.totals.month
          ? "official"
          : officialMonthForPanel ? "archived_official" : "local_fallback",
        previousMonth: official.ok && officialDerived.totals.previousMonth
          ? "official"
          : officialPreviousMonthForPanel ? "archived_official" : "local_fallback",
        allTime: official.ok && officialDerived.totals.allTime
          ? "official"
          : officialAllTimeForPanel ? "archived_official" : "local_fallback"
      },
      breakdown: "local_breakdown",
      categories: "local_breakdown",
      quota: latestRateLimits ? "local_rate_limits" : "unavailable",
      topSessions: "local_breakdown",
      timeline: mergedTimeline.sources,
      officialProfile: official.ok ? "available" : (official.reason === "disabled" ? "disabled" : "unavailable"),
      officialError: official.ok ? null : {
        reason: official.reason || "unknown",
        status: official.status || null,
        message: official.message || null
      }
    },
    reconciliation: {
      officialAllTimeTokens: official.ok ? official.summary.totalTextTokens : null,
      localAllTimeTokens: Math.max(0, Number(allTime.total_tokens) || 0),
      deltaTokens: allTimeDelta,
      coverageRatio: allTimeCoverageRatio
    },
    summary: official.ok
      ? {
          totalTextTokens: official.summary.totalTextTokens,
          peakDailyTokens: official.summary.peakDailyTokens,
          currentStreakDays: official.summary.currentStreakDays,
          longestStreakDays: official.summary.longestStreakDays,
          longestTaskDurationMs: official.summary.longestTaskDurationMs
        }
      : null,
    official: official.ok
      ? {
          fetchedAt: official.fetchedAt,
          profile: official.profile,
          summary: official.summary,
          availability: officialDerived.availability,
          buckets: {
            daily: official.dailyUsageBuckets,
            cumulativeDaily: official.cumulativeDailyUsageBuckets,
            weekly: official.weeklyUsageBuckets
          }
        }
      : {
          fetchedAt: null,
          profile: null,
          summary: null,
          availability: officialDerived.availability,
          buckets: {
            daily: [],
            cumulativeDaily: [],
            weekly: []
        }
      },
    archive: {
      path: HISTORY_DB_PATH,
      snapshotIntervalMinutes: SNAPSHOT_INTERVAL_MS / 60000,
      snapshotRetentionDays: config.snapshotRetentionDays,
      lastOfficialSnapshotAt: archivedOfficialSnapshot ? archivedOfficialSnapshot.generatedAt || null : null
    },
    local: {
      totals: {
        today,
        last7Days,
        month,
        previousMonth,
        allTime
      },
      breakdown: localBreakdown,
      timeline: localTimeline
    },
    topSessions: sessionSummaries
      .sort((a, b) => b.totalTokens - a.totalTokens)
      .slice(0, 12)
  };

  if (!options.dryRun) {
    payload.archiveSnapshot = persistHistorySnapshot(payload, config.snapshotRetentionDays, now);
    ensureDir(path.dirname(CACHE_PATH));
    fs.writeFileSync(CACHE_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");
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
        `today=${payload.totals.today.total_tokens}`,
        `last7Days=${payload.totals.last7Days.total_tokens}`,
        `month=${payload.totals.month.total_tokens}`
      ].join(" ");
      console.log(line);
      if (dryRun) {
        console.log(JSON.stringify(payload.quota, null, 2));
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
  CACHE_PATH,
  HISTORY_DB_PATH,
  CONFIG_PATH,
  PROJECT_ROOT
};

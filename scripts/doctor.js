#!/usr/bin/env node
"use strict";

const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const {
  CACHE_PATH,
  CONFIG_PATH,
  HISTORY_DB_PATH,
  PROJECT_ROOT,
  dashboardUrlFromConfig,
  loadHistoryArchiveStatus,
  readConfig
} = require("./collect-usage");

const LABEL = "com.codex.usage-dashboard";
const PLIST_PATH = path.join(os.homedir(), "Library", "LaunchAgents", `${LABEL}.plist`);

function checkNodeVersion() {
  const major = Number(process.versions.node.split(".")[0]);
  return {
    ok: Number.isFinite(major) && major >= 18,
    value: process.versions.node,
    message: Number.isFinite(major) && major >= 18 ? "Node.js version is supported." : "Node.js 18 or newer is required."
  };
}

function checkLaunchAgent() {
  const installed = fs.existsSync(PLIST_PATH);
  let loaded = false;
  let state = null;
  let pid = null;

  try {
    const output = execFileSync("launchctl", ["print", `gui/${process.getuid()}/${LABEL}`], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    });
    const stateLine = output.split(/\r?\n/).find((line) => line.includes("state = ")) || null;
    const pidMatch = output.match(/\bpid = (\d+)\b/);
    state = stateLine ? stateLine.split("state = ")[1].trim() : null;
    pid = pidMatch ? Number(pidMatch[1]) : null;
    loaded = Boolean(pid) || ["running", "spawn scheduled", "waiting", "pending"].includes(state);
  } catch {
    loaded = false;
  }

  return {
    ok: installed && loaded,
    installed,
    loaded,
    state,
    pid,
    plistPath: PLIST_PATH,
    message: installed && loaded ? "LaunchAgent is installed and loaded." : "LaunchAgent is not fully running."
  };
}

function requestJson(url, timeoutMs = 3000) {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: timeoutMs }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => {
        body += chunk;
      });
      res.on("end", () => {
        let json = null;
        try {
          json = JSON.parse(body);
        } catch {
          json = null;
        }
        resolve({ ok: res.statusCode >= 200 && res.statusCode < 300, statusCode: res.statusCode, json });
      });
    });
    req.on("timeout", () => {
      req.destroy();
      resolve({ ok: false, statusCode: 0, error: "timeout" });
    });
    req.on("error", (error) => {
      resolve({ ok: false, statusCode: 0, error: error.message });
    });
  });
}

async function checkHttp(config) {
  const url = dashboardUrlFromConfig(config);
  const statusUrl = new URL("/api/status", url).toString();
  const response = await requestJson(statusUrl);
  return {
    ok: response.ok && response.json && response.json.ok === true,
    url,
    statusCode: response.statusCode,
    error: response.error || null,
    message: response.ok ? "Dashboard HTTP endpoint is reachable." : "Dashboard HTTP endpoint is not reachable."
  };
}

function fileInfo(filePath) {
  if (!fs.existsSync(filePath)) {
    return { exists: false, sizeBytes: 0, path: filePath };
  }
  const stat = fs.statSync(filePath);
  return { exists: true, sizeBytes: stat.size, updatedAt: stat.mtime.toISOString(), path: filePath };
}

function checkDataFiles() {
  const archive = loadHistoryArchiveStatus();
  const integrityOk = archive && (archive.integrityOk === true || archive.exists === false);
  return {
    ok: fs.existsSync(CONFIG_PATH) && integrityOk,
    config: fileInfo(CONFIG_PATH),
    cache: fileInfo(CACHE_PATH),
    history: fileInfo(HISTORY_DB_PATH),
    archive,
    message: integrityOk ? "Local data files are readable." : "History archive integrity check failed."
  };
}

async function main() {
  const config = readConfig();
  const checks = {
    node: checkNodeVersion(),
    launchAgent: checkLaunchAgent(),
    http: await checkHttp(config),
    data: checkDataFiles()
  };
  const ok = Object.values(checks).every((check) => check.ok);
  const result = {
    ok,
    generatedAt: new Date().toISOString(),
    projectRoot: PROJECT_ROOT,
    checks
  };
  console.log(JSON.stringify(result, null, 2));
  process.exit(ok ? 0 : 1);
}

main().catch((error) => {
  console.error(error && error.stack ? error.stack : String(error));
  process.exit(1);
});

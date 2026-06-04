#!/usr/bin/env node
"use strict";

const fs = require("fs");
const http = require("http");
const https = require("https");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { readConfig, dashboardUrlFromConfig, CACHE_PATH } = require("./collect-usage");
const PACKAGE_JSON = require("../package.json");

const PROJECT_ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.join(PROJECT_ROOT, "data");
const CONFIG_PATH = path.join(DATA_DIR, "config.json");
const CONFIG_EXAMPLE_PATH = path.join(DATA_DIR, "config.example.json");
const LOG_DIR = path.join(os.homedir(), "Library", "Logs", "codex-usage-dashboard");
const PLIST_DIR = path.join(os.homedir(), "Library", "LaunchAgents");
const LABEL = "com.codex.usage-dashboard";
const PLIST_PATH = path.join(PLIST_DIR, `${LABEL}.plist`);

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function ensureConfig() {
  if (fs.existsSync(CONFIG_PATH)) {
    return;
  }
  const template = fs.readFileSync(CONFIG_EXAMPLE_PATH, "utf8");
  fs.writeFileSync(CONFIG_PATH, template, "utf8");
}

function buildPlist() {
  const nodePath = process.execPath;
  const servePath = path.join(PROJECT_ROOT, "scripts", "serve.js");
  const stdoutPath = path.join(LOG_DIR, "stdout.log");
  const stderrPath = path.join(LOG_DIR, "stderr.log");
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
  <dict>
    <key>Label</key>
    <string>${LABEL}</string>
    <key>ProgramArguments</key>
    <array>
      <string>${nodePath}</string>
      <string>${servePath}</string>
    </array>
    <key>WorkingDirectory</key>
    <string>${PROJECT_ROOT}</string>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>StandardOutPath</key>
    <string>${stdoutPath}</string>
    <key>StandardErrorPath</key>
    <string>${stderrPath}</string>
    <key>EnvironmentVariables</key>
    <dict>
      <key>HOME</key>
      <string>${os.homedir()}</string>
      <key>PATH</key>
      <string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin</string>
    </dict>
  </dict>
</plist>
`;
}

function runLaunchctl(args) {
  try {
    execFileSync("launchctl", args, { stdio: "pipe" });
  } catch (error) {
    const stderr = error.stderr ? String(error.stderr) : "";
    if (!/No such process|Could not find specified service/i.test(stderr)) {
      throw error;
    }
  }
}

function requestUrl(url) {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    const client = target.protocol === "https:" ? https : http;
    const req = client.request(target, { method: "GET" }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => {
        if (body.length < 4096) {
          body += chunk;
        }
      });
      res.on("end", () => {
        resolve({
          statusCode: res.statusCode || 0,
          body
        });
      });
    });
    req.on("error", reject);
    req.end();
  });
}

function isDashboardReady(response) {
  if (!response || response.statusCode !== 200) {
    return false;
  }
  const body = String(response.body || "");
  return body.includes("Codex Usage Dashboard") || body.includes("用量看板");
}

async function waitForDashboard(url, timeoutMs = 10000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    try {
      const response = await requestUrl(url);
      if (isDashboardReady(response)) {
        return true;
      }
    } catch {
      // Retry until timeout.
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  return false;
}

function openDashboard(url) {
  if (process.env.CODEX_USAGE_DASHBOARD_SKIP_OPEN === "1") {
    return false;
  }
  execFileSync("open", [url], { stdio: "ignore" });
  return true;
}

async function main() {
  const needsInitialization = !fs.existsSync(CACHE_PATH);
  ensureDir(DATA_DIR);
  ensureDir(LOG_DIR);
  ensureDir(PLIST_DIR);
  ensureConfig();
  console.log(`Installing Codex Usage Dashboard v${PACKAGE_JSON.version}`);
  fs.writeFileSync(PLIST_PATH, buildPlist(), "utf8");
  runLaunchctl(["unload", PLIST_PATH]);
  runLaunchctl(["load", "-w", PLIST_PATH]);
  const config = readConfig();
  const dashboardUrl = dashboardUrlFromConfig(config);
  console.log(`Installed launch agent: ${PLIST_PATH}`);
  console.log(`Dashboard URL: ${dashboardUrl}`);
  if (needsInitialization) {
    const ready = await waitForDashboard(dashboardUrl);
    if (ready) {
      try {
        if (openDashboard(dashboardUrl)) {
          console.log("First run detected: opened the dashboard for required initialization.");
        }
      } catch (error) {
        console.log(`First run detected, but failed to open the browser automatically: ${error.message}`);
      }
    } else {
      console.log("First run detected, but the dashboard did not start in time for automatic browser opening.");
    }
  }
}

main().catch((error) => {
  console.error(error && error.stack ? error.stack : String(error));
  process.exit(1);
});

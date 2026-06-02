#!/usr/bin/env node
"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { readConfig, dashboardUrlFromConfig } = require("./collect-usage");

const LABEL = "com.codex.usage-dashboard";
const PLIST_PATH = path.join(os.homedir(), "Library", "LaunchAgents", `${LABEL}.plist`);

function main() {
  const installed = fs.existsSync(PLIST_PATH);
  const config = readConfig();
  let loaded = false;
  let state = null;
  try {
    const domainTarget = `gui/${process.getuid()}/${LABEL}`;
    const output = execFileSync("launchctl", ["print", domainTarget], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    });
    const lines = output.split(/\r?\n/);
    const stateLine = lines.find((line) => line.includes("state = ")) || null;
    state = stateLine ? stateLine.split("state = ")[1].trim() : null;
    loaded = Boolean(state && ["running", "spawn scheduled", "waiting", "pending"].includes(state)) || /\bpid = \d+\b/.test(output);
  } catch {
    loaded = false;
  }
  console.log(JSON.stringify({
    label: LABEL,
    installed,
    loaded,
    state,
    plistPath: PLIST_PATH,
    url: dashboardUrlFromConfig(config)
  }, null, 2));
}

main();

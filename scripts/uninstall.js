#!/usr/bin/env node
"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

const LABEL = "com.codex.usage-dashboard";
const PROJECT_ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.join(PROJECT_ROOT, "data");
const PLIST_PATH = path.join(os.homedir(), "Library", "LaunchAgents", `${LABEL}.plist`);
const HISTORY_DB_PATH = path.join(DATA_DIR, "usage-history.sqlite");
const CACHE_PATH = path.join(DATA_DIR, "usage-cache.json");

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

function main() {
  runLaunchctl(["unload", PLIST_PATH]);
  if (fs.existsSync(PLIST_PATH)) {
    fs.unlinkSync(PLIST_PATH);
  }
  if (fs.existsSync(HISTORY_DB_PATH)) {
    fs.unlinkSync(HISTORY_DB_PATH);
  }
  if (fs.existsSync(CACHE_PATH)) {
    fs.unlinkSync(CACHE_PATH);
  }
  console.log(`Removed launch agent: ${PLIST_PATH}`);
  console.log(`Removed archive db: ${HISTORY_DB_PATH}`);
}

main();

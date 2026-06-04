#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const {
  CACHE_PATH,
  CONFIG_PATH,
  HISTORY_DB_PATH
} = require("./collect-usage");
const { createBackup } = require("./backup");

const RESTORE_TARGETS = new Map([
  ["config.json", CONFIG_PATH],
  ["usage-cache.json", CACHE_PATH],
  ["usage-history.sqlite", HISTORY_DB_PATH]
]);

function usage() {
  console.error("Usage: npm run restore -- <backup-directory>");
}

function readManifest(backupDir) {
  const manifestPath = path.join(backupDir, "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Backup manifest not found: ${manifestPath}`);
  }
  return JSON.parse(fs.readFileSync(manifestPath, "utf8"));
}

function restoreBackup(backupDir) {
  const resolvedBackupDir = path.resolve(backupDir);
  const manifest = readManifest(resolvedBackupDir);
  if (!Array.isArray(manifest.files) || manifest.files.length === 0) {
    throw new Error("Backup manifest does not contain restorable files.");
  }

  const safety = createBackup("pre-restore");
  const restored = [];

  for (const file of manifest.files) {
    const name = file && file.name ? path.basename(file.name) : null;
    const targetPath = RESTORE_TARGETS.get(name);
    if (!targetPath) {
      continue;
    }
    const sourcePath = path.join(resolvedBackupDir, name);
    if (!fs.existsSync(sourcePath)) {
      throw new Error(`Backup file is missing: ${sourcePath}`);
    }
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.copyFileSync(sourcePath, targetPath);
    restored.push({ name, targetPath });
  }

  if (!restored.length) {
    throw new Error("No known dashboard data files were restored.");
  }

  return {
    restored,
    safetyBackupDir: safety.backupDir
  };
}

function main() {
  const backupDir = process.argv[2];
  if (!backupDir) {
    usage();
    process.exit(2);
  }
  const result = restoreBackup(backupDir);
  console.log(JSON.stringify({ ok: true, ...result }, null, 2));
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(error && error.stack ? error.stack : String(error));
    process.exit(1);
  }
}

module.exports = {
  restoreBackup
};

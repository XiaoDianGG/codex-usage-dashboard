#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const {
  CACHE_PATH,
  CONFIG_PATH,
  HISTORY_DB_PATH,
  PROJECT_ROOT,
  loadHistoryArchiveStatus
} = require("./collect-usage");

const BACKUP_ROOT = path.join(PROJECT_ROOT, "backups");

function stamp() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  return [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate())
  ].join("") + "-" + [
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds())
  ].join("");
}

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function copyIfExists(sourcePath, targetDir) {
  if (!fs.existsSync(sourcePath)) {
    return null;
  }
  const stat = fs.statSync(sourcePath);
  const targetName = path.basename(sourcePath);
  const targetPath = path.join(targetDir, targetName);
  fs.copyFileSync(sourcePath, targetPath);
  return {
    name: targetName,
    sourcePath,
    backupPath: targetPath,
    sizeBytes: stat.size,
    updatedAt: stat.mtime.toISOString()
  };
}

function createBackup(label = "manual") {
  const safeLabel = String(label || "manual").replace(/[^a-z0-9_-]+/gi, "-").replace(/^-+|-+$/g, "") || "manual";
  const backupDir = path.join(BACKUP_ROOT, `${safeLabel}-${stamp()}`);
  ensureDir(backupDir);

  const files = [
    copyIfExists(CONFIG_PATH, backupDir),
    copyIfExists(CACHE_PATH, backupDir),
    copyIfExists(HISTORY_DB_PATH, backupDir)
  ].filter(Boolean);

  const manifest = {
    version: 1,
    label: safeLabel,
    createdAt: new Date().toISOString(),
    projectRoot: PROJECT_ROOT,
    files,
    archive: loadHistoryArchiveStatus()
  };
  fs.writeFileSync(path.join(backupDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  return { backupDir, manifest };
}

function main() {
  const label = process.argv[2] || "manual";
  const { backupDir, manifest } = createBackup(label);
  console.log(JSON.stringify({
    ok: true,
    backupDir,
    files: manifest.files.map((file) => file.name)
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = {
  BACKUP_ROOT,
  createBackup
};

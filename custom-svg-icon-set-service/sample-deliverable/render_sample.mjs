#!/usr/bin/env node
// Renders preview-sheet.html to preview-sheet.png (1200x1400) with headless Chrome.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WIDTH = 1200;
const HEIGHT = 1400;

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    "/usr/local/bin/google-chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter(Boolean);
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

const browser = findBrowser();
if (!browser) {
  console.error("No Chrome/Chromium found. Set CHROME_PATH to a Chrome binary.");
  process.exit(1);
}

const outPath = path.join(HERE, "preview-sheet.png");
const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "fieldnote-icon-preview-"));
try {
  fs.rmSync(outPath, { force: true });
  const result = spawnSync(
    browser,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--disable-background-networking",
      "--hide-scrollbars",
      "--no-first-run",
      "--no-default-browser-check",
      "--force-device-scale-factor=1",
      `--user-data-dir=${profileDir}`,
      `--screenshot=${outPath}`,
      `--window-size=${WIDTH},${HEIGHT}`,
      pathToFileURL(path.join(HERE, "preview-sheet.html")).href,
    ],
    { stdio: "ignore", timeout: 60000 },
  );
  if (result.status !== 0 || !fs.existsSync(outPath)) {
    console.error("Chrome did not produce preview-sheet.png");
    process.exit(1);
  }
  console.log(`rendered preview-sheet.png (${WIDTH}x${HEIGHT}, ${(fs.statSync(outPath).size / 1024).toFixed(1)} KB)`);
} finally {
  fs.rmSync(profileDir, { recursive: true, force: true });
}

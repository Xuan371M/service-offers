#!/usr/bin/env node
// Renders market-sizing-sample.html to a one-page US Letter PDF and a PNG preview.
// Requires Google Chrome/Chromium (set CHROME_PATH to override) and poppler-utils (pdftoppm).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const HTML = path.join(HERE, "market-sizing-sample.html");
const PDF = path.join(HERE, "market-sizing-sample.pdf");
const PNG_BASE = path.join(HERE, "market-sizing-sample");

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    "/usr/local/bin/google-chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  ].filter(Boolean);
  return candidates.find((c) => fs.existsSync(c)) || null;
}

const browser = findBrowser();
if (!browser) {
  console.error("No Chrome/Chromium found. Set CHROME_PATH to a Chrome binary.");
  process.exit(1);
}

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "market-sizing-sample-"));
try {
  fs.rmSync(PDF, { force: true });
  const res = spawnSync(
    browser,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--disable-background-networking",
      "--no-first-run",
      "--no-default-browser-check",
      "--no-pdf-header-footer",
      `--user-data-dir=${profile}`,
      `--print-to-pdf=${PDF}`,
      pathToFileURL(HTML).href,
    ],
    { stdio: "inherit", timeout: 90000 },
  );
  if (res.status !== 0 || !fs.existsSync(PDF)) {
    console.error("Chrome failed to render the PDF.");
    process.exit(1);
  }
} finally {
  fs.rmSync(profile, { recursive: true, force: true });
}

const png = spawnSync("pdftoppm", ["-png", "-r", "120", "-singlefile", PDF, PNG_BASE], { stdio: "inherit" });
if (png.status !== 0 || !fs.existsSync(PNG_BASE + ".png")) {
  console.error("pdftoppm failed to render the PNG preview.");
  process.exit(1);
}

const kb = (f) => `${(fs.statSync(f).size / 1024).toFixed(1)} KB`;
console.log(`PDF: ${path.relative(HERE, PDF)} (${kb(PDF)})`);
console.log(`PNG: ${path.relative(HERE, PNG_BASE + ".png")} (${kb(PNG_BASE + ".png")})`);

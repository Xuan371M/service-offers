#!/usr/bin/env node
// Rebuild brand-style-guide-sample.pdf and brand-style-guide-sample.png from the HTML source.
// Requires Google Chrome/Chromium (or CHROME_PATH) and poppler-utils (pdftoppm).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(here, "brand-style-guide-sample.html");
const pdfPath = path.join(here, "brand-style-guide-sample.pdf");
const pngPath = path.join(here, "brand-style-guide-sample.png");

const chrome = [process.env.CHROME_PATH, "/usr/local/bin/google-chrome", "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser"].filter(Boolean).find((p) => fs.existsSync(p));
if (!chrome) throw new Error("No Chrome/Chromium binary found; set CHROME_PATH");

execFileSync(chrome, [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--no-first-run", "--no-default-browser-check",
  "--no-pdf-header-footer", `--print-to-pdf=${pdfPath}`, pathToFileURL(htmlPath).href,
], { stdio: "pipe", timeout: 120000 });
console.log(`wrote ${path.basename(pdfPath)}`);

execFileSync("pdftoppm", ["-png", "-r", "120", "-singlefile", pdfPath, pngPath.replace(/\.png$/, "")], { stdio: "pipe", timeout: 120000 });
console.log(`wrote ${path.basename(pngPath)}`);

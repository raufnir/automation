/**
 * Rebuild Rauf-Automation-Engineering.pdf from index.html.
 *
 *   npm i playwright          # once, in this folder
 *   node tools/render-pdf.mjs
 *
 * Two things this does that a "save as PDF" extension does not:
 *
 *   1. Serves the folder over HTTP instead of opening file://. The page makes
 *      no network calls of its own, so file:// happens to work today — but it
 *      breaks the moment anything fetches, and the failure looks like a
 *      layout bug rather than a protocol one.
 *
 *   2. Forces every scroll-reveal open and every lazy image loaded before
 *      printing. .rv elements start at opacity 0; print them un-revealed and
 *      whole sections come out blank.
 *
 * Output is 46 A4 pages at ~1.9 MB with selectable text. If the page count
 * changes, update the three "46 pp · 1.9 MB" labels in index.html — hero,
 * #next and the footer — or the page advertises a file that no longer exists.
 */
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "Rauf-Automation-Engineering.pdf");
const PORT = 6410;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".txt": "text/plain",
};

const srv = createServer(async (req, res) => {
  try {
    const url = decodeURIComponent(req.url.split("?")[0]);
    const file = path.join(root, url === "/" ? "index.html" : url);
    const body = await readFile(file);
    res.writeHead(200, { "content-type": MIME[path.extname(file)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end("404");
  }
});
await new Promise((r) => srv.listen(PORT, "127.0.0.1", r));

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: "networkidle" });

await page.evaluate(async () => {
  document.querySelectorAll("img[loading]").forEach((i) => (i.loading = "eager"));
  document.querySelectorAll(".rv").forEach((e) => e.classList.add("rv-in"));
  await Promise.all(
    [...document.images].map((i) =>
      i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }),
    ),
  );
});
await page.waitForTimeout(600);

await page.emulateMedia({ media: "print" });
await page.pdf({
  path: out,
  format: "A4",
  printBackground: true,
  margin: { top: "14mm", bottom: "14mm", left: "12mm", right: "12mm" },
});

await browser.close();
srv.close();
console.log("written", out);

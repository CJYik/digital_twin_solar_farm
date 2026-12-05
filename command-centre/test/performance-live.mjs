import { chromium } from "playwright";
import http from "node:http";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
const base = process.env.VSF_URL || "http://127.0.0.1:8080";
const output = new URL("../../test-results/", import.meta.url);
await fs.mkdir(output, { recursive: true });
function raw(file, encoding) {
  return new Promise((resolve, reject) =>
    http
      .get(base + file, { headers: { "accept-encoding": encoding } }, (res) => {
        let bytes = 0;
        res.on("data", (b) => (bytes += b.length));
        res.on("end", () => resolve({ bytes, encoding: res.headers["content-encoding"] || "identity" }));
      })
      .on("error", reject),
  );
}
const transfer = [];
for (const file of ["/assets/farm.js", "/assets/dashboard.js", "/helio.html"]) {
  const plain = await raw(file, "identity"),
    gzip = await raw(file, "gzip");
  transfer.push({
    file,
    plain: plain.bytes,
    gzip: gzip.bytes,
    savedPercent: Math.round((1 - gzip.bytes / plain.bytes) * 100),
  });
}
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || "chrome",
  args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"],
});
const data = { transfer, days: [], strings: {}, hidden: {} };
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (r) => r.abort());
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base + "/dashboard.html", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.querySelector('#csvg path[stroke="#f5a623"]'));
  for (const day of ["2026-11-21", "2026-12-01"]) {
    const response = page.waitForResponse((r) => {
      const u = new URL(r.url());
      return (
        u.pathname === "/api/v1/history/chart" &&
        u.searchParams.get("ids")?.includes("INV-01,INV-02") &&
        u.searchParams.get("start_time") === day + "T00:00:00+08:00"
      );
    });
    await page.locator("#cDay").selectOption(String(Date.parse(day + "T00:00:00+08:00")));
    const payload = await (await response).json();
    assert.equal(payload.data.truncated, false);
    assert.ok(payload.data.series.every((s) => s.points.length === 288));
    await page.waitForFunction(() => {
      const p = document.querySelector('#csvg path[stroke="#f5a623"]');
      return p && (p.getAttribute("d").match(/L/g) || []).length === 287;
    });
    data.days.push({ day, series: payload.data.series.length, samples: 288 });
  }
  let stringRequests = 0;
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.pathname === "/api/v1/history/chart" && u.searchParams.get("metrics") === "current_a")
      stringRequests++;
  });
  await page.locator('[data-v="inv"]').click();
  await page.waitForFunction(() => {
    const paths = [...document.querySelectorAll("#csvg path[stroke]")];
    return paths.length === 18 && paths.every((p) => (p.getAttribute("d").match(/L/g) || []).length === 287);
  });
  assert.equal(stringRequests, 1);
  data.strings = { requests: stringRequests, series: 18, samples: 288 };
  await page.locator("#cfig").screenshot({ path: fileURLToPath(new URL("optimized-chart.png", output)) });
  await page.goto(base + "/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__vsf, null, { timeout: 60000 });
  const measure = () => page.evaluate(() => window.__vsf.renderer.info.render.frame);
  let start = await measure();
  await page.waitForTimeout(1000);
  data.hidden.visibleFrames = (await measure()) - start;
  await page.evaluate(() => (window.__vsfPaused = true));
  await page.waitForTimeout(300);
  start = await measure();
  await page.waitForTimeout(1000);
  data.hidden.pausedFrames = (await measure()) - start;
  assert.equal(data.hidden.pausedFrames, 0);
  await page.evaluate(() => (window.__vsfPaused = false));
  start = await measure();
  await page.waitForTimeout(1000);
  data.hidden.resumedFrames = (await measure()) - start;
  assert.ok(data.hidden.resumedFrames > 0);
  assert.deepEqual(errors, []);
  data.errors = errors;
  await fs.writeFile(new URL("performance-verification.json", output), JSON.stringify(data, null, 2));
  console.log(JSON.stringify(data, null, 2));
} finally {
  await browser.close();
}

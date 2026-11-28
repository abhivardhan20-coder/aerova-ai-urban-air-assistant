import { chromium } from "playwright";

const url = process.env.AEROVA_TEST_URL || "http://127.0.0.1:3106";
const options = process.env.AEROVA_BROWSER
  ? { executablePath: process.env.AEROVA_BROWSER }
  : {};
const browser = await chromium.launch(options);
const results = [];
try {
  for (let run = 0; run < 3; run++) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    const devtools = await context.newCDPSession(page);
    await devtools.send("Network.enable");
    await devtools.send("Network.setCacheDisabled", { cacheDisabled: true });
    await devtools.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 150,
      downloadThroughput: 200_000,
      uploadThroughput: 75_000,
    });
    await devtools.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.addInitScript(() => {
      const metrics = {
        lcp: 0,
        cls: 0,
        windowStart: 0,
        previousShift: 0,
        shiftSum: 0,
      };
      window.aerovaMetrics = metrics;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) metrics.lcp = entry.startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.hadRecentInput) continue;
          if (
            entry.startTime - metrics.previousShift > 1000 ||
            entry.startTime - metrics.windowStart > 5000
          ) {
            metrics.shiftSum = 0;
            metrics.windowStart = entry.startTime;
          }
          metrics.previousShift = entry.startTime;
          metrics.shiftSum += entry.value;
          metrics.cls = Math.max(metrics.cls, metrics.shiftSum);
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto(url, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => window.aerovaMetrics.lcp > 0);
    results.push(
      await page.evaluate(() => {
        const nav = performance.getEntriesByType("navigation")[0];
        const resources = performance.getEntriesByType("resource");
        return {
          lcpMs: Math.round(window.aerovaMetrics.lcp),
          cls: Number(window.aerovaMetrics.cls.toFixed(4)),
          ttfbMs: Math.round(nav.responseStart),
          encodedBodyBytes: [nav, ...resources].reduce(
            (total, r) => total + r.encodedBodySize,
            0,
          ),
        };
      }),
    );
    await context.close();
  }
  console.log(
    JSON.stringify(
      {
        viewport: "390x844",
        cpuSlowdown: 4,
        downstreamMbps: 1.6,
        latencyMs: 150,
        results,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}

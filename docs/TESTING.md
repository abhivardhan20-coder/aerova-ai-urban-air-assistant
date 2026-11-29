# Testing and verification

Run `npm run coverage` for deterministic and integration tests. Coverage includes the domain, environment, forecast model, impact report, assistant and server code plus the Worker entry point. Browser hooks are exercised by the Playwright suite. The coverage command enforces minimums of 90% statements, 80% branches, 90% functions and 93% lines for the measured code. The assistant fixtures validate provider protocols, output, privacy and fallback behavior. Real forecasts and Gemini run in the release smoke test.

| Check | Observed result |
| --- | --- |
| Unit and integration | 141 tests passed in 11 files on Windows with Node 25. |
| Measured code coverage | 94.06% statements, 85.52% branches, 95.90% functions and 96.72% lines, including the forecast and impact report models. |
| Type check and lint | `npm run typecheck` and `npm run lint` exited successfully. |
| Production packaging | `npm run build` compiled the Next.js server and all three API routes. `npm run build:site` prerendered nine experience pages, secured inline scripts with SHA-256 CSP hashes and bundled three API handlers for the Worker. |
| Dependency audit | `npm audit --audit-level=low` returned zero known advisories. |
| Real environmental services | Sites version 9 returned HTTP 200 for Delhi city search, live data and demo data. The live response had 96 modeled hours and US AQI 232 valid at 13:30 IST on 29 Nov 2026. The demo returned the fixed sample 168. |
| Real Gemini inference | The public ChatGPT Sites release returned sourced English demo and Hindi live household answers, plus a validated seven-day community plan. |
| Real local inference | SmolLM2-360M-Instruct Q4_K_M via llama.cpp returned a validated action selection for English demo (942 ms) and Hindi live (1,151 ms), plus a validated seven-day community plan with its lead selected by the model (1,321 ms). |
| Worker delivery | Tests verify independent runtime bindings and caches, method rejection, GET/HEAD parity, gzip and identity assets, and CSP nonces. |
| Accessibility | Zero violations in axe scans of all nine pages in EN light and HI dark. Overview fits widths of 1920, 1366, 768, 390 and 360 px. All five household tools also fit a 320 px Hindi dark-mode viewport. The skip link and location dialog passed keyboard focus checks. |
| Targeted regressions | City search recovers from a stalled request while preset results remain selectable. The forecast table can be scrolled by keyboard. The planner restores saved values outside its preset choices. The impact report covers local midnight and distinguishes missing estimates from zero. Rate limit tests cover capacity, expiry and trusted client addresses. Forecast recovery tests cover coalescing, timeouts, credential isolation and stale-cache retention. |
| Earlier clean checkout | A Git clone of the preceding release installed 403 packages with `npm ci`, ran `npm run build:site` and passed the then-current 15 Chromium journeys in Worker mode with an empty worktree afterward. |
| Source and history | The tracked source is below 1 MB and the Git object store is below 1 MiB. `npm run audit:source` found no common credential signatures in the index or history and no generated paths in the index. Synthetic checks confirmed that the auditor reports the path of an indexed or historical match while keeping its value out of logs. |

## Browser journeys

Build the app, install Chromium and run `npm run e2e`. By default, Playwright starts the production server. Set `AEROVA_TEST_WORKER=1` for the packaged Worker after `npm run build:site`. Install all three engines with `npx playwright install chromium firefox webkit` and set `AEROVA_CROSS_BROWSER=1` to run the CI browser matrix. `AEROVA_TEST_URL` selects an existing server, and `AEROVA_BROWSER` can select a Chromium executable. Traces and screenshots stay outside source control. [Playwright browser installation](https://playwright.dev/docs/browsers)

The suite runs 35 journeys each on Chromium, Firefox and WebKit. It includes city-search recovery, keyboard forecast scrolling, saved Planner values, bilingual assistant and household workflows, and accessibility scans. It uses deterministic samples or controlled data for reproducible calculations. The Linux CI run for version 10 passed the complete matrix. The public version 10 also passed all 35 Chromium journeys. [Traceability](REQUIREMENTS_TRACEABILITY.md) · [Linux CI](https://github.com/abhivardhan20-coder/aerova-ai-urban-air-assistant/actions/runs/46285665200)

## Mobile lab performance

The packaged Overview HTML, linked scripts and styles, font and hero image total 251,229 gzip bytes across 14 responses. The same resources totaled 250,060 gzip bytes in version 9.

Three interleaved mobile runs per build used Lighthouse 12.8.2 and headless Chrome 158 against the version 9 and `022932b` Workers on loopback. The median performance score increased from 89 to 93. Median Total Blocking Time dropped from 386 ms to 221 ms, and median Largest Contentful Paint changed from 2.62 to 2.59 seconds. All six runs reported 0 Cumulative Layout Shift and 100/100 automated accessibility. The updated Overview exposes its main image to the preload scanner at high priority. Repeat the check with `npx --yes lighthouse@12.8.2 http://127.0.0.1:3107/ --only-categories=performance,accessibility`. [Lighthouse audit method](https://developer.chrome.com/docs/lighthouse/overview) · [Chrome guidance for image discovery](https://web.dev/articles/optimize-lcp)

Version 9 measured 85/100 for mobile performance and 100/100 for automated accessibility in a separate public Lighthouse run on 29 Nov 2026. Largest Contentful Paint was 1.9 seconds, Total Blocking Time was 540 ms and Cumulative Layout Shift was 0. Field metrics and manual screen-reader behavior remain unmeasured.

The same public audit on version 10 reported 84/100 for mobile performance and 100/100 for automated accessibility, with 1.91 seconds Largest Contentful Paint, 583 ms Total Blocking Time and zero Cumulative Layout Shift.

## Release verification

Set `AEROVA_TEST_URL` and `AEROVA_REQUIRE_AI=1` and run `node scripts/smoke.mjs` to verify live data, grounded bilingual inference and the community workflow. The local inference run used checksum `2fa3f013dcdd7b99f9b237717fa0b12d75bbb89984cc1274be1471a465bac9c2` for the model weights. Gemini and Ollama also have controlled adapter tests. Current provider values, inference latency and cold starts vary by time and host. [Publication status](DEPLOYMENT.md)

On 29 Nov 2026, the packaged recovery build returned a fresh, 96-hour Delhi forecast in 2.10 seconds during a Render outage. This check used the real Render and Open-Meteo endpoints with the optional backend configured.

At 14:21 IST on 29 Nov 2026, a strict smoke test on public Sites version 9 confirmed Gemini 3.5 Flash-Lite produced the English demo answer in 1.47 s, the Hindi answer with live data in 1.39 s and the seven-day community plan in 1.68 s. All 29 Chromium journeys passed against that release in about 72 seconds. [ChatGPT Sites release](https://aerova-air-companion.restedmoth2.chatgpt.site/)

At 22:27 IST on 28 Nov 2026, a strict smoke test on public Sites version 8 confirmed Gemini 3.5 Flash-Lite produced the English demo answer in 1.05 s, the Hindi answer with live data in 1.45 s and the seven-day community plan in 1.32 s. All 22 Chromium journeys passed against the same public version in 59.7 seconds. [ChatGPT Sites release](https://aerova-air-companion.restedmoth2.chatgpt.site/)

On 28 Nov 2026 at 16:02 IST, the public HTTPS app returned a fresh Delhi Open-Meteo model estimate with 96 forecast hours, valid city-search results and the separate Delhi demonstration. Strict smoke tests confirmed the hosted llama.cpp model selected the English household action in 1.85 s, the Hindi household action in 15.70 s and the lead for a complete seven-day community plan in 20.69 s. The GitHub Linux job passed from the deployed commit. [Live app](https://aerova-ai-urban-air.onrender.com/) · [Linux CI](https://github.com/abhivardhan20-coder/aerova-ai-urban-air-assistant/actions/runs/46135396203)

All 15 browser journeys also passed against the Render URL from fresh Chromium contexts. That run took 44.5 seconds, including the model-powered assistant journey.

# Testing and verification

Run `npm run coverage` for deterministic and integration tests. Coverage includes the domain, environment, assistant and server code plus the Worker entry point. Browser hooks are exercised by the Playwright suite. The coverage command enforces minimums of 90% statements, 80% branches, 90% functions and 93% lines for the measured code. The assistant fixtures validate provider protocols, output, privacy and fallback behavior. Real forecasts and Gemini run in the separate release smoke test.

| Check | Observed result |
| --- | --- |
| Unit and integration | 121 tests passed in eight files on Windows with Node 25. |
| Measured code coverage | 93.12% statements, 84.34% branches, 95.45% functions and 96.05% lines across the expanded server and domain scope. |
| Type check and lint | `npm run typecheck` and `npm run lint` exited successfully. |
| Production packaging | `npm run build` compiled the Next.js server and all three API routes. `npm run build:site` prerendered nine experience pages, secured inline scripts with SHA-256 CSP hashes and bundled three API handlers for the Worker. |
| Dependency audit | `npm audit --audit-level=low` returned zero known advisories. |
| Real environmental services | Sites version 9 returned HTTP 200 for Delhi city search, live data and demo data. The live response had 96 modeled hours and US AQI 232 valid at 13:30 IST on 29 Nov 2026. The demo returned the fixed sample 168. |
| Real Gemini inference | The public ChatGPT Sites release returned sourced English demo and Hindi live household answers, plus a validated seven-day community plan. |
| Real local inference | SmolLM2-360M-Instruct Q4_K_M via llama.cpp returned a validated action selection for English demo (942 ms) and Hindi live (1,151 ms), plus a validated seven-day community plan with its lead selected by the model (1,321 ms). |
| Worker delivery | Tests verify independent runtime bindings and caches, method rejection, GET/HEAD parity, gzip and identity assets, and CSP nonces. |
| Accessibility | Zero violations in axe scans of all nine pages in EN light and HI dark. Overview fits widths of 1920, 1366, 768, 390 and 360 px. All five household tools also fit a 320 px Hindi dark-mode viewport. The skip link and location dialog passed keyboard focus checks. |
| Targeted regressions | The smog briefing uses different precautions at controlled AQI values of 201 and 301. A fresh live forecast is shared across Overview → Planner → Overview with one API request. Manual refresh makes another request, a stalled request becomes stale across pages, and an expiring model triggers a refresh. The inference fixture verifies Unicode contact and coordinate redaction. |
| Earlier clean checkout | A Git clone of the preceding release installed 403 packages with `npm ci`, ran `npm run build:site` and passed the then-current 15 Chromium journeys in Worker mode with an empty worktree afterward. |
| Source and history | The tracked source is about 0.95 MB. The Git object store is below 1 MiB. `npm run audit:source` found no common credential signatures or generated paths in the index and history. |

## Browser journeys

Build the app, install Chromium and run `npm run e2e`. By default, Playwright starts the production server. Set `AEROVA_TEST_WORKER=1` for the packaged Worker after `npm run build:site`. Install all three engines with `npx playwright install chromium firefox webkit` and set `AEROVA_CROSS_BROWSER=1` to run the CI browser matrix. `AEROVA_TEST_URL` selects an existing server, and `AEROVA_BROWSER` can select a Chromium executable. Traces and screenshots stay outside source control. [Playwright browser installation](https://playwright.dev/docs/browsers)

The suite contains the dashboard and location journeys, optional profile and reset, mobile navigation, forecast failure, chat, urgent symptom routing, the community export, planner, indoor assessment, travel comparison, family plan and reminder, impact reports, and visual accessibility checks across five screen sizes. It uses deterministic sample or controlled data for reproducible calculations. The release candidate passed all 87 checks against the packaged Worker in three minutes on Windows. Chromium 149.0.7827.55, Firefox 159.0 and WebKit 27.2 each ran 29 checks. [Traceability](REQUIREMENTS_TRACEABILITY.md)

## Mobile lab performance

Three fresh Chromium contexts at 390 × 844 used 4× CPU slowdown, 1.6 Mbps downlink, 150 ms configured latency and a disabled browser cache. The English demo overview served over loopback transferred 211,594 bytes of encoded response bodies per run. Largest Contentful Paint was 2.40, 2.96 and 2.57 seconds. Cumulative Layout Shift was 0 in all three runs. Run `node scripts/browser-metrics.mjs` against the packaged server to repeat the lab check.

On 29 Nov 2026, Lighthouse 12.8.2 in headless Chrome 158 measured 85/100 for mobile performance and 100/100 for automated accessibility on the public Overview. Largest Contentful Paint was 1.9 seconds and Cumulative Layout Shift was 0. Total Blocking Time was 540 ms. The 90 performance target remains open for this lab run. Field metrics and manual screen-reader behavior remain unmeasured. [Lighthouse audit method](https://developer.chrome.com/docs/lighthouse/overview)

## Release verification

Set `AEROVA_TEST_URL` and `AEROVA_REQUIRE_AI=1` and run `node scripts/smoke.mjs` to verify live data, grounded bilingual inference and the community workflow. The local inference run used checksum `2fa3f013dcdd7b99f9b237717fa0b12d75bbb89984cc1274be1471a465bac9c2` for the model weights. Gemini and Ollama also have controlled adapter tests. Current provider values, inference latency and cold starts vary by time and host. [Publication status](DEPLOYMENT.md)

At 14:21 IST on 29 Nov 2026, a strict smoke test on public Sites version 9 confirmed Gemini 3.5 Flash-Lite produced the English demo answer in 1.47 s, the Hindi answer with live data in 1.39 s and the seven-day community plan in 1.68 s. All 29 Chromium journeys passed against that release in about 72 seconds. [ChatGPT Sites release](https://aerova-air-companion.restedmoth2.chatgpt.site/)

At 22:27 IST on 28 Nov 2026, a strict smoke test on public Sites version 8 confirmed Gemini 3.5 Flash-Lite produced the English demo answer in 1.05 s, the Hindi answer with live data in 1.45 s and the seven-day community plan in 1.32 s. All 22 Chromium journeys passed against the same public version in 59.7 seconds. [ChatGPT Sites release](https://aerova-air-companion.restedmoth2.chatgpt.site/)

On 28 Nov 2026 at 16:02 IST, the public HTTPS app returned a fresh Delhi Open-Meteo model estimate with 96 forecast hours, valid city-search results and the separate Delhi demonstration. Strict smoke tests confirmed the hosted llama.cpp model selected the English household action in 1.85 s, the Hindi household action in 15.70 s and the lead for a complete seven-day community plan in 20.69 s. The GitHub Linux job passed from the deployed commit. [Live app](https://aerova-ai-urban-air.onrender.com/) · [Linux CI](https://github.com/abhivardhan20-coder/aerova-ai-urban-air-assistant/actions/runs/46135396203)

All 15 browser journeys also passed against the Render URL from fresh Chromium contexts. That run took 44.5 seconds, including the model-powered assistant journey.

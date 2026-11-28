# Testing and verification

Run `npm run coverage` for deterministic and integration tests. Coverage targets `src/domain` and `src/environment`. `tests/assistant.test.ts` validates the Gemini, OpenAI-compatible and Ollama adapter protocols with controlled responses and verifies output validation, privacy and safe failure. A live model and an upstream smoke run are separate from CI.

| Check | Observed result |
| --- | --- |
| Unit and integration | 110 tests passed in seven files on Windows with Node 25. |
| Critical logic coverage | 96.01% statements, 91.36% branches, 98.09% functions and 97.81% lines. |
| Type check and lint | `npm run typecheck` and `npm run lint` exited successfully. |
| Production packaging | `npm run build:site` prerendered nine experience pages, secured inline scripts with SHA-256 CSP hashes and bundled three API handlers. |
| Dependency audit | `npm audit --audit-level=low` returned zero known advisories. |
| Real environmental services | On 28 Nov 2026 the production API returned HTTP 200 for New Delhi city search, live and demo data. Live had 96 modeled hours and US AQI 246, valid at 14:30 IST. The separately requested demo returned the fixed sample 168. |
| Real Gemini inference | The public ChatGPT Sites release returned sourced English demo and Hindi live household answers, plus a validated seven-day community plan. |
| Real local inference | SmolLM2-360M-Instruct Q4_K_M via llama.cpp returned a validated action selection for English demo (942 ms) and Hindi live (1,151 ms), plus a validated seven-day community plan with its lead selected by the model (1,321 ms). |
| Chromium | 15 of 15 journeys passed against the packaged release. |
| Accessibility | The overview axe checks found zero automated WCAG-tagged violations in EN light and HI dark. Verified widths were 1920, 1366, 768, 390 and 360 px. All five household tools also fit a 320 px Hindi dark-mode viewport. |
| Clean checkout | A fresh local Git clone installed 403 packages with `npm ci`, ran `npm run build:site` and passed all 15 Chromium journeys in Worker mode with an empty worktree afterward. |
| Source and history | The tracked source is about 0.9 MB. The Git object store is under 0.4 MB. `npm run audit:source` found no common credential signatures or generated paths in the index and history. |

## Browser journeys

Build the app, install Chromium and run `npm run e2e`. By default, Playwright starts the production server. Set `AEROVA_TEST_WORKER=1` for the packaged Worker after `npm run build:site`. An existing server can be tested via `AEROVA_TEST_URL`. `AEROVA_BROWSER` optionally selects an existing Chromium executable. Traces and responsive screenshots are kept outside source control.

The suite contains the dashboard and location journeys, optional profile and reset, mobile navigation, forecast failure, chat, urgent symptom routing, the community export, planner, indoor assessment, travel comparison, family plan and reminder, impact reports, and visual accessibility checks across five screen sizes. It uses deterministic sample or controlled data for reproducible calculations. See [traceability](REQUIREMENTS_TRACEABILITY.md).

## Mobile lab performance

Three fresh Chromium contexts at 390 × 844 with 4× CPU slowdown, 1.6 Mbps downlink, 150 ms configured latency and the browser cache disabled. The app ran on loopback. The English demo overview transferred 211,857 bytes of encoded response bodies per run. Largest Contentful Paint was 2.07, 2.38 and 2.85 seconds, and Cumulative Layout Shift was 0 across all runs. These figures are reproducible with `node scripts/browser-metrics.mjs` against the packaged server. Field metrics and Lighthouse scores remain unmeasured.

## Release verification

Set `AEROVA_TEST_URL` and `AEROVA_REQUIRE_AI=1` and run `node scripts/smoke.mjs` to verify live data, grounded bilingual inference and the community workflow. The local inference run used checksum `2fa3f013dcdd7b99f9b237717fa0b12d75bbb89984cc1274be1471a465bac9c2` for the model weights. Gemini and Ollama also have controlled adapter tests. Current provider values, inference latency and cold starts vary by time and host. [Publication status](DEPLOYMENT.md)

On 28 Nov 2026 at 16:50 IST, the public Sites release returned city-search results and a fresh Delhi estimate of US AQI 252 valid at 16:30 IST, with 96 modeled hours. The separate demo returned the fixed sample 168. Strict smoke tests confirmed Gemini 3.5 Flash-Lite produced the English demo answer in 1.10 s, the Hindi answer with live data in 1.10 s and the seven-day community plan in 1.58 s. [ChatGPT Sites release](https://aerova-air-companion.restedmoth2.chatgpt.site/)

All 15 Chromium journeys passed on the same public Sites release in 30.7 seconds.

On 28 Nov 2026 at 16:02 IST, the public HTTPS app returned a fresh Delhi Open-Meteo model estimate with 96 forecast hours, valid city-search results and the separate Delhi demonstration. Strict smoke tests confirmed the hosted llama.cpp model selected the English household action in 1.85 s, the Hindi household action in 15.70 s and the lead for a complete seven-day community plan in 20.69 s. The GitHub Linux job passed from the deployed commit. [Live app](https://aerova-ai-urban-air.onrender.com/) · [Linux CI](https://github.com/abhivardhan20-coder/aerova-ai-urban-air-assistant/actions/runs/46135396203)

All 15 browser journeys also passed against the Render URL from fresh Chromium contexts. That run took 44.5 seconds, including the model-powered assistant journey.

# Testing and verification

Run `npm run coverage` for deterministic and integration tests. Coverage targets `src/domain` and `src/environment`. `tests/assistant.test.ts` validates the Gemini, OpenAI-compatible and Ollama adapter protocols with controlled responses and verifies output validation, privacy and safe failure. A live model and an upstream smoke run are separate from CI.

| Check | Observed result |
| --- | --- |
| Unit and integration | 106 tests passed in seven files on Windows with Node 25. |
| Critical logic coverage | 96.69% statements, 91.17% branches, 98.94% functions and 98.52% lines. |
| Type check | `tsc --noEmit` exited successfully. |
| Dependency audit | `npm audit --audit-level=low` returned zero known advisories after updating the build dependency. |
| Live data | Local production API returned HTTP 200, 96 modeled forecast hours and Delhi US AQI 199 for 27 Nov 2026 07:30 IST. This is one time-stamped provider model estimate. |

## Browser journeys

Build the app, install Chromium and run `npm run e2e`. By default, Playwright starts the production server. An existing server can be tested via `AEROVA_TEST_URL`. `AEROVA_BROWSER` optionally selects an existing Chromium executable. The test configuration retains traces on failure and writes captures outside source control.

The suite contains the dashboard and location journeys, optional profile and reset, mobile navigation, forecast failure, chat, urgent symptom routing, the community export, planner, indoor assessment, travel comparison, family plan and reminder, impact reports, and visual accessibility checks across five screen sizes. It uses deterministic sample or controlled data for reproducible calculations. See [traceability](REQUIREMENTS_TRACEABILITY.md).

## Release investigation

The public URL and independent release verification belong in [Deployment](DEPLOYMENT.md). Local or lab metrics describe only their run conditions. Current live-model responses, host cold starts and provider availability vary.

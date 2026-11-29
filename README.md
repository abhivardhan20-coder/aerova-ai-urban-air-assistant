# AEROVA AI

**Intelligent air. Healthier lives.**

[Open on ChatGPT Sites](https://aerova-air-companion.restedmoth2.chatgpt.site/) · [View the source](https://github.com/abhivardhan20-coder/aerova-ai-urban-air-assistant)

Aerova helps urban households interpret outdoor air quality, adapt daily routines, reduce indoor pollution sources and compare travel options. It starts with a labelled Delhi winter-smog demonstration. Choose **Live data** to request recent model estimates for your selected city. The same tools are available in English and Hindi without an account.

## Challenge 6 · Urban Air Quality Assistant

> Create a GenAI-powered assistant that helps families and communities navigate severe winter smog and urban air pollution. The application should suggest low-emission daily routines, indoor air quality hacks, and sustainable alternatives tailored to their location and lifestyle, while clearly explaining the direct impact of their choices.

**[Competition traceability matrix](docs/REQUIREMENTS_TRACEABILITY.md)** · [Six-category engineering audit](docs/EVALUATION_REPORT.md) · [Demo walkthrough](docs/SUBMISSION.md#demo-narration--approximately-2-minutes-45-seconds)

## What to try

| Challenge requirement | Where it works | How to verify |
| --- | --- | --- |
| GenAI-powered guidance | AI Assistant validates model-generated action ranking against a curated evidence catalog. | Ask about a school commute. Run the contextual chat journey and model selection tests. |
| Winter smog and urban pollution | Overview and Family Care use one US AQI scale with freshness and source attribution. | Inspect Demo AQI 168, then switch to Live. Run the dashboard and stale-provider tests. |
| Families and lifestyles | Settings stores optional household, work, transport and home preferences. | Save a multigenerational household and open Planner and Family Care. |
| Lower-emission daily routines | Daily Planner preserves commitments and selects relatively lower modeled exposure windows where possible. | Regenerate, edit and save a routine. Run the planner and time-zone tests. |
| Indoor air | Source-priority assessment and room-size CADR calculation. | Choose a smoke source and low budget, calculate room airflow, then record an action. |
| Sustainable alternatives and direct impact | Sustainable Travel compares scenarios. Impact Tracker counts confirmed actions and estimates. | Compare solo driving with a carpool, confirm a return trip and export your report. |
| Communities | Community generates a seven-day action plan, shares a local briefing and estimates a carpool scenario. | Choose an apartment society, generate a plan, tick an action and download the checklist. |
| Location-aware personalization | City search, approximate geolocation, saved cities and comparisons. | Change cities and compare results. Run the geocoding and location selection tests. |

## Run locally

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. Node.js 22.13 or newer is required. For a production build, use `npm run build` followed by `npm start`.

| Server variable | Purpose |
| --- | --- |
| `AEROVA_AI_PROVIDER` | `gemini` (default), `lmstudio` (loopback OpenAI-compatible server) or `ollama` (loopback). |
| `GEMINI_API_KEY` | Enables Gemini. Set it only in the server environment or an ignored `.env.local` file. |
| `GEMINI_MODEL` | Defaults to `gemini-3.5-flash-lite`. Choose an available Gemini model that supports structured output. |
| `LM_STUDIO_MODEL`, `OLLAMA_MODEL` | Name of the model served by the selected local runtime. |
| `OPEN_METEO_API_KEY` | Optional key for licensed customer endpoints. The public endpoints are for noncommercial use. |
| `AEROVA_FORECAST_ORIGIN` | Optional HTTPS origin of an Aerova deployment that serves live air and weather forecasts. |

The [environment template](.env.example) lists the supported configuration. A missing or unavailable model results in labelled, sourced guidance. The other tools work independently of the AI provider. Real forecasts require a network connection, a supported location and a current provider response.

## Architecture

Next.js App Router, React, strict TypeScript, Zod, Lucide and shared CSS provide a responsive interface and three request handlers. Prerendering limits server work and each tool loads its own code. Regional caches coalesce repeated provider requests. Charts use SVG and an equivalent table. The browser stores the optional profile, saved locations, plans and confirmed actions locally.

```mermaid
flowchart LR
  UI["Next.js pages · EN / HI"] --> Local["Browser preferences and history"]
  UI --> Domain["Calculators and planner"]
  UI --> API["Validated request handlers"]
  API --> Air["Open-Meteo · CAMS · GeoNames"]
  API --> Context["Evidence and scenario context"]
  Context --> LLM["Gemini or a local model"]
  LLM --> Validate["Verify returned actions and sources"]
  Validate --> UI
  Context --> UI
```

The [architecture](docs/ARCHITECTURE.md) and [API reference](docs/API_REFERENCE.md) describe data flow and error behavior.

## Tests and security

```sh
npm run typecheck
npm run lint
npm run coverage
npm run build
npx playwright install chromium
npm run e2e
npm run audit:source
npm audit
```

The production build passed 137 unit and integration tests. Coverage includes domain calculations, environmental data, the forecast model, impact reports, assistant logic, server handlers and the Sites Worker. CI runs the browser journeys on Chromium, Firefox and WebKit. The public Sites smoke test verifies live Delhi air data, Gemini 3.5 Flash-Lite responses in English and Hindi, and a seven-day community plan. [Verification report](docs/TESTING.md) · [Six-category evaluation](docs/EVALUATION_REPORT.md)

Security controls include bounded inputs, server-only credentials, fixed upstream destinations, timeouts, per-process abuse limits, validated model output and a hash-based production Content Security Policy. The browser renders AI output as text and draws evidence links from a curated catalog. [Security](SECURITY.md) · [Accessibility](docs/ACCESSIBILITY.md)

## Deployment

Deploy as a Next.js service with `npm ci && npm run build`, then `npm start`. Set the host's port and configure the AI provider using its secret settings. The Docker build supports a pinned local model on hosts that can run CPU inference. `npm run build:site` produces the server-capable Sites Worker artifact. [Deployment guide and verified public access](docs/DEPLOYMENT.md)

## Sources and limitations

- Live air readings are regional model estimates. Local conditions and actual indoor concentrations may differ. Every AQI is labelled **US AQI**. [Data sources and attribution](docs/DATA_SOURCES.md)
- CADR results are target particle-cleaning capacity. The planner's PM2.5 concentration–time proxy covers modeled outdoor intervals. Travel uses published UK operational factors as reference values unless users enter their own. AQI changes and individual health outcomes require separate evidence. [Environmental methodology](docs/ENVIRONMENTAL_METHODOLOGY.md)
- Suggestions provide general environmental guidance. Consult official local notices for school or travel rules. [AI grounding and provider settings](docs/AI_INTEGRATION.md)
- The demo script, description fields and LinkedIn draft are in the [submission package](docs/SUBMISSION.md).

# Grounded assistant

The assistant interprets an English or Hindi question, recent turns, the selected city, household preferences and the available air forecast. Generative inference selects and orders supported actions, connects them to applicable household constraints and writes a short coordination note. For a community, it also generates the seven-day schedule and assigns a responsible team to each activity. The interface identifies the provider used for each answer.

## Providers

| Server setting | Configuration |
|---|---|
| Gemini | Set `AEROVA_AI_PROVIDER=gemini` and `GEMINI_API_KEY`. The default model is `gemini-3.5-flash-lite`. Set `GEMINI_MODEL` to use a different enabled model that supports structured output. |
| Local OpenAI-compatible server | Run a schema-capable local model on `127.0.0.1:1234`, set `AEROVA_AI_PROVIDER=lmstudio` and set `LM_STUDIO_MODEL` to its loaded model identifier. The UI shows **Local model**. |
| Ollama | Run Ollama with a local structured-output-capable model on `127.0.0.1:11434`. Set `AEROVA_AI_PROVIDER=ollama` and `OLLAMA_MODEL` to the installed model tag. |
| Source-based guidance | Without a suitable configured provider, the same question uses a bilingual source-based response marked **Curated guidance**. The deterministic tools remain available. |

Gemini uses the fixed Google `v1beta/models/{model}:generateContent` endpoint with system instructions, a JSON MIME type and a per-request JSON Schema. The key travels in a server-side header. The local adapters use their fixed loopback endpoints and grammar-constrained responses. The local inference service must run in the same network namespace as the application server. A hosted deployment can use a server-side Gemini secret and any applicable provider quota. [Gemini model](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) · [Gemini API reference](https://aistudio.google.com/api-reference/generate-content/generate-content) · [LM Studio structured output](https://lmstudio.ai/docs/developer/openai-compat/structured-output) · [Ollama structured output](https://docs.ollama.com/capabilities/structured-outputs)

## Request and response

`POST /api/assistant` accepts JSON. An example using the reproducible demonstration snapshot follows.

```json
{
  "question": "How can we adapt the school run during smog?",
  "lang": "en",
  "mode": "demo",
  "location": {
    "name": "New Delhi", "region": "Delhi", "country": "India",
    "lat": 28.61, "lon": 77.21, "timezone": "Asia/Kolkata"
  },
  "profile": {"household": "children", "budget": "low", "transit": true},
  "history": []
}
```

The schema bounds questions to 2–1,000 characters, validates coordinates and IANA time zones, strips control characters, and accepts up to six history entries. Each history entry has a `role` of `user` or `assistant` and a `text` field. A coarse geolocation without country or region can use empty strings for those fields. The optional `focus` carries `kind` and a bounded `facts` object for planner, travel, impact or community requests. View callers use the reusable `AskAbout` component.

Each successful response includes `origin` and `answer`. The answer includes its summary, environmental context, constraints, actions with their evidence, health considerations, environmental impact, cost categories, alternatives, limitations, source links and data quality. Community requests also return a validated week of task and team IDs. Quality can be `modelled`, `sample`, `stale` or `unavailable`. The optional `reason` explains a fallback. HTTP errors use a bounded public `error` message. Input, size, content-type, cross-origin and rate failures use 400, 413, 415, 403 and 429 respectively.

## Evidence and calculation boundaries

1. The API checks the request body, rate and origin. A bilingual urgent-symptom check short-circuits before data or provider calls. The browser performs the same urgent check to show advice during an outage. Treatment questions go to a fixed healthcare referral.
2. The server obtains its own normalized environmental record. Air context uses the provider’s US AQI, model validity time and local timezone. A relative forecast hour requires at least two future, nonmissing estimates within the following 24 hours and a genuine difference. Older cached snapshots suppress the hour suggestion. Demo and missing data are labelled explicitly.
3. Lightweight retrieval matches topic and recent intent to a small source catalog. Budget, geography, household and page context refine the candidates. Each record in `src/knowledge/base.ts` contains a topic, organization, original source URL, available publication or revision date, geographic applicability, bilingual guidance and limitations. All entries share the recorded retrieval date. [AirNow](https://www.airnow.gov/aqi/aqi-basics/) · [NCDC India](https://ncdc.mohfw.gov.in/wp-content/uploads/2024/05/2-Public-Health-Advisory-on-Air-Pollution-and-Health-2021-Revised.pdf) · [WHO](https://www.who.int/europe/publications/i/item/WHO-EURO-2024-9115-48887-72806)
4. For travel, the server recomputes the operational difference using the same `compareTrips` function as the simulator and the supplied scenario inputs. For community pooling, it rounds up the number of pooled cars, subtracts those from participating solo motorists and multiplies by return journeys, commuting days and distance. Planner context accepts recognized activity and scheduling codes. The tracker supplies period and recorded action categories. Browser-supplied savings or AQI claims never become verified provider facts. [UK conversion factors](https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026)
5. The model receives a compact context and an enumerated set of evidence-backed actions. It selects valid action/source pairs and applicable adaptation IDs. A short generated planning sentence can assign coordination, timing or responsibilities within an English or Hindi planning vocabulary. Unsupported wording is discarded. The renderer supplies health guidance, measured units, estimates, evidence and external links from trusted application data.
6. Weekly generation requires seven unique tasks, beginning with a briefing and ending with review. The validated choices immediately update the visible checklist, responsibilities and download. Both languages support the interactive checklist, sharing and UTF-8 text export.

## Privacy, failures and verification

The provider payload contains the coarse city, country, broad preference categories and time-of-day buckets. It excludes exact coordinates, the user’s sensitivity flag, exact school and work times, and unrecognized profile or scenario values. Recent history is limited to four shorter entries. The redactor removes common contact details, coordinates and address patterns. Free text may still contain identifying information, so the interface explains what can be sent before submission. Chats stay in component memory and can be erased using **Clear chat**. The application does not write chat messages or provider output to server logs or browser storage.

The server checks JSON structure, source ownership, duplicate IDs, context constraints and complete weekly plans. Output validation can trigger one structured repair. Transport failures and provider quota errors go directly to source guidance. Responses are bounded in size, provider calls have deadlines, and complete validated answers are rendered as React text. Local source guidance can also be displayed if the browser cannot reach the endpoint. The request limiter is per server process or isolate. A public deployment can add a platform-wide quota.

`tests/assistant.test.ts` exercises the API, evidence validation, privacy, bilingual urgent routing, failed providers, fallback, forecast selection, independent travel and community calculations, seven-day generation and the provider wire formats. `tests/e2e/assistant.spec.ts` exercises the chat, urgent handling without sending symptom text and the exported community checklist. The Gemini and Ollama HTTP tests use controlled responses. A live model invocation requires an available service. The deployment evaluation identifies the runtime and verification actually completed.

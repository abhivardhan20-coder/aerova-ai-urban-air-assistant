# Grounded assistant

The assistant interprets an English or Hindi question, recent turns, the selected city, household preferences and the available air forecast. Gemini and Ollama accept a structured request for ranked actions, applicable constraints, short coordination notes and a seven-day schedule when requested. The CPU-friendly OpenAI-compatible adapter asks its model to prioritize a sourced action or assign the lead team for the selected community campaign. The server then completes the evidence-backed response and seven-day schedule. The interface identifies the provider used for each answer.

## Providers

| Server setting | Configuration |
|---|---|
| Gemini | Set `AEROVA_AI_PROVIDER=gemini` and `GEMINI_API_KEY`. The default model is `gemini-3.5-flash-lite`. Set `GEMINI_MODEL` to use a different enabled model that supports structured output. |
| Local OpenAI-compatible server | Run a schema-capable local model on `127.0.0.1:1234`, set `AEROVA_AI_PROVIDER=lmstudio` and set `LM_STUDIO_MODEL` to its loaded model identifier. The UI shows **Local model**. |
| Ollama | Run Ollama with a local structured-output-capable model on `127.0.0.1:11434`. Set `AEROVA_AI_PROVIDER=ollama` and `OLLAMA_MODEL` to the installed model tag. |
| Source-based guidance | Without a suitable configured provider, the same question uses a bilingual source-based response marked **Curated guidance**. The deterministic tools remain available. |

Gemini uses the fixed Google `v1beta/models/{model}:generateContent` endpoint with system instructions, a JSON MIME type and a per-request JSON Schema. The key travels in a server-side header. The local adapters use their fixed loopback endpoints and grammar-constrained responses. The local inference service must run in the same network namespace as the application server. A hosted deployment can use a server-side Gemini secret and any applicable provider quota. [Gemini model](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) · [Gemini API reference](https://aistudio.google.com/api-reference/generate-content/generate-content) · [LM Studio structured output](https://lmstudio.ai/docs/developer/openai-compat/structured-output) · [Ollama structured output](https://docs.ollama.com/capabilities/structured-outputs)

For the verified local configuration, serve SmolLM2-360M-Instruct Q4_K_M with llama.cpp using a loopback address. Supply the model's path in `-m` and use the same alias in `LM_STUDIO_MODEL`.

```sh
llama-server -m SmolLM2-360M-Instruct-Q4_K_M.gguf --host 127.0.0.1 --port 1234 --alias aerova-local --ctx-size 4096
```

Choose `AEROVA_AI_PROVIDER=lmstudio` and `LM_STUDIO_MODEL=aerova-local` in the environment template for Next.js or set both server variables before running the packaged Worker. The pinned Apache-2.0 weights are approximately 271 MB and live outside the Git source. [llama.cpp server](https://github.com/ggml-org/llama.cpp/tree/master/tools/server) · [Model and download](https://huggingface.co/bartowski/SmolLM2-360M-Instruct-GGUF)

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
5. The model receives context and an enumerated set of evidence-backed actions. With Gemini and Ollama, a short generated planning sentence can assign coordination, timing or responsibilities within an English or Hindi planning vocabulary. The loopback OpenAI-compatible model returns one bounded choice. The server supplies the matching source, trusted health information, estimates and links.
6. A seven-day plan requires unique tasks, a briefing first and a review last. The local adapter selects the lead for the chosen campaign and uses the verified task catalog for the schedule. Gemini and Ollama can select the full task order and team assignments. Validated choices update the visible responsibilities, checklist and UTF-8 download.

## Privacy, failures and verification

The provider payload contains the coarse city, country, broad preference categories and time-of-day buckets. It excludes exact coordinates, the user’s sensitivity flag, exact school and work times, and unrecognized profile or scenario values. Recent history is limited to four shorter entries. The redactor removes common contact details, coordinates and address patterns. Free text may still contain identifying information, so the interface explains what can be sent before submission. Chats stay in component memory and can be erased using **Clear chat**. The application does not write chat messages or provider output to server logs or browser storage.

The server checks JSON structure, source ownership, duplicate IDs, context constraints and complete weekly plans. Output validation can trigger one structured repair. Transport failures and provider quota errors go directly to source guidance. Responses are bounded in size, provider calls have deadlines, and complete validated answers are rendered as React text. Local source guidance can also be displayed if the browser cannot reach the endpoint. The request limiter is per server process or isolate. A public deployment can add a platform-wide quota.

`tests/assistant.test.ts` exercises the API, evidence validation, privacy, bilingual urgent routing, failed providers, fallback, forecast selection, independent travel and community calculations, seven-day generation and the provider wire formats. `tests/e2e/assistant.spec.ts` exercises the chat, local urgent routing and the exported community checklist. Gemini and Ollama HTTP tests use controlled responses. Set `AEROVA_TEST_URL` and `AEROVA_REQUIRE_AI=1` to verify real inference with `node scripts/smoke.mjs`. [Test results](TESTING.md)

# API reference

The dashboard requests these same-origin endpoints. They need no account. Responses use JSON and `Cache-Control: no-store`. The service also has bounded server-side data caches.

| Method and path | Inputs | Result |
| --- | --- | --- |
| `GET /api/air-quality` | `lat`, `lon`, optional `mode` (live or demo), `name` and IANA `timezone`. | Mode, stale flag, source, two UTC timestamps, timezone, US AQI, six nullable pollutant values in µg/m³, weather and hourly values. |
| `GET /api/geocode` | `q`, a city or locality from 2 to 80 characters. | `{ "locations": [...] }` with names, region, country, rounded coordinates and time zone. An empty array indicates no matches. |
| `POST /api/assistant` | JSON up to 16 KiB with `question`, `location`, optional `lang`, `mode`, `profile`, bounded `history` and `focus`. | `answer` with context, actions, costs, health considerations, limitations, sources and quality. `origin` identifies model, curated guidance or urgent guidance. |

```json
{
  "question": "How can we adapt the school commute?",
  "lang": "en",
  "mode": "demo",
  "location": {
    "name": "New Delhi",
    "region": "Delhi",
    "country": "India",
    "lat": 28.61,
    "lon": 77.21,
    "timezone": "Asia/Kolkata"
  },
  "profile": { "household": "multigenerational", "budget": "low" }
}
```

The request validator and response types live in `src/assistant/schema.ts`. Forecast times use UTC ISO 8601. Weather fields use °C, relative humidity percentage and km/h. `updatedAt` is the air model validity time. `fetchedAt` records retrieval time. AQI always uses the US standard.

Errors have the shape `{ "error": "…" }`. Expected statuses include `400` for invalid input, `403` for a disallowed browser origin, `413` for an oversized body, `415` for an unsupported request media type, `429` with `Retry-After` for rate limiting and `503` for unavailable upstream data with no usable cache. Unavailable inference returns usable guidance with an explicit origin and reason.

The Sites Worker supports `HEAD` for the two `GET` endpoints and returns the corresponding status and headers with an empty body. A disallowed method on a known API route returns `405` with an `Allow` header and `Cache-Control: no-store`.

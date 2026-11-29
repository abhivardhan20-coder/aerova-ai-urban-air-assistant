# Security and privacy

Report security issues through the repository’s private vulnerability reporting channel when enabled. Provide the affected route and version, observed behavior and a way to contact you. Use a private channel for sensitive details.

## Design

- API keys live in the server environment. Keep secrets out of source, deployment manifests, client variables, screenshots and demonstrations.
- Shared API handlers receive an allowlisted snapshot of deployment settings for each request. Upstream configuration is part of the forecast and city cache keys, which keeps results and in-flight requests isolated between configurations.
- Request schemas restrict coordinates, profile fields, array lengths, free text and numbers. JSON bodies have a streamed byte limit. Public errors contain authored messages. Adapters fix upstream hosts and local model ports, with deadlines and bounded responses.
- AI receives a bounded evidence catalog, broad profile settings and limited recent context. The server verifies generated content and owns citations, health messages and numerical results. Model responses have no access to tools or storage.
- Settings, plans and history use browser storage. Location selection supports manual entry and approximate browser geolocation with permission. A device response is applied only while its picker is open. Settings can erase saved data. Safety checks and redaction normalize Unicode. Prompt preparation removes whole links before replacing contacts, coordinates and addresses in supported formats. Free text sent to the model may still contain identifying details.
- The production build hashes framework inline scripts. Pages and APIs have CSP, frame protections, referrer restrictions, permissions policy and HSTS. Local development allows the inline scripts needed by Next's dev server.
- Rate limits are scoped to a server process or Worker isolate. Each route keeps up to 2,048 active client windows. When capacity is reached, additional clients use the route's shared quota while tracked windows run to expiry. Client keys use validated addresses from trusted hosting headers. A multi-instance or quota-sensitive deployment also needs provider quotas and a gateway policy. Inference uses a bounded retry. Local model execution is loopback-only. [Quota tests](tests/http.test.ts)

Run `npm audit`, `npm run audit:source`, `npm run coverage` and an HTTPS smoke test. The source audit checks tracked bytes and Git object storage, common secret patterns in indexed and historical blobs, and build and environment paths. The Worker tests exercise binding isolation, cache isolation, method handling and response headers. Privacy tests capture outbound requests to Gemini, Ollama and the local OpenAI-compatible model adapter. [Worker tests](tests/worker.test.ts) · [Outbound privacy tests](tests/assistant-privacy.test.ts)

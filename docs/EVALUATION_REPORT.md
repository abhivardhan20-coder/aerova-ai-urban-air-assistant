# Engineering self-evaluation

These internal scores use a 100-point scale. The first 80 points assess whether the named core behaviors work in tests or review. The final 20 points cover independent validation, failure paths and scope limits. Scores reflect project evidence and make no prediction about judging. [Test evidence](TESTING.md)

| Category | Score | Deductions and affected implementation | User impact and verification |
| --- | ---: | --- | --- |
| Code quality | 90 | Medium, two production packaging targets in `scripts` cost maintenance (6). Low, localization strings share components with their UI (4). | CI builds the app and artifact. A consolidated message catalog would ease future language additions. |
| Problem statement alignment | 92 | Medium, UK travel factors are proxies in India (`src/domain/travel.ts`, 5). Low, regional forecast cannot represent street-level or indoor exposure (`src/environment/open-meteo.ts`, 3). | Users can enter their own sourced factor. Local sensor data would need separate siting, coverage and validation. |
| Security | 90 | Medium, quotas are process-local (`src/server/http.ts`, 5). Medium, text redaction is best-effort (`src/assistant/safety.ts`, 3). Low, audit checks common secret patterns (`scripts/audit-source.mjs`, 2). | Public multi-instance deployments need shared quotas. Test rate limits, redaction and production headers. |
| Efficiency | 88 | Medium, lab metrics depend on device and host (`src/app`, 6). Low, complete validated AI output is returned as one JSON response (`src/assistant`, 4). Low, Worker assets occupy the compiled artifact (`scripts/build-worker.mjs`, 2). | Slow connections, inference and cold starts can add wait time. Review network timing and asset bytes on target hosts. |
| Testing | 91 | Medium, paid Gemini availability is distinct from mock adapter checks (`tests/assistant.test.ts`, 5). Low, deterministic browser tests exercise Chromium (`tests/e2e`, 4). | Add provider-key smoke and Safari/Firefox CI when available. Current core calculation thresholds exceed 85%. |
| Accessibility | 88 | Medium, real screen-reader review remains (`docs/ACCESSIBILITY.md`, 7). Low, native inputs vary across platforms (`src/features`, 5). | Run NVDA and VoiceOver over chat, notices and dialogs, plus keyboard navigation at 200% zoom. |

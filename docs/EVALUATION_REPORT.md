# Engineering self-evaluation

Each category has five internal checks. A verified check earns 20 points, a partial check earns 10, and a missing check earns zero. The competition issues its official scores separately. [Reproduction commands and observed results](TESTING.md)

| Criterion | Verified checks | Partial checks | Internal score |
| --- | --- | --- | ---: |
| Code quality | Strict TypeScript and warning-free lint. Request-scoped, typed provider boundaries. Independent forecast geometry and city comparison components share typed environmental data. Reproducible Next.js and Sites production builds. [Architecture](ARCHITECTURE.md) | Shared section labels are centralized. Some feature terminology still spans several files. | 90 |
| Security | Masked server credentials and clean source audit. Bounded requests, fixed provider destinations and request-scoped configuration. Validated model output and urgent-path bypass, with payload tests for link and history privacy. [Security design](../SECURITY.md) | Free-text privacy is pattern-based. Rate limits apply per server process or Worker isolate. | 80 |
| Efficiency | Forecast reuse across pages. Coalesced, bounded upstream calls. Minimized structured prompts. Prerendered routes, prioritized main image and bounded caches. [Browser performance and regression results](TESTING.md) | Mobile lab performance measured a median 93/100. Median Largest Contentful Paint of 2.59 seconds is above the 2.5-second target in the same test. Field performance remains unmeasured. | 90 |
| Testing | Domain, forecast and API regression tests. Provider failure, privacy and output validation. Essential Chromium journeys. The same journeys on Firefox and WebKit. Separate smoke tests for live environmental services and Gemini. [Test results](TESTING.md) |  | 100 |
| Accessibility | Automated scans of all nine pages. Keyboard access to the skip link, forecast, location dialog and chat, plus touch forecast selection. Responsive layouts and contrast in English and Hindi. Text equivalents and reduced-motion styles. [Accessibility](ACCESSIBILITY.md) | Manual NVDA and VoiceOver checks remain unmeasured. | 90 |
| Problem statement alignment | Severity-aware smog and live air data. Location and lifestyle personalization. Family and community workflows with indoor and household guidance. Validated Gemini answers with citations. [Traceability](REQUIREMENTS_TRACEABILITY.md) | Travel and routine estimates use editable reference factors. Local fleet calibration remains incomplete. | 90 |

## Remaining evidence and limits

| Area | Impact | Affected code | Improvement and verification |
| --- | --- | --- | --- |
| Local emissions calibration | Medium. The direction and size of a travel CO₂e comparison depend on its factor and occupancy assumptions. | [Trip factors](../src/domain/travel.ts) | Add locally applicable factors when their units, geography and vintage are verified. Test each per-vehicle and per-passenger calculation. [Methodology](ENVIRONMENTAL_METHODOLOGY.md) |
| Localization maintenance | Low. Feature-specific terminology can span both languages and multiple pages. | [Shared section labels](../src/ui/sections.ts), [feature copy](../src/features) | Verify both languages whenever terms used in several workflows change. |
| Free-text privacy | Medium. People can enter identifying details outside supported patterns. | [Redaction](../src/assistant/safety.ts) | Keep the visible sending notice and continually review synthetic fixtures across supported languages. The test covers Unicode digits, addresses, formatting and coordinate punctuation. |
| Deployment-wide quota | Medium. Additional isolates have independent in-memory limits. | [Request limits](../src/server/http.ts) | Verify an account or gateway quota across isolates before a large public launch. Existing limits protect each instance. |
| Mobile performance | Medium. Main-thread blocking can delay input on slower devices. Median Total Blocking Time decreased from 386 ms to 221 ms in the controlled comparison. | [Overview](../src/dashboard/Overview.tsx), [browser measurements](../scripts/browser-metrics.mjs) | Measure percentile performance on representative real devices and recheck rendering changes in the mobile lab profile. |
| Assistive technology | Medium. Automated checks cover a subset of accessibility needs. | [Modal](../src/ui/Modal.tsx), [forecast](../src/dashboard/Forecast.tsx), [assistant](../src/features/Assistant.tsx) | Verify focus, announcements, table navigation and zoom manually with NVDA and VoiceOver. |

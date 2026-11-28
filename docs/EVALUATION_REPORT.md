# Engineering self-evaluation

Each category below has five internal checks. A verified check earns 20 points, a partial check earns 10, and a missing check earns zero. These scores summarize project evidence. The competition determines its official results independently. [Reproduction commands and observed results](TESTING.md)

| Criterion | Verified checks | Partial checks | Internal score |
| --- | --- | --- | ---: |
| Problem statement alignment | Severity-aware smog and live air data. Location and lifestyle personalization. Family and community workflows. Validated Gemini guidance with citations. [Traceability](REQUIREMENTS_TRACEABILITY.md) | Travel and routine impact calculation works with editable reference factors. Local fleet calibration remains incomplete. | 90 |
| Code quality | Strict TypeScript and lint. Typed domain and provider boundaries. Shared freshness and smog advice. Reproducible Next.js and Sites production build. [Architecture](ARCHITECTURE.md) | Localization is organized alongside each feature. A cross-feature terminology change can touch several components. | 90 |
| Security | Masked server credentials and source audit. Bounded requests and fixed provider destinations. Validated model output and urgent-path bypass. [Security design](../SECURITY.md) | Free-text privacy is pattern-based. Rate limits are local to the server process or Worker isolate. | 80 |
| Efficiency | One forecast request across three live page visits. Coalesced, bounded upstream calls. Minimized structured prompts. Prerendered routes and bounded caches. [Browser performance and regression results](TESTING.md) | Initial-load performance has repeatable lab observations. Field device and network data remains unavailable. | 90 |
| Testing | Domain and API regression suite. Provider failure and output validation. Essential Chromium journeys. Live environment and Gemini smoke test. [Test results](TESTING.md) | Firefox and WebKit journeys remain unmeasured. | 90 |
| Accessibility | Automated scans of all nine pages. Keyboard use of the skip link, forecast and dialog. English and Hindi screen sizes and contrast. Text equivalents and reduced-motion styles. [Accessibility](ACCESSIBILITY.md) | Manual assistive-technology readings remain unmeasured. | 90 |

## Remaining evidence and limits

| Area | Impact | Affected code | Improvement and verification |
| --- | --- | --- | --- |
| Local emissions calibration | Medium. The direction and size of a travel CO₂e comparison depend on its factor and occupancy assumptions. | [Trip factors](../src/domain/travel.ts) | Add locally applicable factors when their units, geography and vintage are verified. Test each per-vehicle and per-passenger calculation. [Methodology](ENVIRONMENTAL_METHODOLOGY.md) |
| Localization maintenance | Low. A terminology change requires care in both languages across multiple pages. | [Navigation copy](../src/ui/Shell.tsx), [feature copy](../src/features) | Consolidate repeated messages where a shared term is used and verify their meaning in both languages. |
| Free-text privacy | Medium. People can enter identifying details outside supported patterns. | [Redaction](../src/assistant/safety.ts) | Keep the visible sending notice and continually review synthetic fixtures across supported languages. The test covers Unicode digits, addresses, formatting and coordinate punctuation. |
| Deployment-wide quota | Medium. Additional isolates have independent in-memory limits. | [Request limits](../src/server/http.ts) | Verify an account or gateway quota across isolates before a large public launch. Existing limits protect each instance. |
| Field performance | Medium. User-perceived performance varies by device, network and forecast backend cold starts. | [Browser measurements](../scripts/browser-metrics.mjs), [forecast backend](../src/environment/service.ts) | Measure percentile performance on representative real devices. Use the controlled low-bandwidth profile for repeatable comparisons. |
| Browser coverage | Low. Browser-native inputs and dialogs can behave differently across engines. | [Browser suite](../tests/e2e) | Run the keyboard, forecast, privacy and download journeys on Firefox and WebKit and record the engine versions. |
| Assistive technology | Medium. Automated checks cover a subset of accessibility needs. | [Modal](../src/ui/Modal.tsx), [forecast](../src/dashboard/Forecast.tsx), [assistant](../src/features/Assistant.tsx) | Verify focus, announcements, table navigation and zoom manually with NVDA and VoiceOver. |

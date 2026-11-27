# Architecture

| Boundary | Responsibility |
| --- | --- |
| `src/app` and `src/ui` | Prerendered page routes, layout, responsive navigation, forms and React rendering. |
| `src/app-state.tsx` and `src/preferences.ts` | Validated local profile, saved locations, mode, goals and action history. Live client reads can reuse a recent timestamped session-cache entry during a network failure. |
| `src/domain` | Pure scheduling, emission factors, scenario projections, particle CADR, household guidance, reminders and period totals. |
| `src/environment` | Weather, air and city adapters, UTC timestamps, sample data, normalization, bounded cache and freshness. |
| `src/assistant` and `src/knowledge` | Evidence retrieval, constrained model selection, localized answer composition and clinical boundaries. |
| `src/server/http.ts` | Bounded JSON, safe API errors and process-local request quotas. |

```mermaid
sequenceDiagram
  actor H as Household
  participant B as Browser
  participant A as Request handler
  participant E as Air adapter
  participant M as Model
  H->>B: Choose location and ask about a routine
  B->>A: Regional location, question and broad preferences
  A->>E: Load current model, forecast or explicit demo
  E-->>A: Validated values and freshness
  A->>A: Retrieve evidence, calculate scenario, minimize context
  A->>M: Structured prompt and allowed action and source choices
  M-->>A: Ranked choices and bounded planning notes
  A->>A: Validate choices and assemble facts and citations
  A-->>B: Grounded answer or clearly labelled guidance
  H->>B: Confirm action
  B->>B: Store the confirmation locally
```

The assistant independently retrieves air data and calculates supported scenarios. Demo calls use fixed data and an independent mode. Next.js is the local and standard hosting entry point. Sites packaging reuses prerendered HTML, browser bundles, security headers and the same request handlers in a Worker. The Render-compatible container uses the same Worker via a thin Node HTTP adapter and limits local inference to loopback.

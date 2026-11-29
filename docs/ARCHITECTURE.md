# Architecture

| Boundary | Responsibility |
| --- | --- |
| `src/app` and `src/ui` | Prerendered routes and responsive navigation share a typed bilingual page catalog. Individual routes load their own tool pages. |
| `src/app-state.tsx`, `src/browser/storage.ts` and `src/preferences.ts` | The provider assembles UI state from validated profile choices and local records. The storage module owns persistence, in-memory fallback and erasure. |
| `src/domain` | Pure scheduling, emission factors, scenario projections, particle CADR, household guidance, reminders and period totals. Travel computes the same comparison for the simulator and assistant. |
| `src/environment` | Weather, air and city adapters, UTC timestamps, sample data, normalization, bounded caches and the client forecast refresh hook. |
| `src/dashboard` | Overview, city comparison and the forecast. The forecast model maps UTC samples to chart positions and labels. The chart and data table use that same series. |
| `src/features/impact` | One report model supplies the selected period, weekly goal count and CSV export. The activity list and action forms own their rendering and input state. |
| `src/features/planner` | The planner shares commute defaults and separates draft inputs from the applied schedule. One completion tracker serves all activity rows. |
| `src/assistant` and `src/knowledge` | Evidence retrieval, constrained model selection, localized answer composition and clinical boundaries. |
| `src/server` | Shared API handlers, request-scoped deployment settings, bounded JSON, safe API errors and process-local request quotas. |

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

The assistant independently retrieves air data and calculates supported scenarios. Demo calls use fixed data and an independent mode. Next.js route wrappers read Node's environment. The Sites Worker passes its request bindings to the same handlers. The Render-compatible container uses the packaged Worker through a thin Node HTTP adapter and limits local inference to loopback.

The browser and server share the 15-minute refresh interval and the two-hour model age threshold. A new page reuses the tab's matching live estimate until either threshold expires. The **Refresh** control requests an update immediately. Browser requests have a 15-second deadline, and refreshes run in sequence. The optional forecast backend has a seven-second budget to leave room for bounded direct Open-Meteo recovery. When both paths fail, the tab retains the snapshot's original timestamps and marks it stale across pages.

City comparison keeps the dialog open when the data mode changes and reloads its readings for the selected mode. Changing the displayed forecast hour updates the selected marker and its accessible label. The series reuses its geometry and tick labels between selections. The full table formats its timestamps when opened.

City search associates each result with its query and cancels the previous request as the query changes. A timed-out search leaves matching preset cities available. Settings applies unsaved changes to the profile snapshot they started from and drops those changes when the saved profile changes.

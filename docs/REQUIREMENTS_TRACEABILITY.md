# Challenge 6 traceability

| Requirement | Feature and source | Named test or demonstration |
| --- | --- | --- |
| GenAI-powered assistant | `src/assistant/engine.ts` and `src/assistant/providers.ts` | “accepts model-personalized ordering and vetted logistics from the retrieved evidence” and “asks a contextual question, reads sources, and clears private chat history”. |
| Winter smog | `src/dashboard/Overview.tsx` and `src/features/Family.tsx` | “Delhi demonstration labels its data, displays six pollutants and switches forecast views”. Demo US AQI 168 raises the smog briefing. |
| Urban air pollution | `src/environment/open-meteo.ts` | “returns an unwrapped sample and gives 503 instead of inventing an uncached live reading”. Inspect six pollutant tiles and units. |
| Families | `src/features/Settings.tsx` and `src/domain/family.ts` | “family plan downloads in Hindi and calendar reminder contains an actual alarm”. |
| Communities | `src/features/Community.tsx` | “uses a model-generated complete week and rejects a duplicated day” and “updates a community carpool projection and exports checked actions”. |
| Low-emission routines | `src/domain/planner.ts` and `src/features/Planner.tsx` | “planner edits, regenerates and restores a saved routine”. Open the linked travel comparison for commute changes. |
| Indoor air improvement | `src/domain/indoor.ts` and `src/features/Indoor.tsx` | “indoor source priorities, CADR and a user-confirmed action persist”. |
| Sustainable alternatives | `src/domain/travel.ts` and `src/features/Travel.tsx` | “uses vehicle-km for cars and shared cars, passenger-km for bus and rail”. |
| Location personalization | `src/ui/LocationPicker.tsx` and `src/app/api/geocode/route.ts` | “location selection, live failure and manual demo recovery” and “returns valid geocoded cities with rounded coordinates and a validated timezone”. |
| Lifestyle personalization | `src/preferences.ts` and `src/assistant/context.ts` | “personalization persists, language and theme switch, and reset clears local data” and “chooses a true budget constraint and accepts a newly composed logistics note”. |
| Direct impact explanation | `src/domain/travel.ts`, `src/domain/impact.ts` and `src/assistant/scenarios.ts` | “calculates travel impact from validated inputs and ignores a fake browser total”. Confirm a carpool journey and export the weekly report. |
| Graceful failure | `src/environment/service.ts` and `src/assistant/client.ts` | “missing live forecast produces general rather than numerical planning advice”. |

The [demo script](SUBMISSION.md) joins these workflows in a single walkthrough.

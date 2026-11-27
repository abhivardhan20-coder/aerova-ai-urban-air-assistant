# Environmental methodology

## Interpreting a household's air forecast

The dashboard, planner and family briefing use the provider's **US Air Quality Index**. The app consumes the supplied index and does not reconstruct one from instantaneous pollutant concentrations. The live adapter combines modeled outdoor air and weather fields. A location's actual street, school, vehicle cabin or home can have different conditions. The fixed demonstration scenario has its own clearly labelled clock and never substitutes for live forecasts. Missing values remain unavailable. [Open-Meteo air quality API](https://open-meteo.com/en/docs/air-quality-api) · [US EPA AirNow AQI categories](https://www.airnow.gov/aqi/aqi-basics/)

| Rounded US AQI | Household guidance used for planning |
| --- | --- |
| 0–50 | Keep feasible plans and recheck before departure. |
| 51–100 | Unusually sensitive people can adapt exertion if affected. |
| 101–150 | Sensitive groups can reduce intensity or duration and take breaks. |
| 151–200 | Everyone can reduce long or strenuous activity. Suggest indoor exercise or play where practical. |
| 201–300 | Avoid prolonged outdoor exertion. Move sensitive people's physical activities indoors. |
| 301 and above | Avoid outdoor physical activity and follow official local guidance. |

AEROVA uses conservative substitutions and user-selected household preferences. A model forecast cannot certify an outdoor time as safe. General Indian guidance on smoke avoidance and school planning complements the US scale. Indian AQI thresholds and government orders are not inferred from model values. [AirNow particle activity guidance](https://document.airnow.gov/air-quality-guide-for-particle-pollution.pdf) · [AirNow schools guidance](https://www.airnow.gov/publications/air-quality-flag-program-getting-started/air-quality-and-outdoor-activity-guidance-for-schools-flag-program/) · [India NCDC public-health advisory, 2025](https://ncdc.mohfw.gov.in/uploads/pdf/Enclosure%201.%20DO%20letter%20from%20Secretary%2C%20DoHFW%20to%20CS_AP%20Advisory_2025.pdf)

Winter temperature inversions, shallow mixing layers and light winds can retain near-surface pollution from transport, industry and combustion. These mechanisms alone cannot identify the source of an individual episode. School and travel decisions should use actual local announcements. [Government of India account of Delhi-NCR winter conditions](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2114403)

## Daily routine selection

`src/domain/planner.ts` converts each UTC hourly interval into the location's IANA time zone. It clips intervals at the planning date's boundaries and handles half-hour offsets. Clock-change intervals are treated conservatively. The app sets aside stale forecasts for scheduling. It presents general guidance when fresh hourly coverage is absent.

For each activity the planner reserves fixed commitments first, then processes activities in increasing order of flexibility. It considers the requested start, the flexibility window's edges and quarter-hour starts within the window. It rules out elapsed times, overlaps, starts outside the day, missed school or office arrivals, and personal outings during applicable work hours. It chooses the feasible window with the lowest **peak US AQI** across the whole duration. A tie goes to the start closest to the user's usual time and then the earlier start. Missing AQI cannot outrank a fully covered window. An impossible slot is flagged for editing. This greedy ordering keeps commitments stable and can miss a globally optimal schedule for a crowded day.

Exercise and play can move indoors on elevated days. Fixed school commutes and essential outdoor work receive practical precautions. Cooking and cleaning use indoor source-control guidance. A saved routine stores activity requirements locally. Opening or generating a plan creates no completed actions. Confirming an elapsed activity is a separate control.

### Outdoor concentration–time comparison

For an outdoor interval, the PM2.5 proxy is the sum of **hourly concentration × hours overlapping that interval**. Units are µg·h/m³. For example, 30 minutes at 20 µg/m³ plus 30 minutes at 40 µg/m³ gives 30 µg·h/m³. Each provider hour is treated as a constant concentration. Missing or duplicated coverage suppresses the affected estimate. A valid measured numerical zero remains zero. AQI and PM2.5 coverage are tested independently.

This proxy describes a modeled ambient concentration-time product. Actual inhaled dose depends on breathing rate, personal activity, infiltration, filtration and microenvironment. Indoor substitutions therefore have no numerical indoor proxy. The app does not convert a timing change into a carbon saving.

## Travel comparisons

`src/domain/travel.ts` uses the revised July 2026 UK Department for Energy Security and Net Zero flat file. Values come from **Business travel–land**, total kg CO₂e, in the stated units. The UK fleet, electricity mix and observed passenger loadings are reference scenarios. Applying them in Delhi or another non-UK location can materially change the real result, especially for electric transport. Both scenario legs accept a user-supplied local operational factor in the same units. The app cannot validate its provenance. [2026 DESNZ factors and methodology](https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026)

| Mode | kg CO₂e | Distance basis | Flat-file row |
| --- | ---: | --- | --- |
| Average petrol car, including petrol carpool | 0.16152 | vehicle-km | `25_301_3070_4_1` |
| Average diesel car | 0.17265 | vehicle-km | `25_301_3069_4_1` |
| Average motorcycle | 0.11367 | vehicle-km | `25_302_3080_4_1` |
| Battery-electric car, operating electricity included | 0.02951 | vehicle-km | `25_301_3076_4_1` |
| Average local bus | 0.10151 | passenger-km | `25_314_3145_11_1` |
| Metro / light rail, represented by UK light rail and tram | 0.02121 | passenger-km | `25_315_3149_11_1` |
| Passenger train, represented by UK National Rail | 0.03092 | passenger-km | `25_315_3147_11_1` |
| Walking, conventional bicycle, avoided commute | 0 | operational journey energy within this boundary | defined scenario boundary |

Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Manufacturing, infrastructure, upstream fuel supply, food production, extra energy used at home and access trips are outside the scenario. The per-person estimate allocates operating emissions. Network-wide savings depend on which vehicle journeys were actually displaced.

For a private vehicle, per-person return emissions equal **2 × one-way distance × factor ÷ occupants**, including the driver. Motorcycle occupancy is limited to two and carpool requires at least two. Transit already uses a per-passenger factor. Occupancy is never applied again to bus or rail. Remote work removes the modeled commute. Trip distances are entered by the user and both alternatives share that distance. No inferred local fares, timetables or routes enter the estimate.

The per-switched-day difference is the usual return trip minus the alternative. A positive value is an estimated decrease, a negative value an increase. Proposed weekly emissions include the usual mode on days the user leaves unchanged. Weekly difference equals per-day difference multiplied by switched days. Annual difference uses the user's commuting weeks. An average month is one twelfth of the annual difference. Monetary comparisons use optional user-entered return costs, travel budgets and expected durations. CO₂e is a greenhouse-gas measure. AQI, local pollutant reduction and health effects cannot be inferred from it.

Example: replacing three of five weekly 10 km one-way solo petrol commutes with two-person petrol carpooling yields **3.2304 kg** per usual return, **1.6152 kg** per shared return, **4.8456 kg** weekly difference, **232.5888 kg** per 48-week year and **19.3824 kg** per average month. Confirming one actual return journey records **1.6152 kg**, irrespective of the projected frequency. Private vehicle distance is recorded separately only when the user confirms the original vehicle stayed parked for the whole trip and no extra sharing detour was needed.

## Indoor priorities and filter sizing

`src/domain/indoor.ts` uses reported smoke, cooking, damp, dust, traffic and product sources, household equipment and the spending ceiling. Source removal and necessary ventilation come first, followed by equipment upkeep and optional purchases within budget. The result is a qualitative action list. An indoor concentration or indoor AQI requires appropriate measurement. Outdoor smog guidance preserves required combustion ventilation and addresses excess heat and humidity. The app never advises blocking safety vents, altering combustion appliances or using ozone-generating air cleaners. [US EPA indoor particulate sources](https://www.epa.gov/indoor-air-quality-iaq/sources-indoor-particulate-matter-pm) · [US EPA kitchen guidance](https://www.epa.gov/indoor-air-quality-iaq/strategies-improving-indoor-air-quality-while-cooking-infographic) · [US EPA moisture guidance](https://www.epa.gov/mold/brief-guide-mold-moisture-and-your-home) · [US EPA product emissions](https://www.epa.gov/indoor-air-quality-iaq/volatile-organic-compounds-impact-indoor-air-quality)

For a rectangular room, **volume (m³) = length × width × height (m)**. **Target particle CADR (m³/hour) = volume × selected equivalent clean-air changes/hour**. A 4 × 3 × 2.5 m room with a chosen five air changes per hour gives 30 m³ and 150 m³/hour. Five is an editable example. Compare a tested smoke CADR at a fan setting the household can use. The calculation assumes a single well-mixed room, and actual performance depends on filter condition, leakage, doors, placement, fan speed and air exchange. Particle filtration alone has limited effect on gases and cannot replace necessary ventilation. [US EPA air cleaners guide](https://www.epa.gov/indoor-air-quality-iaq/guide-air-cleaners-home) · [California Air Resources Board room airflow example](https://ww2.arb.ca.gov/resources/fact-sheets/air-cleaning-devices-home/printable/print)

## Family plans and confirmed actions

`src/domain/family.ts` selects general activity guidance by household audience and the displayed US AQI. A family can select several audiences, confirm individual steps and download the plan locally. Calendar reminders are optional one-off iCalendar files with explicit UTC event times and a ten-minute display alarm. Import and alert delivery depend on the user's calendar. Ambiguous or nonexistent local times are rejected. Severe breathing difficulty or chest pain prompts immediate emergency care. [NHS breathing difficulty guidance](https://www.nhs.uk/symptoms/shortness-of-breath/)

`src/domain/impact.ts` groups explicitly confirmed entries by their actual recorded timestamps across the latest **7 or 30 local calendar dates**, including today. Future records are excluded. Household steps contribute to reported counts, and receive no numerical CO₂e or vehicle-km credit. A weekly goal counts confirmed actions. Travel estimates can be positive or negative. Stored history contains reported choices and computed travel outcomes. It contains no direct environmental observations. CSV exports label the period, time zone, estimates, sources and action records and escape spreadsheet-formula text.

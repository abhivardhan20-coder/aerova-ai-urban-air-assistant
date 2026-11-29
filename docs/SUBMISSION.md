# Challenge 6 submission materials

## Project links

- [Live application on ChatGPT Sites](https://aerova-air-companion.restedmoth2.chatgpt.site/)
- [Public source repository](https://github.com/abhivardhan20-coder/aerova-ai-urban-air-assistant)
- [Deployment and verification results](DEPLOYMENT.md)

## Demo narration · approximately 2 minutes 45 seconds

### Inspect Delhi air

**0:00–0:20 · Open Overview.** “A Delhi family is trying to decide how to get to school, exercise and cook on a winter smog day. Aerova translates the regional outdoor forecast into choices the family can act on. Here’s the labelled Delhi sample. The 168 uses the US AQI scale. The chart lets me see how the modeled outlook changes hour by hour.”

Check the six pollutant tiles and open the forecast data table for hourly AQI and PM2.5. Compare the live forecast's validity time before returning to the repeatable demo.

### Set up the household

**0:20–0:45 · Set up the household.** “I’ll choose New Delhi, save a multigenerational household and a low budget, and enter the school time. In AI Assistant, I can ask how to adapt the school run. Aerova sends the configured model a bounded set of relevant evidence. The answer shows sources, context and practical actions.” Pause on the origin label. If sourced guidance appears, say which service is unavailable.

For the Family Care walkthrough, open the briefing for the saved household and download the checklist. The Hindi version contains the same precautions and tasks.

### Generate a routine

**0:45–1:15 · Generate a routine.** “The Daily Planner keeps our fixed school trip and looks for a relatively lower forecast window for tasks that can move. For vigorous exercise on this sample day, it can suggest an indoor option. Any modeled PM2.5 comparison uses concentration multiplied by time. Save the plan to reuse the routine.”

### Improve the air indoors

**1:15–1:40 · Improve the air indoors.** “We cook with gas and want to spend less. Indoor Air starts with sources we can control, such as smoke and how we use kitchen exhaust. If we decide to buy a particle air cleaner, the sizing tool estimates the clean airflow needed for our room.” Enter 4 × 3 × 2.7 metres and 5 clean-air changes. Show 162 m³/h.

### Compare and record travel

**1:40–2:10 · Compare and record travel.** “What if we share our usual trip? The simulator allocates a shared vehicle's operating emissions per occupant. Distance, occupancy, frequency and the published factor are visible. These UK reference factors are approximate in Delhi. I’ll confirm one completed return journey. The tracker shows our recorded action and the estimated change.” Open the AI explanation and show its source and assumptions.

### Plan together

**2:10–2:45 · Plan together.** “An apartment society can use the same information to prepare a week of practical actions. I’ll enter the number of households and choose anti-idling or carpooling. Aerova assigns tasks, shows a projection based on the participation we entered and exports a checklist in English or Hindi. One household can adjust a day. A community can coordinate the same decisions together.”

### Recording checklist

- Start with a clean browser profile, select Delhi, and confirm the demonstration label.
- Verify that the configured AI model can answer before recording. Keep its origin and sources visible.
- Rehearse the fixed school commitment, indoor sizing, confirmed journey, impact explanation and community download.
- Enable captions, use readable zoom and hide any local account tabs, profile identifiers or credentials.
- Check the public URL in a logged-out session and add the final video link after recording and upload.

## Description of changes and updates

AEROVA AI helps Indian households and communities respond to winter smog. The bilingual app combines live Open-Meteo forecasts with household preferences and sourced Gemini guidance. Families can plan trips, prioritize indoor air improvements and compare travel costs and operating emissions. Communities can generate a seven-day checklist and estimate carpool participation. This release separates forecast, preferences and API configuration, and uses the same calculations in monthly and yearly travel comparisons. Browser preference changes survive a storage quota error. The forecast supports touch and keyboard selection, and the assistant preserves keyboard focus. Verified with 121 unit and integration tests and 87 browser checks across Chromium, Firefox and WebKit.

## Generative AI services utilized

AEROVA AI uses Gemini 3.5 Flash-Lite on ChatGPT Sites. The assistant ranks sourced actions for English and Hindi questions and assigns teams and tasks for seven-day community plans. The Render release uses SmolLM2-360M-Instruct through llama.cpp to select a priority action or lead team. The server validates model choices against the evidence and task catalogs. The planner and simulator independently calculate time windows, exposure proxies and operational CO₂e. An unavailable provider returns labelled cited guidance. Test evidence lists the configurations exercised.

## LinkedIn draft

Winter smog turns a school run, a morning walk or a window-opening decision into a planning problem. I built **AEROVA AI** for Challenge 6 to make those decisions easier for families and communities.

Aerova combines regional outdoor air estimates with optional household preferences and a source-grounded assistant in English and Hindi. It helps a household adapt a routine, find affordable indoor changes, compare commute options and follow through on actions. A school or apartment society can also create a seven-day checklist and export it for volunteers.

Under the hood, Next.js and TypeScript separate the planner and environmental calculations from the model. The assistant uses verified inputs and sources, and the app labels forecast uncertainty, sample data and emissions assumptions. I tested the calculation and provider boundaries and built browser journeys around the household workflow.

My goal is to help households make better-informed choices with the time, budget and transport options they already have.

[Try AEROVA AI](https://aerova-air-companion.restedmoth2.chatgpt.site/) · [Explore the source](https://github.com/abhivardhan20-coder/aerova-ai-urban-air-assistant)

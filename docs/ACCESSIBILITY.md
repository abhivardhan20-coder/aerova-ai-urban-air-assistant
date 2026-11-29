# Accessibility

The target is WCAG 2.2 AA. The interface has a skip link, a main landmark, semantic headings, visible focus and named control labels. Desktop navigation identifies the current page. Mobile navigation and location selection use native dialogs with Escape dismissal. The document language follows the EN/HI switch. Colour is paired with text for pollution severity and forecast states.

The forecast accepts arrow keys, Home and End, as well as touch taps. It announces the selected hour and has a localized AQI range description and an expandable data table. Submitting a question keeps focus in the assistant composer while guidance loads. The impact report exposes the underlying reporting period and action history. Loading, form feedback and errors use status or alert regions. Reduced-motion preferences suppress short UI animations.

Playwright checks the skip link, forecast arrow keys, focus inside the location dialog and focus restoration after Escape. Axe reports zero violations in the tested WCAG rules across all nine pages in light English and dark Hindi. The overview fits five screen sizes, and the five household tools also fit a 320 px Hindi dark-mode viewport. Against the background sampled by the baseline axe scan (`#233630`), the dark-mode erase button's text contrast increased from 2.20:1 to 6.53:1. Lighthouse scored automated accessibility at 100/100 on the public Overview. [Observed results](TESTING.md) · [Browser checks](../tests/e2e/accessibility.spec.ts)

Automated checks cover a subset of accessibility requirements. Full assistive-technology testing requires manual runs with readers such as NVDA and VoiceOver. Native form date and time presentation is supplied by the browser and operating system.

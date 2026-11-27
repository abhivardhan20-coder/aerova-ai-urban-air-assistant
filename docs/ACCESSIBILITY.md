# Accessibility

The target is WCAG 2.2 AA. The interface has a skip link, a main landmark, semantic headings, visible focus and named control labels. Desktop navigation identifies the current page. Mobile navigation and location selection use native dialogs with Escape dismissal. The document language follows the EN/HI switch. Colour is paired with text for pollution severity and forecast states.

The forecast has keyboard navigation, a spoken value for the focused hour, a chart description and an expandable per-hour table. The impact report exposes the underlying reporting period and action history. Urgent guidance appears as a prominent message. Loading, form feedback and errors use status or alert regions. Reduced-motion preferences suppress short UI animations.

Playwright covers keyboard selection, language switching, responsive navigation and width. The accessibility suite uses axe on the overview in light English and dark Hindi, with WCAG 2 A and AA rules through 2.2 where available. [Observed results](TESTING.md)

Automated checks cover a subset of accessibility requirements. Full assistive-technology testing requires manual runs with readers such as NVDA and VoiceOver. Native form date and time presentation is supplied by the browser and operating system.

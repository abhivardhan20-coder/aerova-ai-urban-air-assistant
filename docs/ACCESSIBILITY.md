# Accessibility

The target is WCAG 2.2 AA. The interface has a skip link, a main landmark, semantic headings, visible focus and named control labels. Desktop navigation identifies the current page. Mobile navigation and location selection use native dialogs with Escape dismissal. The document language follows the EN/HI switch. Colour is paired with text for pollution severity and forecast states.

The forecast has keyboard navigation, a spoken value for the focused hour, a chart description and an expandable per-hour table. The impact report exposes the underlying reporting period and action history. Urgent guidance appears as a prominent message. Loading, form feedback and errors use status or alert regions. Reduced-motion preferences suppress short UI animations.

Playwright covers keyboard selection, language switching and responsive navigation. The final automated overview scan found zero WCAG-tagged axe violations in light English and dark Hindi. The five household tool pages also passed the 320 px Hindi dark-mode overflow checks. [Observed results](TESTING.md)

Automated checks cover a subset of accessibility requirements. Full assistive-technology testing requires manual runs with readers such as NVDA and VoiceOver. Native form date and time presentation is supplied by the browser and operating system.

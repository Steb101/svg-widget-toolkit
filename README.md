# SVG Widget Toolkit

A UI widget toolkit built from scratch on SVG: buttons, checkboxes, radio groups, scrollbar, progress bar and toggle, with state machines and dark mode.

**Write-up and live demo:** https://steb.inc/projects/svg-widget-toolkit

## About

Every widget here is drawn with raw SVG shapes and driven by its own state machine (idle, hover, pressed and so on), the way a real UI toolkit works underneath. Widgets share a common base class for layout, events and styling.

The demo page shows each widget wired to live event handlers, plus a dark-mode theme. Try it below.

## Highlights

- Button, check box, radio group, scrollbar, progress bar, toggle switch and heading widgets
- State-machine behavior (idle, hover, pressed) built on the toolkit state classes
- Event callbacks for state changes (checked, selected, scrolled, incremented)
- Light and dark themes

## Tech

TypeScript · SVG.js · Webpack

## Run it

```bash
npm install
npm run build      # or: npx webpack
open dist/index.html
```

## Credits

Author: Youssef Dessouky.

Provided by the course as starter code: `src/core/ui.ts`.

---

Built at UC Irvine (2026).

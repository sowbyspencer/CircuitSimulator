# Sprint 3 Backlog

## Sprint Goal

Display live build metadata (`UX-04`) and an interactive offline version history modal (`UX-05`) so users can verify the active release and track simulator updates.

## Selected Product Backlog Items

- **UX-04** — App Version & Last Updated Timestamp
- **UX-05** — Interactive Version History Modal

## Delivery Plan

| Task      | PBI   | Description                                                                                                                                   | Status |
| --------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| **T-3.1** | UX-04 | Inject `__APP_VERSION__` and `__BUILD_TIMESTAMP__` at build time in `package.json`, add `src/buildInfo.js` + tests, and render top-bar badge. | `DONE` |
| **T-3.2** | UX-05 | Create bundled release changelog data (`src/releases.json`) and version history modal triggered from the version badge.                       | `DONE` |

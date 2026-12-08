# Definition of Done

A Product Backlog Item is **Done** and eligible for inclusion in the Increment only when all of the following criteria are satisfied:

- **Acceptance Criteria Met:** All functional and edge-case acceptance criteria defined in `docs/product-backlog.md` are satisfied.
- **TDD & Automated Tests:** Unit tests (`src/engine/*.test.js` and `src/*.test.js`) and integration tests covering the behavior are written using the **Setup, Execute, Assert, Teardown** structure (with single-behavior test isolation and direct inline fixtures) and passing via `npm test`.
- **No Regressions:** Existing circuit physics, thermal burnout, and MNA solver tests continue to pass with zero known regressions.
- **Clean Build & CI Deployment:** `npm run build` compiles cleanly without errors, and `.github/workflows/deploy.yml` passes `npm test` and `npm run build` before deploying to GitHub Pages.
- **Manual Verification:** User-facing UI interactions, node cards, and wire flow animations are manually verified in the browser (`npm run dev`).
- **Documentation Updated:** `README.md`, `docs/product-backlog.md`, and `docs/sprint-backlog.md` reflect the current system behavior.
- **Versioning (`Major.Sprint.Story`):** Bump `"version"` in `package.json` when completing each Product Backlog Item (`0.<Sprint>.<Story>`, e.g., `0.3.1` for Sprint 3 Story 1) and log the release in the changelog (`UX-05`).
- **Integrated into `main`:** All code, tests, and documentation are committed and pushed to `main`.
- **Usable Increment:** The deployed/built application remains self-contained, serverless, and immediately usable end-to-end.

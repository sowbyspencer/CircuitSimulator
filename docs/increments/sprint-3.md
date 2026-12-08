# Sprint 3 Increment

## Sprint Goal

Display live build metadata (`UX-04`), an interactive offline version history modal (`UX-05`), and an in-app feedback link (`UX-06`) so users can verify the active release, track simulator updates, and report issues or requests.

## Sprint Goal Result

**ACHIEVED**

## Completed Product Backlog Items

- **UX-04** — App Version & Last Updated Timestamp (`v0.3.1`)
- **UX-05** — Interactive Version History Modal (`v0.3.2`)
- **UX-06** — In-App Feedback & Bug Reporting (`v0.3.3`)

## Increment Summary

The integrated product (`main`) now supports:

- Build-time version (`__APP_VERSION__`) and ISO build timestamp (`__BUILD_TIMESTAMP__`) injection via `esbuild` in `package.json`, formatted cleanly by `src/buildInfo.js`.
- Standardized 3-part `Major.Sprint.Story` (`0.<Sprint>.<Story>`) release versioning documented in `README.md` and `docs/definition-of-done.md`.
- Interactive top-bar version pill badge (`v0.3.3 - Updated ...`) that opens an offline **Release History** modal (`src/components/VersionHistoryModal.jsx`) backed by `src/releases.json` and `src/versionHistory.js`.
- Chronological release entries (newest first) with categorized highlights (`Added`, `Improved`, `Fixed`), a **`Current`** badge on the active release, and accessible dismissal (`×` button, backdrop click, or `Escape` key) without affecting unsaved canvas state.
- Subtle top-bar **Feedback** button (`src/feedback.js`) opening a lightweight external Google Form in a new tab for feedback, feature requests, and screenshot or circuit file uploads, backed by a structured Google Sheet for maintainer triage.
- Automated GitHub Actions CI/CD workflow (`.github/workflows/deploy.yml`) running `npm test` and `npm run build` on every push to `main` and deploying to GitHub Pages only when all tests pass.

### Feedback & Triage Resources (`UX-06`)

- **Public Submission Form:** [Circuit Simulator: Feedback, Bug Report, & Feature Request](https://docs.google.com/forms/d/e/1FAIpQLScJfFEd7wUYYt3rLPrP0hNsfANkWrWu-rFkbtWvliyA_hBnNA/viewform) _(Public)_
- **Responses Spreadsheet:** [Feedback Responses Sheet](https://docs.google.com/spreadsheets/d/13joEoFH8V5ZNl5yvCOCEjExBiz2dGL3c6PM6u-5Hol8/edit?usp=sharing) _(Anyone with the link: Viewer)_
- **Uploaded Screenshots Folder:** [Google Drive — Screenshots](https://drive.google.com/drive/folders/1paemPuweM-tk-10DOCk9_ljz0wD1jogpAYdejTJLlGAnlc8RNHWQHXfMwirMwgiQ-sSUcNpq?usp=sharing) _(Restricted to maintainer)_
- **Uploaded Circuit Files Folder:** [Google Drive — Circuit Files](https://drive.google.com/drive/folders/1g_wXeDq7NOLMZ2yIkWcUZeo0HceqhLQ6_Qb-HNZNCauA9_tQJlW1pjZF8hsoV_DZlMAf5Bdl?usp=sharing) _(Restricted to maintainer)_

## Definition of Done Verification

- **Automated Tests:** `npm test` (`node --test`) passes across all 87 unit and integration tests (`buildInfo.test.js`, `versionHistory.test.js`, `feedback.test.js`, `load.test.js`, `circuit.test.js`, `appActions.test.js`, `loadThermal.test.js`, and `wireActions.test.js`), structured using the **Setup, Execute, Assert, Teardown** pattern.
- **Build & CI Verification:** `npm run build` bundles cleanly into `public/bundle.js` with zero warnings, and `.github/workflows/deploy.yml` gates GitHub Pages deployment on passing tests and build.
- **Manual Verification:** Verified the top-bar version badge, modal opening/closing (`×`, outside click, `Escape`), release formatting, Feedback button external link, and preserved canvas state in the local browser (`npm run dev`) and live GitHub Pages deployment.
- **Documentation & Integration:** `README.md`, `docs/definition-of-done.md`, `docs/product-backlog.md`, and `docs/sprint-backlog.md` updated and changes integrated into `main`.

## Sprint Review Notes

- **Findings:** Automating build-timestamp injection and gating GitHub Pages deployment behind `npm test` eliminated manual bundle commits and immediately caught a test-environment version fallback mismatch before deployment.
- **Retrospective & Backlog Adjustments:** Standardized the **Definition of Done** (`docs/definition-of-done.md`) to require single-behavior unit tests structured with **Setup, Execute, Assert, Teardown**, refactored all test suites accordingly, and added **UX-06** (In-App Feedback & Bug Reporting) into Sprint 3 so users can share feedback, screenshots, and circuit files immediately.
- **Next Priorities:** `UX-01` (Collapsible Components Panel), `UX-02` (Improved Wire Endpoint Reconnection UX), `UX-03` (Mobile & Touch Viewport Responsiveness), and `Story 3.1` (Under-Voltage Dropout & Compliance Clamping) are prioritized at the top of `docs/product-backlog.md` for Sprint 4 Planning.

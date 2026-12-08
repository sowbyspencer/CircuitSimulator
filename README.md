# Circuit Simulator

A serverless, browser-based solar and electrical diagram simulator with local JSON file persistence (draw.io-style) and real-time circuit physics—including wire gauge ampacity limits, load/wire burnout, breaker trips, and DC-to-AC inverter conversion.

Test it here [https://sowbyspencer.github.io/CircuitSimulator/public/](https://sowbyspencer.github.io/CircuitSimulator/public/)

- **Submit Feedback or Bug Reports:** [Circuit Simulator Feedback Form](https://docs.google.com/forms/d/e/1FAIpQLScJfFEd7wUYYt3rLPrP0hNsfANkWrWu-rFkbtWvliyA_hBnNA/viewform)
- **View Submitted Feedback (Read-Only):** [Feedback & Bug Report Responses Sheet](https://docs.google.com/spreadsheets/d/13joEoFH8V5ZNl5yvCOCEjExBiz2dGL3c6PM6u-5Hol8/edit?usp=sharing)

## Project Workflow, Architecture, & Scrum Artifacts

This project follows an incremental **Scrum** and **Test-Driven Development (TDD)** workflow:

- **`src/engine/`**: Pure JavaScript circuit solver and thermal physics. Zero UI or React dependencies so all math can be tested headlessly.
- **`src/components/`**: React Flow UI cards and interactive wire edges.
- **`docs/product-backlog.md`**: Product Goal and prioritized Product Backlog.
- **`docs/sprint-backlog.md`**: Current Sprint Goal, selected Product Backlog Items, and active delivery plan.
- **`docs/definition-of-done.md`**: Quality criteria every Increment must satisfy before work is considered Done.
- **`docs/increments/`**: Historical records describing completed product Increments.
- **`.github/workflows/deploy.yml`**: GitHub Actions pipeline that runs `npm test` and `npm run build` on every push to `main`, automatically deploying to GitHub Pages only when all tests pass.
- **`src/releases.json`**: Bundled chronological release notes displayed in the interactive Version History modal.

### Versioning & Build Metadata (`Major.Sprint.Story`)

- **Version Format (`0.<Sprint>.<Story>`):** `"version"` in `package.json` follows a 3-part Scrum-SemVer convention:
  - **`Major` (`0`)**: Pre-1.0 active development (`1` upon completing core DC, AC, and Solar product goals).
  - **`Sprint`**: Increments with each Sprint (`0.1.x` = Sprint 1, `0.2.x` = Sprint 2, `0.3.x` = Sprint 3).
  - **`Story`**: Increments as each Product Backlog Item is completed within the Sprint (`0.3.1` = first item in Sprint 3, `0.3.2` = second item).
- **Commit-Level Tracking:** Individual commits within a story do not require version bumps—`npm run build` (and the GitHub Actions deployment pipeline) automatically injects a fresh build timestamp into the header badge (`v0.3.1 · Updated Dec 5, 2026...`) to verify the latest deployed commit.

## Current DC Simulation Behavior

- Generic loads default to **Constant Resistance** ($10\,\Omega$) and can be switched directly on the card between three regulation modes:
  - **Constant Resistance ($\Omega$):** Fixed resistance where current ($I = V / R$) and power ($P = V^2 / R$) scale with supply voltage.
  - **Constant Power ($\text{W}$):** Regulated load that maintains target wattage by adjusting current draw ($I = P / V$) as supply voltage changes.
  - **Constant Current ($\text{A}$):** Regulated load that holds target amperage ($I = I_{\text{target}}$) while power scales linearly with voltage ($P = V \cdot I$).
- Voltage-rated loads with `nominalVolts` configured (e.g., `12V`) compute fixed resistance ($R = V_{\text{nom}}^2 / \text{Watts}$), display an immediate `⚠️ OVERVOLTAGE` warning when supplied above rating, and heat up over time (~1.5s at 2× rated voltage) until they burn open (`0A` / `🔥 BURNED OUT`), where they remain open-circuited until repaired via the card's reset button.
- A source normally reports positive output current and output power.
- A source wired backwards in a series chain can absorb current from the rest of the circuit. It reports this as `Input` current and negative power rather than incorrectly reporting positive output.
- Short-circuit status is scoped to the affected connected circuit, and healthy disconnected circuits continue to solve normally.
- Parallel ideal voltage sources do not have physically determined branch-current sharing. Their individual current readings are provisional until source impedance is implemented; the planned model is documented in [the Product Backlog](./docs/product-backlog.md).

## Prerequisites

- **Node.js (v20+)** (Used only for running tests and building the static bundle; the finished app runs 100% client-side in the browser.)

## Getting Started

Run the unit test suite:

```bash
npm test
```

Run tests in watch mode while developing:

```bash
npm run test:watch
```

Start the local development server (`http://localhost:8000`):

```bash
npm run dev
```

Build the standalone static webpage bundle into `public/` (automatically injects the app version from `package.json` and current build timestamp):

```bash
npm run build
```

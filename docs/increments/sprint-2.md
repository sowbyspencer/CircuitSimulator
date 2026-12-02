# Sprint 2 Increment

## Sprint Goal

Implement non-linear load modeling (`ConstantResistance`, `ConstantPower`, `ConstantCurrent`) and an iterative Newton-Raphson MNA solver loop so mixed passive and active DC loads coexist accurately in the simulator.

## Sprint Goal Result

**ACHIEVED**

## Completed Product Backlog Items

- **Story 1.1** — Core Load Behavior Modes (`ConstantResistance`, `ConstantPower`, `ConstantCurrent`)
- **Story 1.2** — Configurable Generic ("Blank") Load
- **Story 1.4** — Type-Safe Load Factory Constructors
- **Story 2.1** — MNA Component Stamp Interface
- **Story 2.2** — Iterative Newton-Raphson Solver Loop

## Increment Summary

The integrated product (`main`) now supports:

- Encapsulated `Load` domain model (`src/engine/load.js`) with type-safe factory constructors (`fromOhms`, `fromRatedWatts`, `fromRatedAmps`, `constantPower`, `constantCurrent`) and live electrical evaluation (`evaluate`).
- Linearized Modified Nodal Analysis (MNA) component stamping (`stamp(voltage)`) computing conductance ($G_{\text{eq}}$) and Norton equivalent current ($I_{\text{eq}}$) for passive resistive, constant-power, and constant-current loads.
- Iterative Newton-Raphson solver loop (`src/engine/circuit.js`) with step damping (`5V` max step), voltage convergence tolerance ($10^{-6}\,\text{V}$), and KCL current residual tolerance ($10^{-9}\,\text{A}$).
- Interactive `DcLoadNode` mode selector (`Ω` / `W` / `A`) that switches regulation behavior and updates live `Input (V)`, `Draw (A)`, and `Power (W)` readouts immediately while preserving backward compatibility with voltage-rated thermal burnout loads.

## Definition of Done Verification

- **Automated Tests:** `npm test` (`node --test`) passes across all 62 unit and integration tests (`load.test.js`, `circuit.test.js`, `appActions.test.js`, `loadThermal.test.js`, and `wireActions.test.js`).
- **Build Verification:** `npm run build` bundles the standalone application cleanly into `public/bundle.js` via `esbuild`.
- **Manual Verification:** Verified switching generic DC loads between Ohms (`Ω`), Watts (`W`), and Amps (`A`) in the browser (`npm run dev`) and confirmed live current/power response as source voltage changes.
- **Documentation & Integration:** `README.md`, `docs/product-backlog.md`, and `docs/sprint-backlog.md` updated and changes integrated into `main`.

## Sprint Review Notes

- **Findings:** Modeling non-linear `ConstantPower` loads with a minimum operating voltage floor (`minVolts`) inside `Load.stamp()` prevented zero-voltage singularities during Newton-Raphson iterations and naturally prepares the engine for formal brownout cutoff and voltage-collapse fault reporting.
- **Next Priorities:** `Story 3.1` (Under-Voltage Dropout & Compliance Clamping), `Story 3.2` (Voltage Collapse / Overload Detection), and `Story 1.3` (Pre-Configured Component Presets) are ready at the top of `docs/product-backlog.md` for Sprint 3 Planning.

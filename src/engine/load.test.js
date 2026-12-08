import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Load, LoadMode } from "./load.js";

function assertClose(actual, expected, tolerance = 1e-12) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `Expected ${actual} to be within ${tolerance} of ${expected}`);
}

describe("Sprint 2 (T-2.1): Load Domain Model & Type-Safe Factories", () => {
  describe("Story 1.4: Type-Safe Factory Constructors", () => {
    it("creates a ConstantResistance load directly from ohms", () => {
      // Setup
      const ohms = 10;

      // Execute
      const load = Load.fromOhms(ohms);

      // Assert
      assert.equal(load.mode, LoadMode.ConstantResistance);
      assert.equal(load.ohms, 10);

      // Teardown
      // Immutable Load instance; no external state to clean up
    });

    it("derives fixed resistance from rated watts and rated volts (R = V^2 / P)", () => {
      // Setup
      const ratedWatts = 120;
      const ratedVolts = 12;

      // Execute
      const load = Load.fromRatedWatts(ratedWatts, ratedVolts);

      // Assert
      assert.equal(load.mode, LoadMode.ConstantResistance);
      assert.equal(load.ohms, 1.2);

      // Teardown
      // Immutable Load instance; no external state to clean up
    });

    it("derives fixed resistance from rated amps and rated volts (R = V / I)", () => {
      // Setup
      const ratedAmps = 6;
      const ratedVolts = 24;

      // Execute
      const load = Load.fromRatedAmps(ratedAmps, ratedVolts);

      // Assert
      assert.equal(load.mode, LoadMode.ConstantResistance);
      assert.equal(load.ohms, 4);

      // Teardown
      // Immutable Load instance; no external state to clean up
    });

    it("creates a ConstantPower load with target watts and minimum operating voltage", () => {
      // Setup
      const targetWatts = 60;
      const minVolts = 10.5;

      // Execute
      const load = Load.constantPower(targetWatts, minVolts);

      // Assert
      assert.equal(load.mode, LoadMode.ConstantPower);
      assert.equal(load.targetWatts, 60);
      assert.equal(load.minVolts, 10.5);

      // Teardown
      // Immutable Load instance; no external state to clean up
    });

    it("creates a ConstantCurrent load with target amps", () => {
      // Setup
      const targetAmps = 2.5;

      // Execute
      const load = Load.constantCurrent(targetAmps);

      // Assert
      assert.equal(load.mode, LoadMode.ConstantCurrent);
      assert.equal(load.targetAmps, 2.5);

      // Teardown
      // Immutable Load instance; no external state to clean up
    });

    it("prevents direct instantiation via new Load() to avoid unit ambiguity", () => {
      // Setup
      const invalidOhms = 10;

      // Execute & Assert
      assert.throws(() => new Load(invalidOhms), TypeError);

      // Teardown
      // No external state to clean up
    });

    it("rejects negative ohms in Load.fromOhms()", () => {
      // Setup
      const invalidOhms = -5;

      // Execute & Assert
      assert.throws(() => Load.fromOhms(invalidOhms), RangeError);

      // Teardown
      // No external state to clean up
    });

    it("rejects zero ohms in Load.fromOhms()", () => {
      // Setup
      const zeroOhms = 0;

      // Execute & Assert
      assert.throws(() => Load.fromOhms(zeroOhms), RangeError);

      // Teardown
      // No external state to clean up
    });

    it("rejects zero rated watts in Load.fromRatedWatts()", () => {
      // Setup
      const ratedWatts = 0;
      const ratedVolts = 12;

      // Execute & Assert
      assert.throws(() => Load.fromRatedWatts(ratedWatts, ratedVolts), RangeError);

      // Teardown
      // No external state to clean up
    });

    it("rejects zero rated volts in Load.fromRatedWatts()", () => {
      // Setup
      const ratedWatts = 120;
      const ratedVolts = 0;

      // Execute & Assert
      assert.throws(() => Load.fromRatedWatts(ratedWatts, ratedVolts), RangeError);

      // Teardown
      // No external state to clean up
    });

    it("rejects zero rated amps in Load.fromRatedAmps()", () => {
      // Setup
      const ratedAmps = 0;
      const ratedVolts = 12;

      // Execute & Assert
      assert.throws(() => Load.fromRatedAmps(ratedAmps, ratedVolts), RangeError);

      // Teardown
      // No external state to clean up
    });

    it("rejects negative target watts in Load.constantPower()", () => {
      // Setup
      const targetWatts = -10;
      const minVolts = 10;

      // Execute & Assert
      assert.throws(() => Load.constantPower(targetWatts, minVolts), RangeError);

      // Teardown
      // No external state to clean up
    });

    it("rejects negative target amps in Load.constantCurrent()", () => {
      // Setup
      const targetAmps = -1;

      // Execute & Assert
      assert.throws(() => Load.constantCurrent(targetAmps), RangeError);

      // Teardown
      // No external state to clean up
    });
  });

  describe("Story 1.1: Core Load Behavior Modes (Live Electrical Calculations)", () => {
    it("computes ConstantResistance live current (I = V / R) and power (P = V^2 / R) at 12V", () => {
      // Setup
      const load = Load.fromOhms(4);
      const volts = 12;

      // Execute
      const result = load.evaluate(volts);

      // Assert
      assert.equal(result.amps, 3);
      assert.equal(result.watts, 36);
      assert.equal(result.effectiveOhms, 4);

      // Teardown
      // Immutable Load instance; no external state to clean up
    });

    it("computes ConstantResistance live current (I = V / R) and power (P = V^2 / R) at 24V", () => {
      // Setup
      const load = Load.fromOhms(4);
      const volts = 24;

      // Execute
      const result = load.evaluate(volts);

      // Assert
      assert.equal(result.amps, 6);
      assert.equal(result.watts, 144);
      assert.equal(result.effectiveOhms, 4);

      // Teardown
      // Immutable Load instance; no external state to clean up
    });

    it("computes ConstantPower live current (I = P / V) and effective resistance (R_eff = V^2 / P) at 12V", () => {
      // Setup
      const load = Load.constantPower(120, 9);
      const volts = 12;

      // Execute
      const result = load.evaluate(volts);

      // Assert
      assert.equal(result.amps, 10);
      assert.equal(result.watts, 120);
      assert.equal(result.effectiveOhms, 1.2);

      // Teardown
      // Immutable Load instance; no external state to clean up
    });

    it("computes ConstantPower live current (I = P / V) and effective resistance (R_eff = V^2 / P) at 24V", () => {
      // Setup
      const load = Load.constantPower(120, 9);
      const volts = 24;

      // Execute
      const result = load.evaluate(volts);

      // Assert
      assert.equal(result.amps, 5);
      assert.equal(result.watts, 120);
      assert.equal(result.effectiveOhms, 4.8);

      // Teardown
      // Immutable Load instance; no external state to clean up
    });

    it("computes ConstantCurrent live current (I = I_target) and power (P = V * I_target) at 12V", () => {
      // Setup
      const load = Load.constantCurrent(3);
      const volts = 12;

      // Execute
      const result = load.evaluate(volts);

      // Assert
      assert.equal(result.amps, 3);
      assert.equal(result.watts, 36);
      assert.equal(result.effectiveOhms, 4);

      // Teardown
      // Immutable Load instance; no external state to clean up
    });

    it("computes ConstantCurrent live current (I = I_target) and power (P = V * I_target) at 24V", () => {
      // Setup
      const load = Load.constantCurrent(3);
      const volts = 24;

      // Execute
      const result = load.evaluate(volts);

      // Assert
      assert.equal(result.amps, 3);
      assert.equal(result.watts, 72);
      assert.equal(result.effectiveOhms, 8);

      // Teardown
      // Immutable Load instance; no external state to clean up
    });

    it("returns 0A and 0W cleanly for ConstantResistance at 0V", () => {
      // Setup
      const rLoad = Load.fromOhms(10);
      const volts = 0;

      // Execute
      const result = rLoad.evaluate(volts);

      // Assert
      assert.deepEqual(result, { amps: 0, watts: 0, effectiveOhms: 10 });

      // Teardown
      // Immutable Load instance; no external state to clean up
    });

    it("returns 0A and 0W cleanly for ConstantPower at 0V without NaN or Infinity", () => {
      // Setup
      const pLoad = Load.constantPower(100, 10);
      const volts = 0;

      // Execute
      const result = pLoad.evaluate(volts);

      // Assert
      assert.equal(result.amps, 0);
      assert.equal(result.watts, 0);
      assert.equal(Number.isFinite(result.effectiveOhms), true);

      // Teardown
      // Immutable Load instance; no external state to clean up
    });

    it("returns 0A and 0W cleanly for ConstantCurrent at 0V", () => {
      // Setup
      const iLoad = Load.constantCurrent(2);
      const volts = 0;

      // Execute
      const result = iLoad.evaluate(volts);

      // Assert
      assert.equal(result.amps, 0);
      assert.equal(result.watts, 0);

      // Teardown
      // Immutable Load instance; no external state to clean up
    });
  });

  describe("Sprint 2 (T-2.2): MNA Component Stamp Interface (Story 2.1)", () => {
    it("stamps ConstantResistance with G_eq = 1/R and I_eq = 0 independent of node voltage", () => {
      // Setup
      const load = Load.fromOhms(4);

      // Execute
      const stamp0 = load.stamp(0);
      const stamp12 = load.stamp(12);
      const stamp24 = load.stamp(24);

      // Assert
      assert.deepEqual(stamp0, { gEq: 0.25, iEq: 0 });
      assert.deepEqual(stamp12, { gEq: 0.25, iEq: 0 });
      assert.deepEqual(stamp24, { gEq: 0.25, iEq: 0 });

      // Teardown
      // Immutable Load instance; no external state to clean up
    });

    it("stamps ConstantCurrent with G_eq = 0 and I_eq = I_target when operating voltage is positive", () => {
      // Setup
      const load = Load.constantCurrent(3.5);

      // Execute
      const stamp12 = load.stamp(12);
      const stamp24 = load.stamp(24);

      // Assert
      assert.deepEqual(stamp12, { gEq: 0, iEq: 3.5 });
      assert.deepEqual(stamp24, { gEq: 0, iEq: 3.5 });

      // Teardown
      // Immutable Load instance; no external state to clean up
    });

    it("stamps ConstantPower using exact Newton-Raphson linearization (G_eq = -P/V^2, I_eq = 2P/V)", () => {
      // Setup
      const load = Load.constantPower(120, 8);

      // Execute
      const at12V = load.stamp(12);
      const at24V = load.stamp(24);

      // Assert
      assertClose(at12V.gEq, -120 / 144);
      assertClose(at12V.iEq, 20);

      assertClose(at24V.gEq, -120 / 576);
      assertClose(at24V.iEq, 10);

      // Teardown
      // Immutable Load instance; no external state to clean up
    });

    it("satisfies Norton linearization identity G_eq * V_k + I_eq = I(V_k) and matches numerical derivative dI/dV", () => {
      // Setup
      const load = Load.constantPower(90, 6);
      const vk = 15;
      const eps = 1e-5;

      // Execute
      const { gEq, iEq } = load.stamp(vk);
      const currentAtVk = load.evaluate(vk).amps;
      const dIdV = (load.evaluate(vk + eps).amps - load.evaluate(vk - eps).amps) / (2 * eps);

      // Assert
      assertClose(gEq * vk + iEq, currentAtVk);
      assertClose(gEq, dIdV, 1e-9);

      // Teardown
      // Immutable Load instance; no external state to clean up
    });

    it("handles reverse-polarity operating voltages cleanly without NaN or Infinity", () => {
      // Setup
      const rLoad = Load.fromOhms(5);
      const iLoad = Load.constantCurrent(2);
      const pLoad = Load.constantPower(60, 5);

      // Execute
      const rNeg = rLoad.stamp(-10);
      const iNeg = iLoad.stamp(-10);
      const pNeg = pLoad.stamp(-12);

      // Assert
      assert.deepEqual(rNeg, { gEq: 0.2, iEq: 0 });
      assert.deepEqual(iNeg, { gEq: 0, iEq: -2 });
      assertClose(pNeg.gEq, -60 / 144);
      assertClose(pNeg.iEq, -10);

      // Teardown
      // Immutable Load instances; no external state to clean up
    });
  });
});

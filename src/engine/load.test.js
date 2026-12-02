import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Load, LoadMode } from "./load.js";

function assertClose(actual, expected, tolerance = 1e-12) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `Expected ${actual} to be within ${tolerance} of ${expected}`);
}

describe("Sprint 2 (T-2.1): Load Domain Model & Type-Safe Factories", () => {
  describe("Story 1.4: Type-Safe Factory Constructors", () => {
    it("creates a ConstantResistance load directly from ohms", () => {
      const load = Load.fromOhms(10);

      assert.equal(load.mode, LoadMode.ConstantResistance);
      assert.equal(load.ohms, 10);
    });

    it("derives fixed resistance from rated watts and rated volts (R = V^2 / P)", () => {
      const load = Load.fromRatedWatts(120, 12);

      assert.equal(load.mode, LoadMode.ConstantResistance);
      assert.equal(load.ohms, 1.2);
    });

    it("derives fixed resistance from rated amps and rated volts (R = V / I)", () => {
      const load = Load.fromRatedAmps(6, 24);

      assert.equal(load.mode, LoadMode.ConstantResistance);
      assert.equal(load.ohms, 4);
    });

    it("creates a ConstantPower load with target watts and minimum operating voltage", () => {
      const load = Load.constantPower(60, 10.5);

      assert.equal(load.mode, LoadMode.ConstantPower);
      assert.equal(load.targetWatts, 60);
      assert.equal(load.minVolts, 10.5);
    });

    it("creates a ConstantCurrent load with target amps", () => {
      const load = Load.constantCurrent(2.5);

      assert.equal(load.mode, LoadMode.ConstantCurrent);
      assert.equal(load.targetAmps, 2.5);
    });

    it("prevents direct instantiation via new Load() to avoid unit ambiguity", () => {
      assert.throws(() => new Load(10), TypeError);
    });

    it("rejects negative or invalid parameters across factories", () => {
      assert.throws(() => Load.fromOhms(-5), RangeError);
      assert.throws(() => Load.fromOhms(0), RangeError);
      assert.throws(() => Load.fromRatedWatts(0, 12), RangeError);
      assert.throws(() => Load.fromRatedWatts(120, 0), RangeError);
      assert.throws(() => Load.fromRatedAmps(0, 12), RangeError);
      assert.throws(() => Load.constantPower(-10, 10), RangeError);
      assert.throws(() => Load.constantCurrent(-1), RangeError);
    });
  });

  describe("Story 1.1: Core Load Behavior Modes (Live Electrical Calculations)", () => {
    it("computes ConstantResistance live current (I = V / R) and power (P = V^2 / R)", () => {
      const load = Load.fromOhms(4);

      const at12V = load.evaluate(12);
      assert.equal(at12V.amps, 3);
      assert.equal(at12V.watts, 36);
      assert.equal(at12V.effectiveOhms, 4);

      const at24V = load.evaluate(24);
      assert.equal(at24V.amps, 6);
      assert.equal(at24V.watts, 144);
      assert.equal(at24V.effectiveOhms, 4);
    });

    it("computes ConstantPower live current (I = P / V) and effective resistance (R_eff = V^2 / P)", () => {
      const load = Load.constantPower(120, 9);

      const at12V = load.evaluate(12);
      assert.equal(at12V.amps, 10);
      assert.equal(at12V.watts, 120);
      assert.equal(at12V.effectiveOhms, 1.2);

      const at24V = load.evaluate(24);
      assert.equal(at24V.amps, 5);
      assert.equal(at24V.watts, 120);
      assert.equal(at24V.effectiveOhms, 4.8);
    });

    it("computes ConstantCurrent live current (I = I_target) and power (P = V * I_target)", () => {
      const load = Load.constantCurrent(3);

      const at12V = load.evaluate(12);
      assert.equal(at12V.amps, 3);
      assert.equal(at12V.watts, 36);
      assert.equal(at12V.effectiveOhms, 4);

      const at24V = load.evaluate(24);
      assert.equal(at24V.amps, 3);
      assert.equal(at24V.watts, 72);
      assert.equal(at24V.effectiveOhms, 8);
    });

    it("returns 0A and 0W cleanly at 0V without NaN or Infinity", () => {
      const rLoad = Load.fromOhms(10);
      const pLoad = Load.constantPower(100, 10);
      const iLoad = Load.constantCurrent(2);

      assert.deepEqual(rLoad.evaluate(0), { amps: 0, watts: 0, effectiveOhms: 10 });
      assert.equal(pLoad.evaluate(0).amps, 0);
      assert.equal(pLoad.evaluate(0).watts, 0);
      assert.equal(Number.isFinite(pLoad.evaluate(0).effectiveOhms), true);
      assert.equal(iLoad.evaluate(0).amps, 0);
      assert.equal(iLoad.evaluate(0).watts, 0);
    });
  });

  describe("Sprint 2 (T-2.2): MNA Component Stamp Interface (Story 2.1)", () => {
    it("stamps ConstantResistance with G_eq = 1/R and I_eq = 0 independent of node voltage", () => {
      const load = Load.fromOhms(4);

      assert.deepEqual(load.stamp(0), { gEq: 0.25, iEq: 0 });
      assert.deepEqual(load.stamp(12), { gEq: 0.25, iEq: 0 });
      assert.deepEqual(load.stamp(24), { gEq: 0.25, iEq: 0 });
    });

    it("stamps ConstantCurrent with G_eq = 0 and I_eq = I_target when operating voltage is positive", () => {
      const load = Load.constantCurrent(3.5);

      assert.deepEqual(load.stamp(12), { gEq: 0, iEq: 3.5 });
      assert.deepEqual(load.stamp(24), { gEq: 0, iEq: 3.5 });
    });

    it("stamps ConstantPower using exact Newton-Raphson linearization (G_eq = -P/V^2, I_eq = 2P/V)", () => {
      const load = Load.constantPower(120, 8);

      const at12V = load.stamp(12);
      assertClose(at12V.gEq, -120 / 144);
      assertClose(at12V.iEq, 20);

      const at24V = load.stamp(24);
      assertClose(at24V.gEq, -120 / 576);
      assertClose(at24V.iEq, 10);
    });

    it("satisfies Norton linearization identity G_eq * V_k + I_eq = I(V_k) and matches numerical derivative dI/dV", () => {
      const load = Load.constantPower(90, 6);
      const vk = 15;
      const eps = 1e-5;

      const { gEq, iEq } = load.stamp(vk);
      const currentAtVk = load.evaluate(vk).amps;

      assertClose(gEq * vk + iEq, currentAtVk);

      const dIdV = (load.evaluate(vk + eps).amps - load.evaluate(vk - eps).amps) / (2 * eps);
      assertClose(gEq, dIdV, 1e-9);
    });

    it("handles reverse-polarity operating voltages cleanly without NaN or Infinity", () => {
      const rLoad = Load.fromOhms(5);
      const iLoad = Load.constantCurrent(2);
      const pLoad = Load.constantPower(60, 5);

      assert.deepEqual(rLoad.stamp(-10), { gEq: 0.2, iEq: 0 });
      assert.deepEqual(iLoad.stamp(-10), { gEq: 0, iEq: -2 });

      const pNeg = pLoad.stamp(-12);
      assertClose(pNeg.gEq, -60 / 144);
      assertClose(pNeg.iEq, -10);
    });
  });
});

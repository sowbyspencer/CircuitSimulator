const INTERNAL = Symbol("LoadInternal");

export const LoadMode = Object.freeze({
  ConstantResistance: "ConstantResistance",
  ConstantPower: "ConstantPower",
  ConstantCurrent: "ConstantCurrent",
});

function assertPositive(value, name) {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a positive finite number`);
  }
}

export class Load {
  constructor(token, config) {
    if (token !== INTERNAL) {
      throw new TypeError(
        "Load cannot be instantiated directly. Use Load.fromOhms(), Load.fromRatedWatts(), Load.fromRatedAmps(), Load.constantPower(), or Load.constantCurrent().",
      );
    }

    this.mode = config.mode;
    this.ohms = config.ohms ?? null;
    this.targetWatts = config.targetWatts ?? null;
    this.minVolts = config.minVolts ?? null;
    this.targetAmps = config.targetAmps ?? null;
    Object.freeze(this);
  }

  static fromOhms(ohms) {
    assertPositive(ohms, "ohms");
    return new Load(INTERNAL, {
      mode: LoadMode.ConstantResistance,
      ohms,
    });
  }

  static fromRatedWatts(ratedWatts, ratedVolts) {
    assertPositive(ratedWatts, "ratedWatts");
    assertPositive(ratedVolts, "ratedVolts");
    return new Load(INTERNAL, {
      mode: LoadMode.ConstantResistance,
      ohms: (ratedVolts * ratedVolts) / ratedWatts,
    });
  }

  static fromRatedAmps(ratedAmps, ratedVolts) {
    assertPositive(ratedAmps, "ratedAmps");
    assertPositive(ratedVolts, "ratedVolts");
    return new Load(INTERNAL, {
      mode: LoadMode.ConstantResistance,
      ohms: ratedVolts / ratedAmps,
    });
  }

  static constantPower(watts, minVolts = 0) {
    assertPositive(watts, "watts");
    if (typeof minVolts !== "number" || !Number.isFinite(minVolts) || 0 > minVolts) {
      throw new RangeError("minVolts must be a non-negative finite number");
    }
    return new Load(INTERNAL, {
      mode: LoadMode.ConstantPower,
      targetWatts: watts,
      minVolts,
    });
  }

  static constantCurrent(amps) {
    assertPositive(amps, "amps");
    return new Load(INTERNAL, {
      mode: LoadMode.ConstantCurrent,
      targetAmps: amps,
    });
  }

  evaluate(volts) {
    const v = Math.abs(volts);

    if (this.mode === LoadMode.ConstantResistance) {
      if (0 >= v) {
        return { amps: 0, watts: 0, effectiveOhms: this.ohms };
      }
      const amps = v / this.ohms;
      return {
        amps,
        watts: v * amps,
        effectiveOhms: this.ohms,
      };
    }

    if (this.mode === LoadMode.ConstantPower) {
      if (0 >= v) {
        return { amps: 0, watts: 0, effectiveOhms: 0 };
      }
      const amps = this.targetWatts / v;
      return {
        amps,
        watts: this.targetWatts,
        effectiveOhms: (v * v) / this.targetWatts,
      };
    }

    if (this.mode === LoadMode.ConstantCurrent) {
      if (0 >= v) {
        return { amps: 0, watts: 0, effectiveOhms: 0 };
      }
      return {
        amps: this.targetAmps,
        watts: v * this.targetAmps,
        effectiveOhms: v / this.targetAmps,
      };
    }

    throw new Error(`Unsupported load mode: ${this.mode}`);
  }

  stamp(voltage) {
    if (this.mode === LoadMode.ConstantResistance) {
      return { gEq: 1 / this.ohms, iEq: 0 };
    }

    const sign = 0 > voltage ? -1 : 1;
    const vAbs = Math.abs(voltage);

    if (this.mode === LoadMode.ConstantCurrent) {
      if (1e-9 > vAbs) {
        return { gEq: 0, iEq: 0 };
      }
      return { gEq: 0, iEq: sign * this.targetAmps };
    }

    if (this.mode === LoadMode.ConstantPower) {
      const vFloor = Math.max(vAbs, this.minVolts > 0 ? this.minVolts : 1e-3);
      if (vFloor > vAbs) {
        const rOff = (vFloor * vFloor) / this.targetWatts;
        return { gEq: 1 / rOff, iEq: 0 };
      }
      const gEq = -this.targetWatts / (vAbs * vAbs);
      const iEq = sign * ((2 * this.targetWatts) / vAbs);
      return { gEq, iEq };
    }

    throw new Error(`Unsupported load mode: ${this.mode}`);
  }
}

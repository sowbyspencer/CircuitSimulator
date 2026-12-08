import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { solveDcCircuit } from "./circuit.js";
import { LoadMode } from "./load.js";

describe("Sprint 1: Generic DC Circuit Solver", () => {
  it("returns 0A when no wires are connected", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const load = { id: "load-1", type: "dcLoad", data: { watts: 120 } };
    const edges = [];

    // Execute
    const result = solveDcCircuit([source, load], edges);

    // Assert
    assert.equal(result.loadAmps["load-1"], 0);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("returns 0A when only the positive wire is connected (open circuit)", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const load = { id: "load-1", type: "dcLoad", data: { watts: 120 } };
    const edges = [{ id: "e1", source: "src-1", sourceHandle: "pos", target: "load-1", targetHandle: "pos" }];

    // Execute
    const result = solveDcCircuit([source, load], edges);

    // Assert
    assert.equal(result.loadAmps["load-1"], 0);
    assert.equal(result.edgeAmps["e1"], 0);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("calculates 10A on load and both wires when + and - are connected", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const load = { id: "load-1", type: "dcLoad", data: { watts: 120 } };
    const edges = [
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "load-1", targetHandle: "pos" },
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "load-1", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source, load], edges);

    // Assert
    assert.equal(result.loadAmps["load-1"], 10);
    assert.equal(result.edgeAmps["e1"], 10);
    assert.equal(result.edgeAmps["e2"], 10);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("supports bidirectional wiring (user drags from load terminal to source terminal)", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const load = { id: "load-1", type: "dcLoad", data: { watts: 120 } };
    const edges = [
      { id: "e1", source: "load-1", sourceHandle: "pos", target: "src-1", targetHandle: "pos" },
      { id: "e2", source: "load-1", sourceHandle: "neg", target: "src-1", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source, load], edges);

    // Assert
    assert.equal(result.loadAmps["load-1"], 10);
    assert.equal(result.edgeAmps["e1"], 10);
    assert.equal(result.edgeAmps["e2"], 10);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("propagates source voltage to connected loads and tracks source total amps", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const load = { id: "load-1", type: "dcLoad", data: { watts: 120 } };
    const edges = [
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "load-1", targetHandle: "pos" },
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "load-1", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source, load], edges);

    // Assert
    assert.equal(result.loadVolts["load-1"], 12);
    assert.equal(result.loadAmps["load-1"], 10);
    assert.equal(result.sourceAmps["src-1"], 10);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("calculates parallel / daisy-chained loads accurately (120W + 60W on 12V = 15A total)", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const load = { id: "load-1", type: "dcLoad", data: { watts: 120 } };
    const load2 = { id: "load-2", type: "dcLoad", data: { watts: 60 } };
    const edges = [
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "load-1", targetHandle: "pos" },
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "load-1", targetHandle: "neg" },
      { id: "e3", source: "load-1", sourceHandle: "pos", target: "load-2", targetHandle: "pos" },
      { id: "e4", source: "load-1", sourceHandle: "neg", target: "load-2", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source, load, load2], edges);

    // Assert
    assert.equal(result.loadAmps["load-1"], 10);
    assert.equal(result.loadAmps["load-2"], 5);
    assert.equal(result.sourceAmps["src-1"], 15);
    assert.equal(result.edgeAmps["e1"], 15);
    assert.equal(result.edgeAmps["e3"], 5);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("splits load current evenly across two equal-voltage sources wired in parallel", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const source2 = { id: "src-2", type: "dcSource", data: { volts: 12 } };
    const load = { id: "load-1", type: "dcLoad", data: { watts: 120 } };
    const edges = [
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "src-2", targetHandle: "pos" },
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "src-2", targetHandle: "neg" },
      { id: "e3", source: "src-2", sourceHandle: "pos", target: "load-1", targetHandle: "pos" },
      { id: "e4", source: "src-2", sourceHandle: "neg", target: "load-1", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source, source2, load], edges);

    // Assert
    assert.equal(result.loadVolts["load-1"], 12);
    assert.equal(result.loadAmps["load-1"], 10);
    assert.equal(result.sourceAmps["src-1"], 5);
    assert.equal(result.sourceAmps["src-2"], 5);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("stacks voltage when two 12V sources are wired in series (- to + = 24V, 120W load = 5A)", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const source2 = { id: "src-2", type: "dcSource", data: { volts: 12 } };
    const load = { id: "load-1", type: "dcLoad", data: { watts: 120 } };
    const edges = [
      // Top source (+) to Load (+)
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "load-1", targetHandle: "pos" },
      // Series jumper: Top source (-) to Bottom source (+)
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "src-2", targetHandle: "pos" },
      // Bottom source (-) to Load (-)
      { id: "e3", source: "src-2", sourceHandle: "neg", target: "load-1", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source, source2, load], edges);

    // Assert
    assert.equal(result.loadVolts["load-1"], 24);
    assert.equal(result.loadAmps["load-1"], 5);
    assert.equal(result.sourceAmps["src-1"], 5);
    assert.equal(result.sourceAmps["src-2"], 5);
    assert.equal(result.edgeAmps["e1"], 5);
    assert.equal(result.edgeAmps["e2"], 5);
    assert.equal(result.edgeAmps["e3"], 5);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("stacks three 12V sources in series to produce 36V", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const source2 = { id: "src-2", type: "dcSource", data: { volts: 12 } };
    const source3 = { id: "src-3", type: "dcSource", data: { volts: 12 } };
    const load360 = { id: "load-360", type: "dcLoad", data: { watts: 360 } };
    const edges = [
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "load-360", targetHandle: "pos" },
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "src-2", targetHandle: "pos" },
      { id: "e3", source: "src-2", sourceHandle: "neg", target: "src-3", targetHandle: "pos" },
      { id: "e4", source: "src-3", sourceHandle: "neg", target: "load-360", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source, source2, source3, load360], edges);

    // Assert
    assert.equal(result.loadVolts["load-360"], 36);
    assert.equal(result.loadAmps["load-360"], 10);
    assert.equal(result.edgeAmps["e2"], 10);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("returns 0A when Top Source (+) and Bottom Source (-) feed loads without a jumper between sources", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const source2 = { id: "src-2", type: "dcSource", data: { volts: 12 } };
    const load = { id: "load-1", type: "dcLoad", data: { watts: 120 } };
    const load2 = { id: "load-2", type: "dcLoad", data: { watts: 120 } };
    const edges = [
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "load-1", targetHandle: "pos" },
      { id: "e2", source: "src-1", sourceHandle: "pos", target: "load-2", targetHandle: "pos" },
      { id: "e3", source: "src-2", sourceHandle: "neg", target: "load-1", targetHandle: "neg" },
      { id: "e4", source: "src-2", sourceHandle: "neg", target: "load-2", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source, source2, load, load2], edges);

    // Assert
    assert.equal(result.loadAmps["load-1"], 0);
    assert.equal(result.loadAmps["load-2"], 0);
    assert.equal(result.sourceAmps["src-1"], 0);
    assert.equal(result.sourceAmps["src-2"], 0);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("does not treat another load as a jumper wire between + and -", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const source2 = { id: "src-2", type: "dcSource", data: { volts: 12 } };
    const load = { id: "load-1", type: "dcLoad", data: { watts: 120 } };
    const load2 = { id: "load-2", type: "dcLoad", data: { watts: 120 } };
    const edges = [
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "load-1", targetHandle: "pos" },
      { id: "e2", source: "load-1", sourceHandle: "neg", target: "src-2", targetHandle: "pos" },
      { id: "e3", source: "src-2", sourceHandle: "pos", target: "load-2", targetHandle: "pos" },
    ];

    // Execute
    const result = solveDcCircuit([source, source2, load, load2], edges);

    // Assert
    assert.equal(result.loadAmps["load-1"], 0);
    assert.equal(result.loadAmps["load-2"], 0);
    assert.equal(result.edgeAmps["e3"], 0);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("detects a dead short when a source's + and - terminals are tied together", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const source2 = { id: "src-2", type: "dcSource", data: { volts: 12 } };
    const load = { id: "load-1", type: "dcLoad", data: { watts: 120 } };
    const edges = [
      { id: "e1", source: "src-1", sourceHandle: "neg", target: "src-2", targetHandle: "pos" },
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "load-1", targetHandle: "neg" },
      { id: "e3", source: "src-2", sourceHandle: "neg", target: "load-1", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source, source2, load], edges);

    // Assert
    assert.equal(result.hasShortCircuit, true);
    assert.equal(result.loadAmps["load-1"], 0);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("powers Top Load at 12V (10A) while Bottom Load remains open (0A) when Bottom Load (+) is disconnected", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const source2 = { id: "src-2", type: "dcSource", data: { volts: 12 } };
    const load = { id: "load-1", type: "dcLoad", data: { watts: 120 } };
    const load2 = { id: "load-2", type: "dcLoad", data: { watts: 120 } };
    const edges = [
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "load-1", targetHandle: "pos" },
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "src-2", targetHandle: "pos" },
      { id: "e3", source: "src-2", sourceHandle: "pos", target: "load-1", targetHandle: "neg" },
      { id: "e4", source: "src-2", sourceHandle: "neg", target: "load-2", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source, source2, load, load2], edges);

    // Assert
    assert.equal(result.loadAmps["load-1"], 10);
    assert.equal(result.loadAmps["load-2"], 0);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("calculates current when two 120W loads are wired in series across 24V (10A loop)", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const source2 = { id: "src-2", type: "dcSource", data: { volts: 12 } };
    const load = { id: "load-1", type: "dcLoad", data: { watts: 120 } };
    const load2 = { id: "load-2", type: "dcLoad", data: { watts: 120 } };
    const edges = [
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "load-1", targetHandle: "pos" },
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "src-2", targetHandle: "pos" },
      { id: "e3", source: "load-1", sourceHandle: "neg", target: "load-2", targetHandle: "pos" },
      { id: "e4", source: "src-2", sourceHandle: "neg", target: "load-2", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source, source2, load, load2], edges);

    // Assert
    assert.equal(result.loadVolts["load-1"], 12);
    assert.equal(result.loadVolts["load-2"], 12);
    assert.equal(result.loadAmps["load-1"], 10);
    assert.equal(result.loadAmps["load-2"], 10);
    assert.equal(result.edgeAmps["e3"], 10);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("reports directional edge flow (positive when drawn with flow, negative when drawn against flow)", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const load = { id: "load-1", type: "dcLoad", data: { watts: 120 } };
    const edges = [
      // Drawn WITH conventional current: Source (+) -> Load (+)
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "load-1", targetHandle: "pos" },
      // Drawn AGAINST conventional current: Source (-) -> Load (-) (current actually flows Load (-) -> Source (-))
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "load-1", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source, load], edges);

    // Assert
    assert.equal(result.edgeSignedAmps["e1"], 10);
    assert.equal(result.edgeSignedAmps["e2"], -10);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("powers a generic resistive load when the source polarity is wired backwards", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const load = { id: "load-1", type: "dcLoad", data: { watts: 120 } };
    const edges = [
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "load-1", targetHandle: "neg" },
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "load-1", targetHandle: "pos" },
    ];

    // Execute
    const result = solveDcCircuit([source, load], edges);

    // Assert
    // A generic load is non-polarized, so reverse wiring preserves voltage and
    // current magnitude while reversing the signed wire direction.
    assert.equal(result.hasShortCircuit, false);
    assert.equal(result.loadVolts["load-1"], 12);
    assert.equal(result.loadAmps["load-1"], 10);
    assert.equal(result.sourceAmps["src-1"], 10);
    assert.equal(result.edgeAmps["e1"], 10);
    assert.equal(result.edgeAmps["e2"], 10);
    assert.equal(result.edgeSignedAmps["e1"], 10);
    assert.equal(result.edgeSignedAmps["e2"], -10);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("reports a backwards series source as absorbing current instead of outputting it", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const source2 = { id: "src-2", type: "dcSource", data: { volts: 12 } };
    const source3 = { id: "src-3", type: "dcSource", data: { volts: 12 } };
    const source4 = { id: "src-4", type: "dcSource", data: { volts: 12 } };
    const load = { id: "load-1", type: "dcLoad", data: { watts: 120 } };
    const edges = [
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "load-1", targetHandle: "pos" },
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "src-2", targetHandle: "pos" },
      { id: "e3", source: "src-2", sourceHandle: "neg", target: "src-3", targetHandle: "pos" },
      { id: "e4", source: "src-3", sourceHandle: "neg", target: "src-4", targetHandle: "neg" },
      { id: "e5", source: "src-4", sourceHandle: "pos", target: "load-1", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source, source2, source3, source4, load], edges);

    // Assert
    assert.equal(result.loadVolts["load-1"], 24);
    assert.equal(result.loadAmps["load-1"], 5);
    assert.equal(result.sourceAmps["src-1"], 5);
    assert.equal(result.sourceAmps["src-2"], 5);
    assert.equal(result.sourceAmps["src-3"], 5);
    assert.equal(result.sourceInputAmps["src-4"], 5);
    assert.equal(result.sourceAmps["src-4"], 0);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("returns a complete zero-valued result for an empty circuit", () => {
    // Setup
    const nodes = [];
    const edges = [];

    // Execute
    const result = solveDcCircuit(nodes, edges);

    // Assert
    assert.deepEqual(result, {
      loadAmps: {},
      loadVolts: {},
      sourceAmps: {},
      sourceInputAmps: {},
      edgeAmps: {},
      edgeSignedAmps: {},
      shortEdgeIds: [],
      hasShortCircuit: false,
    });

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("keeps zero-power loads at zero current and voltage", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const zeroLoad = { id: "load-zero", type: "dcLoad", data: { watts: 0 } };
    const edges = [
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "load-zero", targetHandle: "pos" },
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "load-zero", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source, zeroLoad], edges);

    // Assert
    assert.equal(result.loadAmps["load-zero"], 0);
    assert.equal(result.loadVolts["load-zero"], 0);
    assert.equal(result.sourceAmps["src-1"], 0);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("supports non-integer voltage and power without losing precision beyond output rounding", () => {
    // Setup
    const fractionalSource = { id: "src-fractional", type: "dcSource", data: { volts: 9 } };
    const fractionalLoad = { id: "load-fractional", type: "dcLoad", data: { watts: 10 } };
    const edges = [
      { id: "e1", source: "src-fractional", sourceHandle: "pos", target: "load-fractional", targetHandle: "pos" },
      { id: "e2", source: "src-fractional", sourceHandle: "neg", target: "load-fractional", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([fractionalSource, fractionalLoad], edges);

    // Assert
    assert.equal(result.loadVolts["load-fractional"], 9);
    assert.equal(result.loadAmps["load-fractional"], 1.111);
    assert.equal(result.sourceAmps["src-fractional"], 1.111);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("flags unequal parallel ideal sources as a short circuit", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const source2 = { id: "src-2", type: "dcSource", data: { volts: 5 } };
    const edges = [
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "src-2", targetHandle: "pos" },
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "src-2", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source, source2], edges);

    // Assert
    assert.equal(result.hasShortCircuit, true);
    assert.deepEqual(result.sourceAmps, { "src-1": 0, "src-2": 0 });

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("limits short-circuit edges to the affected electrical circuit", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const load = { id: "load-1", type: "dcLoad", data: { watts: 120 } };
    const source2 = { id: "src-2", type: "dcSource", data: { volts: 12 } };
    const load2 = { id: "load-2", type: "dcLoad", data: { watts: 120 } };
    const edges = [
      { id: "short-pos", source: "src-1", sourceHandle: "pos", target: "load-1", targetHandle: "pos" },
      { id: "short-neg", source: "src-1", sourceHandle: "neg", target: "load-1", targetHandle: "neg" },
      { id: "good-pos", source: "src-2", sourceHandle: "pos", target: "load-2", targetHandle: "pos" },
      { id: "good-neg", source: "src-2", sourceHandle: "neg", target: "load-2", targetHandle: "neg" },
      { id: "short-jumper", source: "load-1", sourceHandle: "pos", target: "load-1", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source, load, source2, load2], edges);

    // Assert
    assert.equal(result.hasShortCircuit, true);
    assert.deepEqual(result.shortEdgeIds.sort(), ["short-jumper", "short-neg", "short-pos"]);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("still solves a healthy circuit when another disconnected circuit is shorted", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const load = { id: "load-1", type: "dcLoad", data: { watts: 120 } };
    const source2 = { id: "src-2", type: "dcSource", data: { volts: 12 } };
    const load2 = { id: "load-2", type: "dcLoad", data: { watts: 120 } };
    const edges = [
      { id: "good-pos", source: "src-1", sourceHandle: "pos", target: "load-1", targetHandle: "pos" },
      { id: "good-neg", source: "src-1", sourceHandle: "neg", target: "load-1", targetHandle: "neg" },
      { id: "short-pos", source: "src-2", sourceHandle: "pos", target: "load-2", targetHandle: "pos" },
      { id: "short-neg", source: "src-2", sourceHandle: "neg", target: "load-2", targetHandle: "neg" },
      { id: "short-jumper", source: "src-2", sourceHandle: "pos", target: "src-2", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source, load, source2, load2], edges);

    // Assert
    assert.equal(result.hasShortCircuit, true);
    assert.equal(result.loadVolts["load-1"], 12);
    assert.equal(result.loadAmps["load-1"], 10);
    assert.equal(result.sourceAmps["src-1"], 10);
    assert.deepEqual(result.shortEdgeIds.sort(), ["short-jumper", "short-neg", "short-pos"]);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("does not mutate load nodes or retain resistance between calls", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const reusableLoad = { id: "load-reused", type: "dcLoad", data: { watts: 120 } };
    const edges = [
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "load-reused", targetHandle: "pos" },
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "load-reused", targetHandle: "neg" },
    ];

    // Execute
    const first = solveDcCircuit([source, reusableLoad], edges);
    reusableLoad.data.watts = 0;
    const second = solveDcCircuit([source, reusableLoad], edges);

    // Assert
    assert.equal(first.loadAmps["load-reused"], 10);
    assert.equal(second.loadAmps["load-reused"], 0);
    assert.equal(second.loadVolts["load-reused"], 0);
    assert.equal("_R" in reusableLoad, false);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("conserves current across a source and parallel loads", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const load = { id: "load-1", type: "dcLoad", data: { watts: 120 } };
    const load2 = { id: "load-2", type: "dcLoad", data: { watts: 60 } };
    const edges = [
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "load-1", targetHandle: "pos" },
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "load-1", targetHandle: "neg" },
      { id: "e3", source: "src-1", sourceHandle: "pos", target: "load-2", targetHandle: "pos" },
      { id: "e4", source: "src-1", sourceHandle: "neg", target: "load-2", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source, load, load2], edges);

    // Assert
    assert.equal(result.sourceAmps["src-1"], result.loadAmps["load-1"] + result.loadAmps["load-2"]);
    assert.equal(result.edgeAmps["e1"], 10);
    assert.equal(result.edgeAmps["e3"], 5);
    assert.equal(result.edgeAmps["e2"], 10);
    assert.equal(result.edgeAmps["e4"], 5);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("reports current on parallel return wires instead of leaving one at 0A", () => {
    // Setup
    const source = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const source2 = { id: "src-2", type: "dcSource", data: { volts: 12 } };
    const load = { id: "load-1", type: "dcLoad", data: { watts: 120 } };
    const edges = [
      { id: "pos-1", source: "src-1", sourceHandle: "pos", target: "load-1", targetHandle: "pos" },
      { id: "pos-2", source: "src-2", sourceHandle: "pos", target: "load-1", targetHandle: "pos" },
      { id: "neg-1", source: "src-1", sourceHandle: "neg", target: "load-1", targetHandle: "neg" },
      { id: "neg-2", source: "src-2", sourceHandle: "neg", target: "load-1", targetHandle: "neg" },
      { id: "src-pos", source: "src-1", sourceHandle: "pos", target: "src-2", targetHandle: "pos" },
      { id: "src-neg", source: "src-1", sourceHandle: "neg", target: "src-2", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source, source2, load], edges);

    // Assert
    assert.equal(result.loadAmps["load-1"], 10);
    assert.ok(result.edgeAmps["neg-1"] > 0);
    assert.ok(result.edgeAmps["neg-2"] > 0);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("surges current (20A / 480W) when a 24V source feeds a 12V 120W rated load", () => {
    // Setup
    const source24 = { id: "src-24", type: "dcSource", data: { volts: 24 } };
    const load12 = { id: "load-12", type: "dcLoad", data: { nominalVolts: 12, watts: 120 } };
    const edges = [
      { id: "e1", source: "src-24", sourceHandle: "pos", target: "load-12", targetHandle: "pos" },
      { id: "e2", source: "src-24", sourceHandle: "neg", target: "load-12", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source24, load12], edges);

    // Assert
    assert.equal(result.loadVolts["load-12"], 24);
    assert.equal(result.loadAmps["load-12"], 20);
    assert.equal(result.sourceAmps["src-24"], 20);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("opens the circuit (0A) once a load has burned out", () => {
    // Setup
    const source24 = { id: "src-24", type: "dcSource", data: { volts: 24 } };
    const burnedLoad = {
      id: "load-burned",
      type: "dcLoad",
      data: { nominalVolts: 12, watts: 120, burned: true },
    };
    const edges = [
      { id: "e1", source: "src-24", sourceHandle: "pos", target: "load-burned", targetHandle: "pos" },
      { id: "e2", source: "src-24", sourceHandle: "neg", target: "load-burned", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([source24, burnedLoad], edges);

    // Assert
    assert.equal(result.loadAmps["load-burned"], 0);
    assert.equal(result.sourceAmps["src-24"], 0);
    assert.equal(result.edgeAmps["e1"], 0);

    // Teardown
    // Pure solver call; no external state to clean up
  });
});

describe("Sprint 2 (T-2.4): Iterative Newton-Raphson Solver & Non-Linear Loads (Story 2.2)", () => {
  it("solves a ConstantPower load in parallel across 12V", () => {
    // Setup
    const src12 = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const pLoad = {
      id: "pload-1",
      type: "dcLoad",
      data: { mode: LoadMode.ConstantPower, targetWatts: 120, minVolts: 8 },
    };
    const edges = [
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "pload-1", targetHandle: "pos" },
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "pload-1", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([src12, pLoad], edges);

    // Assert
    assert.equal(result.loadVolts["pload-1"], 12);
    assert.equal(result.loadAmps["pload-1"], 10);
    assert.equal(result.sourceAmps["src-1"], 10);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("halves ConstantPower load current when source increases to 24V", () => {
    // Setup
    const src24 = { id: "src-1", type: "dcSource", data: { volts: 24 } };
    const pLoad = {
      id: "pload-1",
      type: "dcLoad",
      data: { mode: LoadMode.ConstantPower, targetWatts: 120, minVolts: 8 },
    };
    const edges = [
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "pload-1", targetHandle: "pos" },
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "pload-1", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([src24, pLoad], edges);

    // Assert
    assert.equal(result.loadVolts["pload-1"], 24);
    assert.equal(result.loadAmps["pload-1"], 5);
    assert.equal(result.sourceAmps["src-1"], 5);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("solves a ConstantCurrent load across 12V", () => {
    // Setup
    const src12 = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const iLoad = {
      id: "iload-1",
      type: "dcLoad",
      data: { mode: LoadMode.ConstantCurrent, targetAmps: 2.5 },
    };
    const edges = [
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "iload-1", targetHandle: "pos" },
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "iload-1", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([src12, iLoad], edges);

    // Assert
    assert.equal(result.loadVolts["iload-1"], 12);
    assert.equal(result.loadAmps["iload-1"], 2.5);
    assert.equal(result.sourceAmps["src-1"], 2.5);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("maintains fixed ConstantCurrent draw when source increases to 24V", () => {
    // Setup
    const src24 = { id: "src-1", type: "dcSource", data: { volts: 24 } };
    const iLoad = {
      id: "iload-1",
      type: "dcLoad",
      data: { mode: LoadMode.ConstantCurrent, targetAmps: 2.5 },
    };
    const edges = [
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "iload-1", targetHandle: "pos" },
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "iload-1", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([src24, iLoad], edges);

    // Assert
    assert.equal(result.loadVolts["iload-1"], 24);
    assert.equal(result.loadAmps["iload-1"], 2.5);
    assert.equal(result.sourceAmps["src-1"], 2.5);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("solves a series circuit with a ConstantResistance dropper and a ConstantPower load", () => {
    // 24V source -> 2 ohm resistor in series with 64W ConstantPower load
    // KVL: 24 - 2*I - (64/I) = 0  =>  2*I^2 - 24*I + 64 = 0  =>  I^2 - 12*I + 32 = 0
    // Two roots: I = 4A (V_load = 16V, stable high-voltage root) and I = 8A (V_load = 8V, unstable collapse root)
    // Newton-Raphson initialized near source voltage converges to the physical stable operating point:
    // I = 4A, V_resistor = 8V, V_pload = 16V

    // Setup
    const src24 = { id: "src-24", type: "dcSource", data: { volts: 24 } };
    const rSeries = {
      id: "r-series",
      type: "dcLoad",
      data: { mode: LoadMode.ConstantResistance, ohms: 2 },
    };
    const pSeries = {
      id: "p-series",
      type: "dcLoad",
      data: { mode: LoadMode.ConstantPower, targetWatts: 64, minVolts: 5 },
    };
    const edges = [
      { id: "e1", source: "src-24", sourceHandle: "pos", target: "r-series", targetHandle: "pos" },
      { id: "e2", source: "r-series", sourceHandle: "neg", target: "p-series", targetHandle: "pos" },
      { id: "e3", source: "p-series", sourceHandle: "neg", target: "src-24", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([src24, rSeries, pSeries], edges);

    // Assert
    assert.equal(result.loadVolts["r-series"], 8);
    assert.equal(result.loadAmps["r-series"], 4);
    assert.equal(result.loadVolts["p-series"], 16);
    assert.equal(result.loadAmps["p-series"], 4);
    assert.equal(result.sourceAmps["src-24"], 4);
    assert.equal(result.edgeAmps["e2"], 4);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("solves a series circuit with a ConstantResistance load and a ConstantCurrent load", () => {
    // 24V source -> 3 ohm resistor in series with 2A ConstantCurrent load
    // Loop current is fixed at 2A -> V_resistor = 2A * 3 ohm = 6V -> V_iload = 24V - 6V = 18V

    // Setup
    const src24 = { id: "src-24", type: "dcSource", data: { volts: 24 } };
    const rSeries = {
      id: "r-series",
      type: "dcLoad",
      data: { mode: LoadMode.ConstantResistance, ohms: 3 },
    };
    const iSeries = {
      id: "i-series",
      type: "dcLoad",
      data: { mode: LoadMode.ConstantCurrent, targetAmps: 2 },
    };
    const edges = [
      { id: "e1", source: "src-24", sourceHandle: "pos", target: "r-series", targetHandle: "pos" },
      { id: "e2", source: "r-series", sourceHandle: "neg", target: "i-series", targetHandle: "pos" },
      { id: "e3", source: "i-series", sourceHandle: "neg", target: "src-24", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([src24, rSeries, iSeries], edges);

    // Assert
    assert.equal(result.loadVolts["r-series"], 6);
    assert.equal(result.loadAmps["r-series"], 2);
    assert.equal(result.loadVolts["i-series"], 18);
    assert.equal(result.loadAmps["i-series"], 2);
    assert.equal(result.sourceAmps["src-24"], 2);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("solves mixed parallel & series branches combining ConstantResistance, ConstantPower, and ConstantCurrent loads", () => {
    // 24V bus feeding:
    // Branch 1 (parallel across 24V): ConstantPower 96W -> 4A at 24V
    // Branch 2 (parallel across 24V): ConstantCurrent 3A -> 3A at 24V
    // Branch 3 (series pair across 24V): 4 ohm resistor + 2A ConstantCurrent -> 2A (8V across R, 16V across I)
    // Total source current = 4A + 3A + 2A = 9A

    // Setup
    const src24 = { id: "src-24", type: "dcSource", data: { volts: 24 } };
    const pBranch = {
      id: "p-branch",
      type: "dcLoad",
      data: { mode: LoadMode.ConstantPower, targetWatts: 96, minVolts: 8 },
    };
    const iBranch = {
      id: "i-branch",
      type: "dcLoad",
      data: { mode: LoadMode.ConstantCurrent, targetAmps: 3 },
    };
    const rSeries = {
      id: "r-series",
      type: "dcLoad",
      data: { mode: LoadMode.ConstantResistance, ohms: 4 },
    };
    const iSeries = {
      id: "i-series",
      type: "dcLoad",
      data: { mode: LoadMode.ConstantCurrent, targetAmps: 2 },
    };

    const edges = [
      { id: "e1", source: "src-24", sourceHandle: "pos", target: "p-branch", targetHandle: "pos" },
      { id: "e2", source: "src-24", sourceHandle: "neg", target: "p-branch", targetHandle: "neg" },
      { id: "e3", source: "src-24", sourceHandle: "pos", target: "i-branch", targetHandle: "pos" },
      { id: "e4", source: "src-24", sourceHandle: "neg", target: "i-branch", targetHandle: "neg" },
      { id: "e5", source: "src-24", sourceHandle: "pos", target: "r-series", targetHandle: "pos" },
      { id: "e6", source: "r-series", sourceHandle: "neg", target: "i-series", targetHandle: "pos" },
      { id: "e7", source: "i-series", sourceHandle: "neg", target: "src-24", targetHandle: "neg" },
    ];

    // Execute
    const result = solveDcCircuit([src24, pBranch, iBranch, rSeries, iSeries], edges);

    // Assert
    assert.equal(result.loadAmps["p-branch"], 4);
    assert.equal(result.loadVolts["p-branch"], 24);
    assert.equal(result.loadAmps["i-branch"], 3);
    assert.equal(result.loadVolts["i-branch"], 24);
    assert.equal(result.loadAmps["r-series"], 2);
    assert.equal(result.loadVolts["r-series"], 8);
    assert.equal(result.loadAmps["i-series"], 2);
    assert.equal(result.loadVolts["i-series"], 16);
    assert.equal(result.sourceAmps["src-24"], 9);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("returns 0A and 0V when a ConstantCurrent load has only one wire connected (open circuit)", () => {
    // Setup
    const src = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const iLoad = {
      id: "iload-1",
      type: "dcLoad",
      data: { mode: LoadMode.ConstantCurrent, targetAmps: 10 },
    };
    const edges = [{ id: "e1", source: "src-1", sourceHandle: "pos", target: "iload-1", targetHandle: "pos" }];

    // Execute
    const result = solveDcCircuit([src, iLoad], edges);

    // Assert
    assert.equal(result.loadVolts["iload-1"], 0);
    assert.equal(result.loadAmps["iload-1"], 0);
    assert.equal(result.sourceAmps["src-1"], 0);
    assert.equal(result.sourceInputAmps["src-1"], 0);
    assert.equal(result.edgeAmps["e1"], 0);

    // Teardown
    // Pure solver call; no external state to clean up
  });

  it("returns 0A and 0V when a ConstantPower load has only one wire connected (prevents false overvoltage burnout)", () => {
    // Setup
    const src = { id: "src-1", type: "dcSource", data: { volts: 12 } };
    const pLoad = {
      id: "pload-1",
      type: "dcLoad",
      data: { mode: LoadMode.ConstantPower, targetWatts: 120, nominalVolts: 12 },
    };
    const edges = [{ id: "e1", source: "src-1", sourceHandle: "pos", target: "pload-1", targetHandle: "pos" }];

    // Execute
    const result = solveDcCircuit([src, pLoad], edges);

    // Assert
    assert.equal(result.loadVolts["pload-1"], 0);
    assert.equal(result.loadAmps["pload-1"], 0);
    assert.equal(result.sourceAmps["src-1"], 0);
    assert.equal(result.edgeAmps["e1"], 0);

    // Teardown
    // Pure solver call; no external state to clean up
  });
});

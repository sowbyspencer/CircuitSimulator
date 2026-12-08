import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createPaletteNode, deleteNodeAndEdges, switchLoadMode, updateNodeData } from "./appActions.js";
import { LoadMode } from "./engine/load.js";

describe("Canvas component actions", () => {
  it("creates a dcSource node with its documented default voltage", () => {
    // Setup
    const type = "dcSource";
    const id = "src-1";
    const position = { x: 10, y: 20 };

    // Execute
    const sourceNode = createPaletteNode(type, id, position);

    // Assert
    assert.deepEqual(sourceNode, {
      id: "src-1",
      type: "dcSource",
      position: { x: 10, y: 20 },
      data: { volts: 12 },
    });

    // Teardown
    // Pure factory function; no external state to clean up
  });

  it("creates a dcLoad node with its documented default regulation mode and ratings", () => {
    // Setup
    const type = "dcLoad";
    const id = "load-1";
    const position = { x: 30, y: 40 };

    // Execute
    const loadNode = createPaletteNode(type, id, position);

    // Assert
    assert.deepEqual(loadNode, {
      id: "load-1",
      type: "dcLoad",
      position: { x: 30, y: 40 },
      data: {
        mode: LoadMode.ConstantResistance,
        ohms: 1.2,
        targetWatts: 120,
        targetAmps: 10,
        nominalVolts: 12,
      },
    });

    // Teardown
    // Pure factory function; no external state to clean up
  });

  it("switches load regulation mode to ConstantPower while populating default targetWatts and preserving ohms", () => {
    // Setup
    const initial = {
      mode: LoadMode.ConstantResistance,
      ohms: 1.2,
    };

    // Execute
    const result = switchLoadMode(initial, LoadMode.ConstantPower);

    // Assert
    assert.equal(result.mode, LoadMode.ConstantPower);
    assert.equal(result.targetWatts, 120);
    assert.equal(result.ohms, 1.2);

    // Teardown
    // Pure state transition; no external state to clean up
  });

  it("switches load regulation mode to ConstantCurrent while populating default targetAmps and preserving targetWatts", () => {
    // Setup
    const initial = {
      mode: LoadMode.ConstantPower,
      ohms: 1.2,
      targetWatts: 120,
    };

    // Execute
    const result = switchLoadMode(initial, LoadMode.ConstantCurrent);

    // Assert
    assert.equal(result.mode, LoadMode.ConstantCurrent);
    assert.equal(result.targetAmps, 10);
    assert.equal(result.targetWatts, 120);

    // Teardown
    // Pure state transition; no external state to clean up
  });

  it("switches load regulation mode back to ConstantResistance while preserving custom ohms", () => {
    // Setup
    const initial = {
      mode: LoadMode.ConstantCurrent,
      ohms: 25,
      targetWatts: 120,
      targetAmps: 10,
    };

    // Execute
    const result = switchLoadMode(initial, LoadMode.ConstantResistance);

    // Assert
    assert.equal(result.mode, LoadMode.ConstantResistance);
    assert.equal(result.ohms, 25);

    // Teardown
    // Pure state transition; no external state to clean up
  });

  it("updates only the selected node data", () => {
    // Setup
    const nodes = [
      { id: "src-1", type: "dcSource", data: { volts: 12 } },
      { id: "load-1", type: "dcLoad", data: { mode: LoadMode.ConstantResistance, ohms: 1.2 } },
    ];
    const patch = { ohms: 24 };

    // Execute
    const updated = updateNodeData(nodes, "load-1", patch);

    // Assert
    assert.deepEqual(updated[0], nodes[0]);
    assert.deepEqual(updated[1].data, { mode: LoadMode.ConstantResistance, ohms: 24 });
    assert.deepEqual(nodes[1].data, { mode: LoadMode.ConstantResistance, ohms: 1.2 });

    // Teardown
    // Pure immutable update; no external state to clean up
  });

  it("deletes a node and all wires connected to it", () => {
    // Setup
    const nodes = [
      { id: "src-1", type: "dcSource" },
      { id: "load-1", type: "dcLoad" },
      { id: "load-2", type: "dcLoad" },
    ];
    const edges = [
      { id: "e1", source: "src-1", target: "load-1" },
      { id: "e2", source: "load-1", target: "load-2" },
      { id: "e3", source: "src-1", target: "load-2" },
    ];

    // Execute
    const result = deleteNodeAndEdges(nodes, edges, "load-1");

    // Assert
    assert.deepEqual(result, {
      nodes: [nodes[0], nodes[2]],
      edges: [edges[2]],
    });

    // Teardown
    // Pure immutable deletion; no external state to clean up
  });
});

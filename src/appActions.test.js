import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createPaletteNode, deleteNodeAndEdges, switchLoadMode, updateNodeData } from "./appActions.js";
import { LoadMode } from "./engine/load.js";

describe("Canvas component actions", () => {
  it("creates source and generic load nodes with their documented defaults", () => {
    assert.deepEqual(createPaletteNode("dcSource", "src-1", { x: 10, y: 20 }), {
      id: "src-1",
      type: "dcSource",
      position: { x: 10, y: 20 },
      data: { volts: 12 },
    });
    assert.deepEqual(createPaletteNode("dcLoad", "load-1", { x: 30, y: 40 }), {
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
  });

  it("switches load regulation modes between Ohms, Watts, and Amps while preserving valid defaults", () => {
    const initial = {
      mode: LoadMode.ConstantResistance,
      ohms: 1.2,
    };

    const asPower = switchLoadMode(initial, LoadMode.ConstantPower);
    assert.equal(asPower.mode, LoadMode.ConstantPower);
    assert.equal(asPower.targetWatts, 120);
    assert.equal(asPower.ohms, 1.2);

    const asCurrent = switchLoadMode(asPower, LoadMode.ConstantCurrent);
    assert.equal(asCurrent.mode, LoadMode.ConstantCurrent);
    assert.equal(asCurrent.targetAmps, 10);
    assert.equal(asCurrent.targetWatts, 120);

    const backToResistance = switchLoadMode({ ...asCurrent, ohms: 25 }, LoadMode.ConstantResistance);
    assert.equal(backToResistance.mode, LoadMode.ConstantResistance);
    assert.equal(backToResistance.ohms, 25);
  });

  it("updates only the selected node data", () => {
    const nodes = [
      { id: "src-1", type: "dcSource", data: { volts: 12 } },
      { id: "load-1", type: "dcLoad", data: { mode: LoadMode.ConstantResistance, ohms: 1.2 } },
    ];
    const updated = updateNodeData(nodes, "load-1", { ohms: 24 });

    assert.deepEqual(updated[0], nodes[0]);
    assert.deepEqual(updated[1].data, { mode: LoadMode.ConstantResistance, ohms: 24 });
    assert.deepEqual(nodes[1].data, { mode: LoadMode.ConstantResistance, ohms: 1.2 });
  });

  it("deletes a node and all wires connected to it", () => {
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

    assert.deepEqual(deleteNodeAndEdges(nodes, edges, "load-1"), {
      nodes: [nodes[0], nodes[2]],
      edges: [edges[2]],
    });
  });
});

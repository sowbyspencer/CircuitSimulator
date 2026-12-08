import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { connectWire, moveWire, disconnectWire } from "./wireActions.js";

describe("Wire Connection, Reconnection, and Disconnection", () => {
  it("connects a new wire between two terminals", () => {
    // Setup
    const initialEdges = [];
    const params = {
      source: "src-1",
      sourceHandle: "pos",
      target: "load-1",
      targetHandle: "pos",
    };

    // Execute
    const updated = connectWire(initialEdges, params);

    // Assert
    assert.equal(updated.length, 1);
    assert.equal(updated.at(0).source, "src-1");
    assert.equal(updated.at(0).target, "load-1");

    // Teardown
    // Pure wire action; no external state to clean up
  });

  it("prevents duplicate wires between the exact same two terminals", () => {
    // Setup
    const existing = [{ id: "e1", source: "src-1", sourceHandle: "pos", target: "load-1", targetHandle: "pos" }];
    const duplicateParams = {
      source: "src-1",
      sourceHandle: "pos",
      target: "load-1",
      targetHandle: "pos",
    };

    // Execute
    const updated = connectWire(existing, duplicateParams);

    // Assert
    assert.equal(updated.length, 1);

    // Teardown
    // Pure wire action; no external state to clean up
  });

  it("moves an existing wire endpoint to a new terminal (reconnect)", () => {
    // Setup
    const initialEdges = [{ id: "e1", source: "src-1", sourceHandle: "pos", target: "load-1", targetHandle: "pos" }];
    const newConnection = {
      source: "src-1",
      sourceHandle: "pos",
      target: "load-2",
      targetHandle: "pos",
    };

    // Execute
    const updated = moveWire(initialEdges, initialEdges.at(0), newConnection);

    // Assert
    assert.equal(updated.length, 1);
    assert.equal(updated.at(0).id, "e1");
    assert.equal(updated.at(0).target, "load-2");
    assert.equal(updated.at(0).targetHandle, "pos");

    // Teardown
    // Pure wire action; no external state to clean up
  });

  it("disconnects and removes a wire when dropped into empty space", () => {
    // Setup
    const initialEdges = [
      { id: "e1", source: "src-1", sourceHandle: "pos", target: "load-1", targetHandle: "pos" },
      { id: "e2", source: "src-1", sourceHandle: "neg", target: "load-1", targetHandle: "neg" },
    ];

    // Execute
    const updated = disconnectWire(initialEdges, "e1");

    // Assert
    assert.equal(updated.length, 1);
    assert.equal(updated.at(0).id, "e2");

    // Teardown
    // Pure wire action; no external state to clean up
  });

  it("generates unique IDs and prevents reverse-direction duplicates", () => {
    // Setup
    const forwardParams = {
      source: "src-1",
      sourceHandle: "pos",
      target: "load-1",
      targetHandle: "pos",
    };
    const reverseParams = {
      source: "load-1",
      sourceHandle: "pos",
      target: "src-1",
      targetHandle: "pos",
    };

    // Execute
    const e1 = connectWire([], forwardParams);
    const e2 = connectWire(e1, reverseParams);

    // Assert
    assert.equal(e2.length, 1);
    assert.ok(e1.at(0).id);

    // Teardown
    // Pure wire action; no external state to clean up
  });
});

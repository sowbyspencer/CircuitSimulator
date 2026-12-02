import { LoadMode } from "./engine/load.js";

export function createPaletteNode(type, id, position) {
  return {
    id,
    type,
    position,
    data:
      type === "dcSource"
        ? { volts: 12 }
        : {
            mode: LoadMode.ConstantResistance,
            ohms: 1.2,
            targetWatts: 120,
            targetAmps: 10,
            nominalVolts: 12,
          },
  };
}

export function switchLoadMode(data, nextMode) {
  return {
    ...data,
    mode: nextMode,
    ohms: typeof data.ohms === "number" && data.ohms > 0 ? data.ohms : 1.2,
    targetWatts: typeof data.targetWatts === "number" && data.targetWatts > 0 ? data.targetWatts : 120,
    targetAmps: typeof data.targetAmps === "number" && data.targetAmps > 0 ? data.targetAmps : 10,
  };
}

export function updateNodeData(nodes, nodeId, patch) {
  return nodes.map((node) => (node.id === nodeId ? { ...node, data: { ...node.data, ...patch } } : node));
}

export function deleteNodeAndEdges(nodes, edges, nodeId) {
  return {
    nodes: nodes.filter((node) => node.id !== nodeId),
    edges: edges.filter((edge) => edge.source !== nodeId && edge.target !== nodeId),
  };
}

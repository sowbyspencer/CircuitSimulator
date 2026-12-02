import { Load, LoadMode } from "./load.js";

function createLoadModel(load, p, n, sourceNets, idealVolts) {
  const data = load.data || {};
  if (data.burned || p === n) return null;

  const mode = data.mode ?? LoadMode.ConstantResistance;

  if (mode === LoadMode.ConstantPower) {
    const watts = data.targetWatts ?? data.watts ?? 0;
    if (0 >= watts) return null;
    const minVolts = typeof data.minVolts === "number" && data.minVolts >= 0 ? data.minVolts : 0;
    return Load.constantPower(watts, minVolts);
  }

  if (mode === LoadMode.ConstantCurrent) {
    const amps = data.targetAmps ?? data.amps ?? 0;
    if (0 >= amps) return null;
    return Load.constantCurrent(amps);
  }

  if (typeof data.ohms === "number" && data.ohms > 0) {
    return Load.fromOhms(data.ohms);
  }

  const watts = data.watts ?? 0;
  if (0 >= watts) return null;

  const hasExplicitNominal = typeof data.nominalVolts === "number" && data.nominalVolts > 0;
  const directBusVolts = sourceNets.has(p) && sourceNets.has(n) ? Math.abs(idealVolts.get(p) - idealVolts.get(n)) : 0;
  const vRef = hasExplicitNominal ? data.nominalVolts : directBusVolts > 0 ? directBusVolts : 12;
  return Load.fromRatedWatts(watts, vRef);
}

function solveLinearSystem(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b.at(i)]);

  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(M.at(row).at(col)) > Math.abs(M.at(pivot).at(col))) {
        pivot = row;
      }
    }
    if (Math.abs(M.at(pivot).at(col)) < 1e-12) continue;
    [M[col], M[pivot]] = [M[pivot], M[col]];

    const div = M.at(col).at(col);
    for (let j = col; j <= n; j++) M[col][j] /= div;

    for (let row = 0; row < n; row++) {
      if (row !== col) {
        const factor = M.at(row).at(col);
        for (let j = col; j <= n; j++) {
          M[row][j] -= factor * M.at(col).at(j);
        }
      }
    }
  }
  return M.map((row) => row.at(n));
}

function findClosedLoopLoads(netCount, sources, loads, handleToNet) {
  // Build undirected multigraph of electrical nets connected by sources and loads.
  // Any load edge that is a bridge (cut-edge) cannot be part of a closed current loop.
  const netAdj = Array.from({ length: netCount }, () => []);
  let branchId = 0;

  for (const src of sources) {
    const u = handleToNet.get(`${src.id}:pos`);
    const v = handleToNet.get(`${src.id}:neg`);
    if (u === v) continue;
    const id = branchId++;
    netAdj[u].push({ to: v, branchId: id });
    netAdj[v].push({ to: u, branchId: id });
  }

  const loadBranches = [];
  for (const load of loads) {
    const u = handleToNet.get(`${load.id}:pos`);
    const v = handleToNet.get(`${load.id}:neg`);
    if (u === v) continue;
    const id = branchId++;
    netAdj[u].push({ to: v, branchId: id });
    netAdj[v].push({ to: u, branchId: id });
    loadBranches.push({ loadId: load.id, branchId: id });
  }

  // Tarjan's bridge-finding algorithm on the net multigraph
  const tin = Array(netCount).fill(-1);
  const low = Array(netCount).fill(-1);
  const bridges = new Set();
  let timer = 0;

  function dfs(u, parentBranchId) {
    tin[u] = low[u] = timer++;
    for (const { to, branchId: bId } of netAdj[u]) {
      if (bId === parentBranchId) continue;
      if (tin[to] !== -1) {
        low[u] = Math.min(low[u], tin[to]);
      } else {
        dfs(to, bId);
        low[u] = Math.min(low[u], low[to]);
        if (low[to] > tin[u]) {
          bridges.add(bId);
        }
      }
    }
  }

  for (let i = 0; netCount > i; i++) {
    if (tin[i] === -1) dfs(i, -1);
  }

  const activeLoadIds = new Set();
  for (const { loadId, branchId: bId } of loadBranches) {
    if (!bridges.has(bId)) {
      activeLoadIds.add(loadId);
    }
  }
  return activeLoadIds;
}

function solveSingleDcCircuit(nodes, edges) {
  const loadAmps = {};
  const loadVolts = {};
  const sourceAmps = {};
  const sourceInputAmps = {};
  const edgeAmps = {};
  const edgeSignedAmps = {};
  const shortNets = new Set();

  for (const edge of edges) {
    edgeAmps[edge.id] = 0;
    edgeSignedAmps[edge.id] = 0;
  }

  const sources = nodes.filter((n) => n.type === "dcSource");
  const loads = nodes.filter((n) => n.type === "dcLoad");

  for (const s of sources) {
    sourceAmps[s.id] = 0;
    sourceInputAmps[s.id] = 0;
  }
  for (const l of loads) {
    loadAmps[l.id] = 0;
    loadVolts[l.id] = 0;
  }

  // 1. Group connected terminal handles into electrical Nets
  const adj = new Map();
  const allHandles = new Set();
  for (const n of nodes) {
    allHandles.add(`${n.id}:pos`);
    allHandles.add(`${n.id}:neg`);
  }
  for (const h of allHandles) adj.set(h, []);
  for (const e of edges) {
    const a = `${e.source}:${e.sourceHandle}`;
    const b = `${e.target}:${e.targetHandle}`;
    if (!adj.has(a)) adj.set(a, []);
    if (!adj.has(b)) adj.set(b, []);
    adj.get(a).push({ to: b, edgeId: e.id });
    adj.get(b).push({ to: a, edgeId: e.id });
  }

  const handleToNet = new Map();
  let netCount = 0;
  for (const h of allHandles) {
    if (handleToNet.has(h)) continue;
    const netId = netCount++;
    const queue = [h];
    handleToNet.set(h, netId);
    while (queue.length > 0) {
      const curr = queue.shift();
      for (const { to } of adj.get(curr) || []) {
        if (!handleToNet.has(to)) {
          handleToNet.set(to, netId);
          queue.push(to);
        }
      }
    }
  }

  // 2. Check ideal source voltage consistency & detect dead shorts
  const idealVolts = new Map();
  const sourceNets = new Set();
  let hasShortCircuit = false;

  for (const s of sources) {
    const negNet = handleToNet.get(`${s.id}:neg`);
    if (idealVolts.has(negNet)) continue;

    idealVolts.set(negNet, 0);
    sourceNets.add(negNet);
    const queue = [negNet];

    while (queue.length > 0) {
      const currNet = queue.shift();
      const v = idealVolts.get(currNet);

      for (const src of sources) {
        const sNeg = handleToNet.get(`${src.id}:neg`);
        const sPos = handleToNet.get(`${src.id}:pos`);
        const step = src.data.volts || 0;

        if (sNeg === sPos && step > 0) {
          hasShortCircuit = true;
          shortNets.add(sNeg);
        }

        if (sNeg === currNet) {
          const expectedPos = v + step;
          if (!idealVolts.has(sPos)) {
            idealVolts.set(sPos, expectedPos);
            sourceNets.add(sPos);
            queue.push(sPos);
          } else if (Math.abs(idealVolts.get(sPos) - expectedPos) > 1e-6) {
            hasShortCircuit = true;
            shortNets.add(currNet);
            shortNets.add(sNeg);
            shortNets.add(sPos);
          }
        }
        if (sPos === currNet) {
          const expectedNeg = v - step;
          if (!idealVolts.has(sNeg)) {
            idealVolts.set(sNeg, expectedNeg);
            sourceNets.add(sNeg);
            queue.push(sNeg);
          } else if (Math.abs(idealVolts.get(sNeg) - expectedNeg) > 1e-6) {
            hasShortCircuit = true;
            shortNets.add(currNet);
            shortNets.add(sNeg);
            shortNets.add(sPos);
          }
        }
      }
    }
  }

  if (hasShortCircuit) {
    const shortEdgeIds = edges
      .filter((edge) => {
        const sourceNet = handleToNet.get(`${edge.source}:${edge.sourceHandle}`);
        const targetNet = handleToNet.get(`${edge.target}:${edge.targetHandle}`);
        return shortNets.has(sourceNet) || shortNets.has(targetNet);
      })
      .map((edge) => edge.id);

    return {
      loadAmps,
      loadVolts,
      sourceAmps,
      sourceInputAmps,
      edgeAmps,
      edgeSignedAmps,
      shortEdgeIds,
      hasShortCircuit: true,
    };
  }

  // 3. Build domain Load models (only for loads in closed loops) & initialize node voltages
  const activeLoadIds = findClosedLoopLoads(netCount, sources, loads, handleToNet);
  const loadModels = new Map();
  for (const load of loads) {
    if (!activeLoadIds.has(load.id)) continue;
    const p = handleToNet.get(`${load.id}:pos`);
    const n = handleToNet.get(`${load.id}:neg`);
    const model = createLoadModel(load, p, n, sourceNets, idealVolts);
    if (model) loadModels.set(load.id, model);
  }

  let maxIdealV = 0;
  for (const v of idealVolts.values()) {
    if (Math.abs(v) > maxIdealV) maxIdealV = Math.abs(v);
  }
  const initialFloatingV = maxIdealV > 0 ? maxIdealV * 0.5 : 0;

  let netV = Array.from({ length: netCount }, (_, netId) => (idealVolts.has(netId) ? idealVolts.get(netId) : initialFloatingV));

  const size = netCount + sources.length;
  let finalSolution = Array(size).fill(0);

  // 4. Iterative Newton-Raphson MNA Solver Loop
  for (let iter = 0; 100 > iter; iter++) {
    const G = Array.from({ length: size }, () => Array(size).fill(0));
    const I = Array(size).fill(0);

    for (let i = 0; netCount > i; i++) G[i][i] += 1e-9;

    sources.forEach((src, idx) => {
      const p = handleToNet.get(`${src.id}:pos`);
      const n = handleToNet.get(`${src.id}:neg`);
      const vIdx = netCount + idx;

      G[p][vIdx] += 1;
      G[n][vIdx] -= 1;
      G[vIdx][p] += 1;
      G[vIdx][n] -= 1;
      G[vIdx][vIdx] -= 1e-6;
      I[vIdx] = src.data.volts || 0;
    });

    for (const load of loads) {
      const model = loadModels.get(load.id);
      if (!model) continue;

      const p = handleToNet.get(`${load.id}:pos`);
      const n = handleToNet.get(`${load.id}:neg`);
      const { gEq, iEq } = model.stamp(netV.at(p) - netV.at(n));

      G[p][p] += gEq;
      G[n][n] += gEq;
      G[p][n] -= gEq;
      G[n][p] -= gEq;
      I[p] -= iEq;
      I[n] += iEq;
    }

    const candidate = solveLinearSystem(G, I);
    finalSolution = candidate;

    let maxDeltaV = 0;
    const nextNetV = netV.map((vOld, idx) => {
      const rawDelta = candidate.at(idx) - vOld;
      if (Math.abs(rawDelta) > maxDeltaV) maxDeltaV = Math.abs(rawDelta);
      const dampedDelta = Math.max(-5, Math.min(5, rawDelta));
      return vOld + dampedDelta;
    });

    const kclResidual = Array(netCount).fill(0);
    for (const load of loads) {
      const model = loadModels.get(load.id);
      if (!model) continue;

      const p = handleToNet.get(`${load.id}:pos`);
      const n = handleToNet.get(`${load.id}:neg`);
      const vDiff = nextNetV.at(p) - nextNetV.at(n);
      const { gEq, iEq } = model.stamp(vDiff);
      const actualCurrent = gEq * vDiff + iEq;

      kclResidual[p] += actualCurrent;
      kclResidual[n] -= actualCurrent;
    }

    let maxKclError = 0;
    for (let netId = 0; netCount > netId; netId++) {
      if (sourceNets.has(netId)) continue;
      if (Math.abs(kclResidual[netId]) > maxKclError) {
        maxKclError = Math.abs(kclResidual[netId]);
      }
    }

    netV = nextNetV;
    if (1e-6 >= maxDeltaV && 1e-9 >= maxKclError) break;
  }

  // Extract Load Volts/Amps, Source Amps, and Signed Handle Currents
  const handleCurrent = new Map();
  for (const h of allHandles) handleCurrent.set(h, 0);

  sources.forEach((src, idx) => {
    const signedOutput = Math.round(-finalSolution.at(netCount + idx) * 1000) / 1000;
    sourceAmps[src.id] = Math.max(0, signedOutput);
    sourceInputAmps[src.id] = Math.max(0, -signedOutput);
    handleCurrent.set(`${src.id}:pos`, handleCurrent.get(`${src.id}:pos`) + signedOutput);
    handleCurrent.set(`${src.id}:neg`, handleCurrent.get(`${src.id}:neg`) - signedOutput);
  });

  for (const load of loads) {
    const model = loadModels.get(load.id);
    if (!model) continue;

    const p = handleToNet.get(`${load.id}:pos`);
    const n = handleToNet.get(`${load.id}:neg`);

    const signedVDiff = netV.at(p) - netV.at(n);
    const absVDiff = Math.abs(signedVDiff);
    if (1e-4 >= absVDiff) continue;

    const { gEq, iEq } = model.stamp(signedVDiff);
    const signedAmps = Math.round((gEq * signedVDiff + iEq) * 1000) / 1000;

    loadVolts[load.id] = Math.round(absVDiff * 1000) / 1000;
    loadAmps[load.id] = Math.abs(signedAmps);

    handleCurrent.set(`${load.id}:pos`, handleCurrent.get(`${load.id}:pos`) - signedAmps);
    handleCurrent.set(`${load.id}:neg`, handleCurrent.get(`${load.id}:neg`) + signedAmps);
  }

  // 5. Solve signed & absolute wire edge currents across each Net.
  // A spanning-tree walk leaves parallel return wires at 0A. Instead, solve
  // the wire network with equal-resistance wires so parallel paths share flow.
  for (let netId = 0; netId < netCount; netId++) {
    const netHandles = [...allHandles].filter((h) => handleToNet.get(h) === netId);
    if (netHandles.length <= 1) continue;

    const netEdges = edges.filter((edge) => {
      const source = `${edge.source}:${edge.sourceHandle}`;
      const target = `${edge.target}:${edge.targetHandle}`;
      return handleToNet.get(source) === netId && handleToNet.get(target) === netId && source !== target;
    });
    if (netEdges.length === 0) continue;

    const indexByHandle = new Map(netHandles.map((handle, index) => [handle, index]));
    const ground = netHandles.length - 1;
    const reducedSize = netHandles.length - 1;
    const conductance = Array.from({ length: reducedSize }, () => Array(reducedSize).fill(0));
    const injection = Array(reducedSize).fill(0);

    for (const handle of netHandles) {
      const index = indexByHandle.get(handle);
      if (index < reducedSize) injection[index] = handleCurrent.get(handle) || 0;
    }

    for (const edge of netEdges) {
      const source = `${edge.source}:${edge.sourceHandle}`;
      const target = `${edge.target}:${edge.targetHandle}`;
      const sourceIndex = indexByHandle.get(source);
      const targetIndex = indexByHandle.get(target);
      if (sourceIndex < reducedSize) conductance[sourceIndex][sourceIndex] += 1;
      if (targetIndex < reducedSize) conductance[targetIndex][targetIndex] += 1;
      if (sourceIndex < reducedSize && targetIndex < reducedSize) {
        conductance[sourceIndex][targetIndex] -= 1;
        conductance[targetIndex][sourceIndex] -= 1;
      }
    }

    const potentials = reducedSize > 0 ? solveLinearSystem(conductance, injection) : [];
    const potentialAt = (handle) => {
      const index = indexByHandle.get(handle);
      return index === ground ? 0 : potentials[index];
    };

    for (const edge of netEdges) {
      const source = `${edge.source}:${edge.sourceHandle}`;
      const target = `${edge.target}:${edge.targetHandle}`;
      const signed = Math.round((potentialAt(source) - potentialAt(target)) * 1000) / 1000;
      edgeSignedAmps[edge.id] += signed;
      edgeAmps[edge.id] += Math.abs(signed);
    }
  }

  return {
    loadAmps,
    loadVolts,
    sourceAmps,
    sourceInputAmps,
    edgeAmps,
    edgeSignedAmps,
    shortEdgeIds: [],
    hasShortCircuit: false,
  };
}

export function solveDcCircuit(nodes, edges) {
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const componentByNodeId = new Map();
  const components = [];
  const adjacency = new Map(nodes.map((node) => [node.id, []]));

  for (const edge of edges) {
    if (!adjacency.has(edge.source) || !adjacency.has(edge.target)) continue;
    adjacency.get(edge.source).push(edge.target);
    adjacency.get(edge.target).push(edge.source);
  }

  for (const node of nodes) {
    if (componentByNodeId.has(node.id)) continue;

    const componentNodeIds = [];
    const queue = [node.id];
    componentByNodeId.set(node.id, components.length);

    while (queue.length > 0) {
      const nodeId = queue.shift();
      componentNodeIds.push(nodeId);
      for (const neighborId of adjacency.get(nodeId) || []) {
        if (!componentByNodeId.has(neighborId)) {
          componentByNodeId.set(neighborId, components.length);
          queue.push(neighborId);
        }
      }
    }

    components.push(componentNodeIds);
  }

  const result = {
    loadAmps: {},
    loadVolts: {},
    sourceAmps: {},
    sourceInputAmps: {},
    edgeAmps: {},
    edgeSignedAmps: {},
    shortEdgeIds: [],
    hasShortCircuit: false,
  };

  for (const edge of edges) {
    result.edgeAmps[edge.id] = 0;
    result.edgeSignedAmps[edge.id] = 0;
  }

  for (const componentNodeIds of components) {
    const componentNodeIdSet = new Set(componentNodeIds);
    const componentNodes = componentNodeIds.map((nodeId) => nodeById.get(nodeId));
    const componentEdges = edges.filter((edge) => componentNodeIdSet.has(edge.source) && componentNodeIdSet.has(edge.target));
    const componentResult = solveSingleDcCircuit(componentNodes, componentEdges);

    Object.assign(result.loadAmps, componentResult.loadAmps);
    Object.assign(result.loadVolts, componentResult.loadVolts);
    Object.assign(result.sourceAmps, componentResult.sourceAmps);
    Object.assign(result.sourceInputAmps, componentResult.sourceInputAmps);
    Object.assign(result.edgeAmps, componentResult.edgeAmps);
    Object.assign(result.edgeSignedAmps, componentResult.edgeSignedAmps);
    result.shortEdgeIds.push(...componentResult.shortEdgeIds);
    result.hasShortCircuit ||= componentResult.hasShortCircuit;
  }

  return result;
}

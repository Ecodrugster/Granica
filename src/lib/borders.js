/**
 * Чистые функции графа границ и игровой логики «Через границы».
 * Все экспорты строго соответствуют контракту.
 */

export function buildGraph(countries) {
  const graph = new Map();
  if (!Array.isArray(countries)) return graph;

  const known = new Set();
  for (const country of countries) {
    if (country && typeof country.cca3 === 'string') {
      known.add(country.cca3);
      graph.set(country.cca3, new Set());
    }
  }

  for (const country of countries) {
    if (!country || !known.has(country.cca3)) continue;
    const borders = Array.isArray(country.borders) ? country.borders : [];
    for (const neighbor of borders) {
      if (neighbor !== country.cca3 && known.has(neighbor)) {
        graph.get(country.cca3).add(neighbor);
        graph.get(neighbor).add(country.cca3);
      }
    }
  }

  const sortedGraph = new Map();
  for (const [code, neighbors] of graph.entries()) {
    sortedGraph.set(code, Array.from(neighbors).sort());
  }

  return sortedGraph;
}

export function shortestPath(graph, from, to) {
  if (!(graph instanceof Map) || !graph.has(from) || !graph.has(to)) {
    return null;
  }
  if (from === to) {
    return [from];
  }

  const visited = new Set([from]);
  const parent = new Map();
  const queue = [from];
  let head = 0;

  while (head < queue.length) {
    const current = queue[head++];
    const neighbors = graph.get(current) || [];

    for (const next of neighbors) {
      if (visited.has(next)) continue;
      visited.add(next);
      parent.set(next, current);

      if (next === to) {
        const path = [to];
        let step = to;
        while (step !== from) {
          step = parent.get(step);
          path.push(step);
        }
        return path.reverse();
      }

      queue.push(next);
    }
  }

  return null;
}

export function crossings(graph, from, to) {
  const path = shortestPath(graph, from, to);
  return path ? path.length - 1 : null;
}

export function withinCrossings(graph, from, k) {
  if (!(graph instanceof Map) || !graph.has(from) || k < 1) {
    return [];
  }

  const visited = new Set([from]);
  const result = [];
  const queue = [[from, 0]];
  let head = 0;

  while (head < queue.length) {
    const [current, dist] = queue[head++];
    if (dist >= k) continue;

    const neighbors = graph.get(current) || [];
    for (const next of neighbors) {
      if (visited.has(next)) continue;
      visited.add(next);
      result.push(next);
      queue.push([next, dist + 1]);
    }
  }

  return result.sort();
}

export function doublyLandlocked(countries) {
  if (!Array.isArray(countries)) return [];

  const graph = buildGraph(countries);
  const byCode = new Map();
  for (const country of countries) {
    if (country && typeof country.cca3 === 'string') {
      byCode.set(country.cca3, country);
    }
  }

  const result = [];
  for (const country of countries) {
    if (!country || country.landlocked !== true) continue;
    const neighbors = graph.get(country.cca3) || [];
    if (neighbors.length === 0) continue;

    const allNeighborsLandlocked = neighbors.every(
      (code) => byCode.get(code)?.landlocked === true
    );
    if (allNeighborsLandlocked) {
      result.push(country.cca3);
    }
  }

  return result.sort();
}

export function countryName(country) {
  if (!country) return '';
  return (
    country.translations?.rus?.common ||
    country.name?.common ||
    country.cca3 ||
    ''
  );
}

export function dailyIndex(dateISO, n) {
  if (typeof dateISO !== 'string' || !Number.isFinite(n) || n < 1) {
    return -1;
  }
  let sum = 0;
  for (let i = 0; i < dateISO.length; i++) {
    sum += dateISO.charCodeAt(i);
  }
  return sum % Math.floor(n);
}

export function scoreGame({ finished, steps, optimal, hints = 0 }) {
  if (!finished) return 0;
  const raw = 1000 - 150 * (steps - optimal) - 100 * hints;
  return Math.max(100, raw);
}

export function scoreTimedGame({
  finished,
  steps,
  optimal,
  hints = 0,
  elapsedSeconds = 0,
}) {
  if (!finished) return 0;
  const timePenalty = Math.floor(Math.max(0, elapsedSeconds) / 10) * 20;
  const raw = 1000 - 150 * (steps - optimal) - 100 * hints - timePenalty;
  return Math.max(100, raw);
}

export const initialGame = {
  from: null,
  to: null,
  path: [],
  hints: 0,
  status: 'idle',
};

export function gameReducer(state, action, graph) {
  if (!action || typeof action.type !== 'string') return state;
  if (state.status === 'won' || state.status === 'gaveup') {
    return state;
  }

  switch (action.type) {
    case 'START': {
      const { from, to } = action;
      if (
        !(graph instanceof Map) ||
        !graph.has(from) ||
        !graph.has(to) ||
        from === to
      ) {
        return state;
      }
      return {
        from,
        to,
        path: [from],
        hints: 0,
        status: 'playing',
      };
    }

    case 'MOVE': {
      if (state.status !== 'playing') return state;
      const current = state.path[state.path.length - 1];
      const neighbors = graph instanceof Map ? graph.get(current) || [] : [];
      if (!neighbors.includes(action.to)) {
        return state;
      }
      const nextPath = [...state.path, action.to];
      return {
        ...state,
        path: nextPath,
        status: action.to === state.to ? 'won' : 'playing',
      };
    }

    case 'UNDO': {
      if (state.status !== 'playing' || state.path.length <= 1) {
        return state;
      }
      return {
        ...state,
        path: state.path.slice(0, -1),
      };
    }

    case 'HINT': {
      if (state.status !== 'playing') return state;
      return {
        ...state,
        hints: state.hints + 1,
      };
    }

    case 'GIVE_UP': {
      if (state.status !== 'playing') return state;
      return {
        ...state,
        status: 'gaveup',
      };
    }

    default:
      return state;
  }
}

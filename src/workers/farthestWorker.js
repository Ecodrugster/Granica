import { buildGraph, shortestPath } from '../lib/borders.js';

self.onmessage = (event) => {
  const { countries } = event.data || {};
  if (!Array.isArray(countries)) {
    self.postMessage({ error: 'Invalid countries array' });
    return;
  }

  const startedAt = performance.now();
  const graph = buildGraph(countries);
  const codes = Array.from(graph.keys()).sort();

  let bestDistance = -1;
  let bestFrom = null;
  let bestTo = null;

  for (const start of codes) {
    const visited = new Set([start]);
    const queue = [[start, 0]];
    let head = 0;

    while (head < queue.length) {
      const [current, dist] = queue[head++];
      if (
        dist > bestDistance ||
        (dist === bestDistance &&
          (bestFrom === null ||
            start < bestFrom ||
            (start === bestFrom && current < bestTo)))
      ) {
        bestDistance = dist;
        bestFrom = start;
        bestTo = current;
      }

      const neighbors = graph.get(current) || [];
      for (const next of neighbors) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push([next, dist + 1]);
        }
      }
    }
  }

  const path =
    bestFrom && bestTo ? shortestPath(graph, bestFrom, bestTo) : [];

  self.postMessage({
    from: bestFrom,
    to: bestTo,
    distance: bestDistance,
    path,
    durationMs: Math.round(performance.now() - startedAt),
  });
};

import { describe, expect, it } from 'vitest';
import miniCountries from './fixtures/mini.json';
import {
  buildGraph,
  shortestPath,
  crossings,
  withinCrossings,
  doublyLandlocked,
  countryName,
  dailyIndex,
  scoreGame,
  scoreTimedGame,
  initialGame,
  gameReducer,
} from './borders.js';

describe('buildGraph', () => {
  it('builds a symmetric graph with sorted neighbors and ignores unknown codes', () => {
    const synthetic = [
      { cca3: 'AAA', borders: ['BBB', 'XXX'] },
      { cca3: 'BBB', borders: [] },
      { cca3: 'CCC' },
    ];
    const g = buildGraph(synthetic);
    expect(g.get('AAA')).toEqual(['BBB']);
    expect(g.get('BBB')).toEqual(['AAA']);
    expect(g.get('CCC')).toEqual([]);
  });

  it('builds graph from mini fixture with sorted neighbors for KAZ', () => {
    const g = buildGraph(miniCountries);
    expect(g.get('KAZ')).toEqual(['CHN', 'KGZ', 'RUS', 'TKM', 'UZB']);
    expect(g.get('GBR')).toEqual([]);
    expect(g.get('JPN')).toEqual([]);
  });
});

describe('shortestPath & crossings', () => {
  const g = buildGraph(miniCountries);

  it('finds shortest path from KAZ to FRA', () => {
    expect(shortestPath(g, 'KAZ', 'FRA')).toEqual([
      'KAZ',
      'RUS',
      'POL',
      'DEU',
      'FRA',
    ]);
    expect(crossings(g, 'KAZ', 'FRA')).toBe(4);
  });

  it('returns [code] and 0 crossings when from === to', () => {
    expect(shortestPath(g, 'KAZ', 'KAZ')).toEqual(['KAZ']);
    expect(crossings(g, 'KAZ', 'KAZ')).toBe(0);
  });

  it('returns null for unreachable island or unknown code', () => {
    expect(shortestPath(g, 'KAZ', 'GBR')).toBeNull();
    expect(crossings(g, 'KAZ', 'GBR')).toBeNull();
    expect(shortestPath(g, 'KAZ', 'ZZZ')).toBeNull();
    expect(shortestPath(g, 'ZZZ', 'ZZZ')).toBeNull();
  });

  it('breaks ties alphabetically by neighbor code', () => {
    const diamond = buildGraph([
      { cca3: 'AAA', borders: ['CCC', 'BBB'] },
      { cca3: 'BBB', borders: ['AAA', 'DDD'] },
      { cca3: 'CCC', borders: ['AAA', 'DDD'] },
      { cca3: 'DDD', borders: ['BBB', 'CCC'] },
    ]);
    expect(shortestPath(diamond, 'AAA', 'DDD')).toEqual(['AAA', 'BBB', 'DDD']);
  });
});

describe('withinCrossings', () => {
  const g = buildGraph(miniCountries);

  it('returns neighbors within k=1 sorted alphabetically without start', () => {
    expect(withinCrossings(g, 'KAZ', 1)).toEqual([
      'CHN',
      'KGZ',
      'RUS',
      'TKM',
      'UZB',
    ]);
  });

  it('returns countries within k=2 from KAZ', () => {
    expect(withinCrossings(g, 'KAZ', 2)).toEqual([
      'CHN',
      'KGZ',
      'POL',
      'RUS',
      'TKM',
      'UZB',
    ]);
  });

  it('returns empty array for k < 1 or unknown code', () => {
    expect(withinCrossings(g, 'KAZ', 0)).toEqual([]);
    expect(withinCrossings(g, 'KAZ', -2)).toEqual([]);
    expect(withinCrossings(g, 'UNKNOWN', 2)).toEqual([]);
  });
});

describe('doublyLandlocked', () => {
  it('finds doubly landlocked countries sorted alphabetically', () => {
    const sample = [
      { cca3: 'UZB', landlocked: true, borders: ['KAZ', 'KGZ', 'TKM'] },
      { cca3: 'KAZ', landlocked: true, borders: ['UZB', 'RUS'] },
      { cca3: 'KGZ', landlocked: true, borders: ['UZB', 'CHN'] },
      { cca3: 'TKM', landlocked: true, borders: ['UZB', 'CHN'] },
      { cca3: 'CHN', landlocked: false, borders: ['KGZ', 'TKM'] },
      { cca3: 'RUS', landlocked: false, borders: ['KAZ'] },
      { cca3: 'ISL', landlocked: true, borders: [] },
    ];
    expect(doublyLandlocked(sample)).toEqual(['UZB']);
  });
});

describe('countryName', () => {
  it('prefers Russian translation, then common name, then cca3', () => {
    expect(
      countryName({
        cca3: 'KAZ',
        name: { common: 'Kazakhstan' },
        translations: { rus: { common: 'Казахстан' } },
      })
    ).toBe('Казахстан');
    expect(
      countryName({ cca3: 'ABC', name: { common: 'Alpha' }, translations: {} })
    ).toBe('Alpha');
    expect(countryName({ cca3: 'XYZ' })).toBe('XYZ');
  });
});

describe('dailyIndex', () => {
  it('computes deterministic index modulo n and -1 for n < 1', () => {
    const idx = dailyIndex('2026-12-02', 50);
    expect(idx).toBeGreaterThanOrEqual(0);
    expect(idx).toBeLessThan(50);
    expect(dailyIndex('2026-12-02', 50)).toBe(idx);
    expect(dailyIndex('2026-12-02', 0)).toBe(-1);
    expect(dailyIndex('2026-12-02', -5)).toBe(-1);
  });
});

describe('scoreGame & scoreTimedGame', () => {
  it('scores finished and unfinished games per contract', () => {
    expect(scoreGame({ finished: false, steps: 4, optimal: 4, hints: 0 })).toBe(0);
    expect(scoreGame({ finished: true, steps: 6, optimal: 4, hints: 1 })).toBe(600);
    expect(scoreGame({ finished: true, steps: 20, optimal: 2, hints: 5 })).toBe(100);
  });

  it('reduces score every 10 seconds in timed mode with floor 100', () => {
    expect(
      scoreTimedGame({
        finished: false,
        steps: 4,
        optimal: 4,
        hints: 0,
        elapsedSeconds: 30,
      })
    ).toBe(0);
    expect(
      scoreTimedGame({
        finished: true,
        steps: 4,
        optimal: 4,
        hints: 0,
        elapsedSeconds: 25,
      })
    ).toBe(960);
    expect(
      scoreTimedGame({
        finished: true,
        steps: 10,
        optimal: 2,
        hints: 3,
        elapsedSeconds: 1000,
      })
    ).toBe(100);
  });
});

describe('gameReducer', () => {
  const g = buildGraph(miniCountries);

  it('ignores invalid START (same or unknown codes) and returns exact same reference', () => {
    expect(gameReducer(initialGame, { type: 'START', from: 'KAZ', to: 'KAZ' }, g)).toBe(
      initialGame
    );
    expect(gameReducer(initialGame, { type: 'START', from: 'KAZ', to: 'ZZZ' }, g)).toBe(
      initialGame
    );
  });

  it('plays through START, MOVE, UNDO, HINT, and wins on reaching target', () => {
    let s = gameReducer(initialGame, { type: 'START', from: 'KAZ', to: 'POL' }, g);
    expect(s).toEqual({
      from: 'KAZ',
      to: 'POL',
      path: ['KAZ'],
      hints: 0,
      status: 'playing',
    });

    // Invalid move (not a neighbor of KAZ) returns same object
    expect(gameReducer(s, { type: 'MOVE', to: 'FRA' }, g)).toBe(s);

    // UNDO at start does nothing
    expect(gameReducer(s, { type: 'UNDO' }, g)).toBe(s);

    // Valid move to RUS
    s = gameReducer(s, { type: 'MOVE', to: 'RUS' }, g);
    expect(s.path).toEqual(['KAZ', 'RUS']);
    expect(s.status).toBe('playing');

    // UNDO back to KAZ
    s = gameReducer(s, { type: 'UNDO' }, g);
    expect(s.path).toEqual(['KAZ']);

    // HINT increments hints
    s = gameReducer(s, { type: 'HINT' }, g);
    expect(s.hints).toBe(1);

    // Move RUS -> POL wins
    s = gameReducer(s, { type: 'MOVE', to: 'RUS' }, g);
    s = gameReducer(s, { type: 'MOVE', to: 'POL' }, g);
    expect(s.status).toBe('won');

    // Actions after won are ignored (same reference)
    expect(gameReducer(s, { type: 'UNDO' }, g)).toBe(s);
    expect(gameReducer(s, { type: 'HINT' }, g)).toBe(s);
    expect(gameReducer(s, { type: 'GIVE_UP' }, g)).toBe(s);
    expect(gameReducer(s, { type: 'START', from: 'KAZ', to: 'FRA' }, g)).toBe(s);
  });

  it('handles GIVE_UP and ignores subsequent actions', () => {
    let s = gameReducer(initialGame, { type: 'START', from: 'KAZ', to: 'FRA' }, g);
    s = gameReducer(s, { type: 'GIVE_UP' }, g);
    expect(s.status).toBe('gaveup');
    expect(gameReducer(s, { type: 'MOVE', to: 'RUS' }, g)).toBe(s);
  });
});

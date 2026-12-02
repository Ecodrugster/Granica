const HISTORY_KEY = 'borders_history_v1';
const ACTIVE_GAME_KEY = 'borders_active_game_v1';
const MAX_HISTORY = 20;

export function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistoryEntry(entry) {
  const current = loadHistory();
  const next = [entry, ...current].slice(0, MAX_HISTORY);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function clearHistory() {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore
  }
}

export function loadActiveGame() {
  try {
    const raw = localStorage.getItem(ACTIVE_GAME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.game || !parsed.game.from || !parsed.game.to) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveActiveGame(payload) {
  try {
    localStorage.setItem(ACTIVE_GAME_KEY, JSON.stringify(payload));
  } catch {
    // ignore
  }
}

export function clearActiveGame() {
  try {
    localStorage.removeItem(ACTIVE_GAME_KEY);
  } catch {
    // ignore
  }
}

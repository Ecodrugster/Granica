import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCountries } from '../context/CountriesContext.jsx';
import {
  countryName,
  gameReducer,
  initialGame,
  scoreGame,
  scoreTimedGame,
  shortestPath,
} from '../lib/borders.js';
import {
  clearActiveGame,
  loadActiveGame,
  saveActiveGame,
  saveHistoryEntry,
} from '../lib/storage.js';
import { CountryFlag } from '../components/CountryFlag.jsx';
import { RouteSvgMap } from '../components/RouteSvgMap.jsx';

function formatTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export function PlayPage() {
  const { graph, byCode, loading, error } = useCountries();
  const navigate = useNavigate();

  const saved = useMemo(() => loadActiveGame(), []);
  const [timed] = useState(() => Boolean(saved?.timed));
  const [elapsedSeconds, setElapsedSeconds] = useState(
    () => saved?.elapsedSeconds || 0
  );
  const [game, dispatch] = useReducer(
    (state, action) => gameReducer(state, action, graph),
    saved?.game || initialGame
  );

  const [hintTarget, setHintTarget] = useState(null);
  const [copied, setCopied] = useState(false);
  const savedToHistoryRef = useRef(false);

  // Сохранение текущей игры в localStorage при каждом изменении
  useEffect(() => {
    if (game.status !== 'idle') {
      saveActiveGame({ game, timed, elapsedSeconds });
    }
  }, [game, timed, elapsedSeconds]);

  // Таймер для режима «на время»
  useEffect(() => {
    if (!timed || game.status !== 'playing') return;
    const id = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [timed, game.status]);

  const optimalPath = useMemo(() => {
    if (!game.from || !game.to || !graph.size) return [];
    return shortestPath(graph, game.from, game.to) || [];
  }, [graph, game.from, game.to]);

  const optimalSteps = Math.max(0, optimalPath.length - 1);
  const steps = Math.max(0, game.path.length - 1);

  const finalScore = useMemo(() => {
    if (game.status !== 'won') return 0;
    if (timed) {
      return scoreTimedGame({
        finished: true,
        steps,
        optimal: optimalSteps,
        hints: game.hints,
        elapsedSeconds,
      });
    }
    return scoreGame({
      finished: true,
      steps,
      optimal: optimalSteps,
      hints: game.hints,
    });
  }, [game.status, game.hints, timed, steps, optimalSteps, elapsedSeconds]);

  // Сохранение завершённой игры в историю
  useEffect(() => {
    if (
      (game.status === 'won' || game.status === 'gaveup') &&
      !savedToHistoryRef.current
    ) {
      savedToHistoryRef.current = true;
      saveHistoryEntry({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date: new Date().toISOString(),
        from: game.from,
        to: game.to,
        steps,
        optimal: optimalSteps,
        hints: game.hints,
        timed,
        elapsedSeconds,
        score: finalScore,
        status: game.status,
      });
    }
  }, [
    game.status,
    game.from,
    game.to,
    game.hints,
    steps,
    optimalSteps,
    timed,
    elapsedSeconds,
    finalScore,
  ]);

  if (loading) return <div className="card">Загрузка стран...</div>;
  if (error) return <div className="card error-box">{error}</div>;

  if (!game.from || !game.to || game.status === 'idle') {
    return (
      <div className="card">
        <h2>Игра не выбрана</h2>
        <p className="muted">Выберите стартовую и целевую страну на главной странице.</p>
        <Link to="/" className="btn btn-primary">
          Выбрать страны
        </Link>
      </div>
    );
  }

  const currentCode = game.path[game.path.length - 1];
  const currentCountry = byCode.get(currentCode);
  const targetCountry = byCode.get(game.to);
  const neighbors = graph.get(currentCode) || [];

  const handleMove = (nextCode) => {
    setHintTarget(null);
    dispatch({ type: 'MOVE', to: nextCode });
  };

  const handleUndo = () => {
    setHintTarget(null);
    dispatch({ type: 'UNDO' });
  };

  const handleHint = () => {
    const pathFromHere = shortestPath(graph, currentCode, game.to);
    if (pathFromHere && pathFromHere.length > 1) {
      setHintTarget(pathFromHere[1]);
    }
    dispatch({ type: 'HINT' });
  };

  const handleGiveUp = () => {
    setHintTarget(null);
    dispatch({ type: 'GIVE_UP' });
  };

  const handleShare = async () => {
    const text =
      game.status === 'won'
        ? `${game.from} → ${game.to}: ${steps} из ${optimalSteps}, ${finalScore} очков`
        : `${game.from} → ${game.to}: сдался (оптимально ${optimalSteps})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  const handleNewGame = () => {
    clearActiveGame();
    navigate('/');
  };

  const isFinished = game.status === 'won' || game.status === 'gaveup';

  return (
    <div className="stack">
      <section className="card game-header">
        <div className="route-title">
          <div className="country-badge">
            <CountryFlag
              cca2={byCode.get(game.from)?.cca2}
              alt={game.from}
            />
            <span>{countryName(byCode.get(game.from))} ({game.from})</span>
          </div>
          <span className="arrow">→</span>
          <div className="country-badge">
            <CountryFlag cca2={targetCountry?.cca2} alt={game.to} />
            <Link to={`/country/${game.to}`}>
              {countryName(targetCountry)} ({game.to})
            </Link>
          </div>
        </div>

        <div className="stats-bar">
          <span>Ходов: <strong>{steps}</strong></span>
          <span>Оптимально: <strong>{optimalSteps}</strong></span>
          <span>Подсказок: <strong>{game.hints}</strong></span>
          {timed && (
            <span>Время: <strong>{formatTime(elapsedSeconds)}</strong></span>
          )}
        </div>
      </section>

      {!isFinished && (
        <section className="card">
          <div className="current-country">
            <CountryFlag
              cca2={currentCountry?.cca2}
              alt={countryName(currentCountry)}
              size="lg"
            />
            <div>
              <div className="muted small">Вы сейчас в стране</div>
              <h2>
                <Link to={`/country/${currentCode}`}>
                  {countryName(currentCountry)} ({currentCode})
                </Link>
              </h2>
            </div>
          </div>

          {hintTarget && (
            <div className="hint-banner">
              Подсказка: попробуйте перейти в{' '}
              <strong>
                {countryName(byCode.get(hintTarget))} ({hintTarget})
              </strong>
            </div>
          )}

          <h3>Соседние страны ({neighbors.length})</h3>
          <div className="neighbors-grid">
            {neighbors.map((code) => {
              const c = byCode.get(code);
              const isHinted = code === hintTarget;
              const isTarget = code === game.to;
              return (
                <button
                  key={code}
                  type="button"
                  className={`neighbor-btn ${isHinted ? 'is-hint' : ''} ${
                    isTarget ? 'is-target' : ''
                  }`}
                  onClick={() => handleMove(code)}
                >
                  <CountryFlag cca2={c?.cca2} alt={code} />
                  <span>{countryName(c)}</span>
                  <small className="muted">{code}</small>
                </button>
              );
            })}
          </div>

          <div className="actions-row" style={{ marginTop: '1rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleUndo}
              disabled={game.path.length <= 1}
            >
              Отменить ход
            </button>
            <button
              type="button"
              className="btn btn-accent"
              onClick={handleHint}
            >
              Подсказка (−100)
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={handleGiveUp}
            >
              Сдаться
            </button>
          </div>
        </section>
      )}

      {isFinished && (
        <section className="card result-card">
          <h2>
            {game.status === 'won'
              ? `Победа! Ваш счёт: ${finalScore} очков`
              : 'Вы сдались (0 очков)'}
          </h2>

          <div className="paths-compare">
            <div>
              <h3>Ваш путь ({steps} границ)</h3>
              <div className="path-chips">
                {game.path.map((code, i) => (
                  <Link key={`${code}-${i}`} to={`/country/${code}`} className="chip">
                    {countryName(byCode.get(code))} ({code})
                  </Link>
                ))}
              </div>
            </div>
            <div>
              <h3>Кратчайший путь ({optimalSteps} границ)</h3>
              <div className="path-chips">
                {optimalPath.map((code, i) => (
                  <Link
                    key={`opt-${code}-${i}`}
                    to={`/country/${code}`}
                    className="chip chip-optimal"
                  >
                    {countryName(byCode.get(code))} ({code})
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="actions-row" style={{ marginTop: '1rem' }}>
            <button type="button" className="btn btn-primary" onClick={handleShare}>
              {copied ? 'Скопировано!' : 'Поделиться результатом'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleNewGame}>
              Новая игра
            </button>
          </div>
        </section>
      )}

      <section className="card">
        <h3>Пройденный путь и схема маршрута</h3>
        <div className="path-chips" style={{ marginBottom: '0.75rem' }}>
          {game.path.map((code, i) => (
            <span key={`step-${code}-${i}`} className="chip">
              {i > 0 ? '→ ' : ''}
              {countryName(byCode.get(code))} ({code})
            </span>
          ))}
        </div>
        <RouteSvgMap
          path={game.path}
          optimalPath={isFinished ? optimalPath : []}
          byCode={byCode}
        />
      </section>
    </div>
  );
}

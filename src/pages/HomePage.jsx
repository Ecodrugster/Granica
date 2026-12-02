import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCountries } from '../context/CountriesContext.jsx';
import {
  countryName,
  crossings,
  dailyIndex,
  withinCrossings,
} from '../lib/borders.js';
import { clearActiveGame, loadActiveGame, saveActiveGame } from '../lib/storage.js';
import { CountryFlag } from '../components/CountryFlag.jsx';

const VARIANT_START = 'KAZ';

export function HomePage() {
  const { countries, graph, byCode, loading, error, retry } = useCountries();
  const navigate = useNavigate();

  const [from, setFrom] = useState(VARIANT_START);
  const [to, setTo] = useState('FRA');
  const [fromQuery, setFromQuery] = useState('');
  const [toQuery, setToQuery] = useState('');
  const [timed, setTimed] = useState(false);

  const [workerResult, setWorkerResult] = useState(null);
  const [workerRunning, setWorkerRunning] = useState(false);

  const savedGame = useMemo(() => {
    const active = loadActiveGame();
    return active && active.game?.status === 'playing' ? active : null;
  }, []);

  const sortedCountries = useMemo(() => {
    return [...countries].sort((a, b) =>
      countryName(a).localeCompare(countryName(b), 'ru')
    );
  }, [countries]);

  const filterCountries = (query) => {
    const q = query.trim().toLowerCase();
    if (!q) return sortedCountries;
    return sortedCountries.filter((c) => {
      const ru = countryName(c).toLowerCase();
      const en = (c.name?.common || '').toLowerCase();
      const code = (c.cca3 || '').toLowerCase();
      return ru.includes(q) || en.includes(q) || code.includes(q);
    });
  };

  const fromOptions = useMemo(() => filterCountries(fromQuery), [sortedCountries, fromQuery]);
  const toOptions = useMemo(() => filterCountries(toQuery), [sortedCountries, toQuery]);

  const dist = useMemo(() => {
    if (!graph.size || !from || !to) return null;
    return crossings(graph, from, to);
  }, [graph, from, to]);

  const startNewGame = (startCode, targetCode, isTimed) => {
    clearActiveGame();
    saveActiveGame({
      game: {
        from: startCode,
        to: targetCode,
        path: [startCode],
        hints: 0,
        status: 'playing',
      },
      timed: isTimed,
      elapsedSeconds: 0,
    });
    navigate('/play');
  };

  const handleStart = (e) => {
    e.preventDefault();
    if (!from || !to || from === to || dist === null) return;
    startNewGame(from, to, timed);
  };

  const handleDaily = () => {
    if (!countries.length) return;
    const reachable = withinCrossings(graph, VARIANT_START, countries.length);
    if (!reachable.length) return;
    const todayISO = new Date().toISOString().slice(0, 10);
    const idx = dailyIndex(todayISO, reachable.length);
    const target = reachable[idx];
    startNewGame(VARIANT_START, target, timed);
  };

  const handleRunWorker = () => {
    if (workerRunning || !countries.length) return;
    setWorkerRunning(true);
    const worker = new Worker(
      new URL('../workers/farthestWorker.js', import.meta.url),
      { type: 'module' }
    );
    worker.onmessage = (e) => {
      setWorkerResult(e.data);
      setWorkerRunning(false);
      worker.terminate();
    };
    worker.onerror = () => {
      setWorkerRunning(false);
      worker.terminate();
    };
    worker.postMessage({ countries });
  };

  if (loading) {
    return <div className="card">Загрузка данных о странах мира...</div>;
  }

  if (error) {
    return (
      <div className="card error-box">
        <p>Ошибка: {error}</p>
        <button type="button" className="btn btn-primary" onClick={retry}>
          Повторить загрузку
        </button>
      </div>
    );
  }

  const fromCountry = byCode.get(from);
  const toCountry = byCode.get(to);
  const canStart = from && to && from !== to && dist !== null;

  return (
    <div className="stack">
      {savedGame && (
        <div className="card banner-resume">
          <div>
            <strong>Есть незавершённая игра:</strong>{' '}
            {countryName(byCode.get(savedGame.game.from))} →{' '}
            {countryName(byCode.get(savedGame.game.to))} (ходов:{' '}
            {Math.max(0, savedGame.game.path.length - 1)})
          </div>
          <Link to="/play" className="btn btn-primary">
            Продолжить
          </Link>
        </div>
      )}

      <section className="card">
        <h1>Новая игра «Через границы»</h1>
        <p className="muted">
          Вариант 1 — стартовая страна по умолчанию: Казахстан ({VARIANT_START}).
          Дойдите до цели, переходя только через сухопутные границы.
        </p>

        <form onSubmit={handleStart} className="form-grid">
          <div className="field">
            <label htmlFor="from-search">Откуда (поиск)</label>
            <input
              id="from-search"
              type="text"
              placeholder="Например: Казахстан или KAZ"
              value={fromQuery}
              onChange={(e) => setFromQuery(e.target.value)}
            />
            <select
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              aria-label="Стартовая страна"
            >
              {fromOptions.map((c) => (
                <option key={c.cca3} value={c.cca3}>
                  {countryName(c)} ({c.cca3})
                </option>
              ))}
            </select>
            {fromCountry && (
              <div className="selected-preview">
                <CountryFlag cca2={fromCountry.cca2} alt={countryName(fromCountry)} />
                <span>{countryName(fromCountry)}</span>
              </div>
            )}
          </div>

          <div className="field">
            <label htmlFor="to-search">Куда (поиск)</label>
            <input
              id="to-search"
              type="text"
              placeholder="Например: Франция или FRA"
              value={toQuery}
              onChange={(e) => setToQuery(e.target.value)}
            />
            <select
              value={to}
              onChange={(e) => setTo(e.target.value)}
              aria-label="Целевая страна"
            >
              {toOptions.map((c) => (
                <option key={c.cca3} value={c.cca3}>
                  {countryName(c)} ({c.cca3})
                </option>
              ))}
            </select>
            {toCountry && (
              <div className="selected-preview">
                <CountryFlag cca2={toCountry.cca2} alt={countryName(toCountry)} />
                <span>{countryName(toCountry)}</span>
              </div>
            )}
          </div>

          <div className="full-row">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={timed}
                onChange={(e) => setTimed(e.target.checked)}
              />
              <span>Режим «на время» (−20 очков каждые 10 секунд)</span>
            </label>
          </div>

          <div className="full-row status-line">
            {from === to && (
              <span className="warn-text">Выберите две разные страны.</span>
            )}
            {from !== to && dist === null && (
              <span className="warn-text">
                По суше не добраться — между этими странами нет сухопутного пути.
              </span>
            )}
            {from !== to && dist !== null && (
              <span className="ok-text">
                Сухопутный путь существует! Оптимально: {dist} границ(ы).
              </span>
            )}
          </div>

          <div className="full-row actions-row">
            <button type="submit" className="btn btn-primary" disabled={!canStart}>
              Начать игру
            </button>
            <button type="button" className="btn btn-accent" onClick={handleDaily}>
              Задание дня (из KAZ)
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Самая далёкая пара стран в мире (Web Worker)</h2>
        <p className="muted">
          Вычисление диаметра графа сухопутных границ в фоновом потоке без зависания интерфейса.
        </p>
        <div className="actions-row">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleRunWorker}
            disabled={workerRunning}
          >
            {workerRunning ? 'Вычисляется...' : 'Найти самую далёкую пару'}
          </button>
        </div>
        {workerResult && !workerResult.error && (
          <div className="worker-result">
            <p>
              <strong>
                {countryName(byCode.get(workerResult.from))} ({workerResult.from})
              </strong>{' '}
              →{' '}
              <strong>
                {countryName(byCode.get(workerResult.to))} ({workerResult.to})
              </strong>
              : <strong>{workerResult.distance}</strong> границ (найдено за{' '}
              {workerResult.durationMs} мс)
            </p>
            <p className="muted small">
              Путь: {workerResult.path.join(' → ')}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

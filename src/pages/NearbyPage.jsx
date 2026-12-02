import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCountries } from '../context/CountriesContext.jsx';
import { countryName, crossings, withinCrossings } from '../lib/borders.js';
import { clearActiveGame, saveActiveGame } from '../lib/storage.js';
import { CountryFlag } from '../components/CountryFlag.jsx';

export function NearbyPage() {
  const { countries, graph, byCode, loading, error } = useCountries();
  const navigate = useNavigate();
  const [from, setFrom] = useState('KAZ');
  const [k, setK] = useState(2);

  const sortedCountries = useMemo(() => {
    return [...countries].sort((a, b) =>
      countryName(a).localeCompare(countryName(b), 'ru')
    );
  }, [countries]);

  const nearbyCodes = useMemo(() => {
    if (!graph.size || !from) return [];
    return withinCrossings(graph, from, k);
  }, [graph, from, k]);

  const handlePlayTo = (targetCode) => {
    clearActiveGame();
    saveActiveGame({
      game: {
        from,
        to: targetCode,
        path: [from],
        hints: 0,
        status: 'playing',
      },
      timed: false,
      elapsedSeconds: 0,
    });
    navigate('/play');
  };

  if (loading) return <div className="card">Загрузка стран...</div>;
  if (error) return <div className="card error-box">{error}</div>;

  return (
    <div className="stack">
      <section className="card">
        <h1>Рядом (задача варианта 1)</h1>
        <p className="muted">
          Список стран, до которых можно дойти по суше в пределах выбранного числа границ.
        </p>

        <div className="nearby-controls">
          <div className="field">
            <label htmlFor="nearby-from">Отправная страна</label>
            <select
              id="nearby-from"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            >
              {sortedCountries.map((c) => (
                <option key={c.cca3} value={c.cca3}>
                  {countryName(c)} ({c.cca3})
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="nearby-range">
              Максимум границ: <strong>{k}</strong>
            </label>
            <input
              id="nearby-range"
              type="range"
              min="1"
              max="6"
              value={k}
              onChange={(e) => setK(Number(e.target.value))}
            />
            <div className="range-labels">
              <span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span>
            </div>
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Найдено стран: {nearbyCodes.length}</h2>
        {nearbyCodes.length === 0 ? (
          <p className="muted">У этой страны нет сухопутных соседей.</p>
        ) : (
          <div className="nearby-list">
            {nearbyCodes.map((code) => {
              const c = byCode.get(code);
              const dist = crossings(graph, from, code);
              return (
                <div key={code} className="nearby-item">
                  <div className="nearby-info">
                    <CountryFlag cca2={c?.cca2} alt={code} />
                    <div>
                      <Link to={`/country/${code}`} className="country-link">
                        {countryName(c)} ({code})
                      </Link>
                      <div className="muted small">
                        Границ: {dist} · {c?.region || '—'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={() => handlePlayTo(code)}
                  >
                    Играть
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

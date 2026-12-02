import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCountries } from '../context/CountriesContext.jsx';
import { countryName } from '../lib/borders.js';
import { clearHistory, loadHistory } from '../lib/storage.js';

export function HistoryPage() {
  const { byCode } = useCountries();
  const [history, setHistory] = useState(() => loadHistory());

  const bestScore = history.reduce(
    (max, item) => (item.score > max ? item.score : max),
    0
  );

  const handleClear = () => {
    clearHistory();
    setHistory([]);
  };

  return (
    <div className="stack">
      <section className="card">
        <div className="history-header">
          <div>
            <h1>История игр</h1>
            <p className="muted">
              Последние {history.length} из 20 игр · Лучший результат:{' '}
              <strong>{bestScore}</strong> очков
            </p>
          </div>
          {history.length > 0 && (
            <button type="button" className="btn btn-secondary" onClick={handleClear}>
              Очистить
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p className="muted">
            Пока нет сыгранных партий. <Link to="/">Начать первую игру</Link>.
          </p>
        ) : (
          <div className="history-list">
            {history.map((item) => (
              <div key={item.id} className="history-item">
                <div>
                  <strong>
                    {countryName(byCode.get(item.from))} ({item.from}) →{' '}
                    {countryName(byCode.get(item.to))} ({item.to})
                  </strong>
                  <div className="muted small">
                    {new Date(item.date).toLocaleString('ru-RU')} · Ходов:{' '}
                    {item.steps} / {item.optimal} · Подсказок: {item.hints}
                    {item.timed ? ` · На время (${item.elapsedSeconds}с)` : ''}
                  </div>
                </div>
                <div className="history-score">
                  {item.status === 'won' ? (
                    <span className="badge-win">{item.score} очк.</span>
                  ) : (
                    <span className="badge-lose">Сдался</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

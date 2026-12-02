import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useCountries } from '../context/CountriesContext.jsx';
import { getSummary } from '../api/data.js';
import { countryName } from '../lib/borders.js';
import { CountryFlag } from '../components/CountryFlag.jsx';

export function CountryPage() {
  const { code } = useParams();
  const upperCode = (code || '').toUpperCase();
  const { graph, byCode, loading, error } = useCountries();

  const country = byCode.get(upperCode);
  const [wiki, setWiki] = useState(null);
  const [wikiLoading, setWikiLoading] = useState(false);
  const [wikiError, setWikiError] = useState(null);

  useEffect(() => {
    if (!country) return;
    let active = true;
    setWikiLoading(true);
    setWikiError(null);
    getSummary(countryName(country))
      .then((res) => {
        if (active) {
          setWiki(res);
          setWikiLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setWikiError(err?.message || 'Не удалось загрузить справку');
          setWikiLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [country]);

  if (loading) return <div className="card">Загрузка...</div>;
  if (error) return <div className="card error-box">{error}</div>;

  if (!country) {
    return (
      <div className="card">
        <h2>Страна «{upperCode}» не найдена</h2>
        <Link to="/" className="btn btn-primary">
          На главную
        </Link>
      </div>
    );
  }

  const neighbors = graph.get(upperCode) || [];
  const capitals = Array.isArray(country.capital) ? country.capital : [];

  return (
    <div className="stack">
      <section className="card">
        <div className="country-hero">
          <CountryFlag cca2={country.cca2} alt={countryName(country)} size="lg" />
          <div>
            <h1>
              {countryName(country)} ({country.cca3})
            </h1>
            <div className="muted">{country.name?.official || country.name?.common}</div>
          </div>
        </div>

        <dl className="facts-grid">
          <div>
            <dt>Столица</dt>
            <dd>{capitals.length > 0 ? capitals.join(', ') : 'Нет'}</dd>
          </div>
          <div>
            <dt>Регион</dt>
            <dd>{country.region || '—'}</dd>
          </div>
          <div>
            <dt>Площадь</dt>
            <dd>
              {typeof country.area === 'number'
                ? `${country.area.toLocaleString('ru-RU')} км²`
                : '—'}
            </dd>
          </div>
          <div>
            <dt>Выход к морю</dt>
            <dd>{country.landlocked ? 'Нет (внутриконтинентальная)' : 'Есть'}</dd>
          </div>
        </dl>

        <h3>Сухопутные соседи ({neighbors.length})</h3>
        {neighbors.length === 0 ? (
          <p className="muted">Сухопутных границ нет (остров или изолированная территория).</p>
        ) : (
          <div className="neighbors-grid">
            {neighbors.map((nCode) => {
              const n = byCode.get(nCode);
              return (
                <Link key={nCode} to={`/country/${nCode}`} className="neighbor-btn">
                  <CountryFlag cca2={n?.cca2} alt={nCode} />
                  <span>{countryName(n)}</span>
                  <small className="muted">{nCode}</small>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section className="card">
        <h2>Справка из Википедии</h2>
        {wikiLoading && <p className="muted">Загрузка справки...</p>}
        {wikiError && <p className="warn-text">{wikiError}</p>}
        {!wikiLoading && !wikiError && wiki?.status === 'not_found' && (
          <p className="muted">Статья в русской Википедии не найдена (404).</p>
        )}
        {!wikiLoading && !wikiError && wiki?.status === 'disambiguation' && (
          <div>
            <p className="warn-text">
              Википедия вернула страницу неоднозначности для «{wiki.title}».
            </p>
            <p>{wiki.extract}</p>
            {wiki.url && (
              <a href={wiki.url} target="_blank" rel="noreferrer">
                Открыть в Википедии
              </a>
            )}
          </div>
        )}
        {!wikiLoading && !wikiError && wiki?.status === 'ok' && (
          <div className="wiki-box">
            {wiki.thumbnail && (
              <img src={wiki.thumbnail} alt={wiki.title} className="wiki-thumb" />
            )}
            <div>
              <h3>{wiki.title}</h3>
              <p>{wiki.extract}</p>
              {wiki.url && (
                <a href={wiki.url} target="_blank" rel="noreferrer">
                  Читать подробнее в Википедии →
                </a>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

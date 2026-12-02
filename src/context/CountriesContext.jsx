import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { loadCountries } from '../api/data.js';
import { buildGraph } from '../lib/borders.js';

const CountriesContext = createContext(null);

export function CountriesProvider({ children }) {
  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOnce = useCallback(() => {
    setLoading(true);
    setError(null);
    loadCountries()
      .then((data) => {
        setCountries(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err?.message || 'Ошибка загрузки данных о странах');
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchOnce();
  }, [fetchOnce]);

  const graph = useMemo(() => buildGraph(countries), [countries]);

  const byCode = useMemo(() => {
    const map = new Map();
    for (const c of countries) {
      if (c && c.cca3) map.set(c.cca3, c);
    }
    return map;
  }, [countries]);

  const value = useMemo(
    () => ({ countries, graph, byCode, loading, error, retry: fetchOnce }),
    [countries, graph, byCode, loading, error, fetchOnce]
  );

  return (
    <CountriesContext.Provider value={value}>
      {children}
    </CountriesContext.Provider>
  );
}

export function useCountries() {
  const ctx = useContext(CountriesContext);
  if (!ctx) {
    throw new Error('useCountries must be used inside CountriesProvider');
  }
  return ctx;
}

const COUNTRIES_URL =
  'https://cdn.jsdelivr.net/npm/world-countries@5.1.0/countries.json';

let countriesCache = null;
let countriesPromise = null;

const summaryCache = new Map();
const summaryInFlight = new Map();

export async function loadCountries() {
  if (countriesCache) return countriesCache;
  if (!countriesPromise) {
    countriesPromise = fetch(COUNTRIES_URL)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Не удалось загрузить страны (HTTP ${res.status})`);
        }
        return res.json();
      })
      .then((data) => {
        countriesCache = data;
        return data;
      })
      .catch((err) => {
        countriesPromise = null;
        throw err;
      });
  }
  return countriesPromise;
}

export async function getSummary(title) {
  if (!title) return { status: 'missing' };
  const key = String(title).trim();
  if (summaryCache.has(key)) {
    return summaryCache.get(key);
  }
  if (summaryInFlight.has(key)) {
    return summaryInFlight.get(key);
  }

  const url = `https://ru.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
    key
  )}`;

  const promise = fetch(url)
    .then(async (res) => {
      if (res.status === 404) {
        const result = { status: 'not_found', title: key };
        summaryCache.set(key, result);
        return result;
      }
      if (!res.ok) {
        throw new Error(`Ошибка Википедии (HTTP ${res.status})`);
      }
      const data = await res.json();
      const result = {
        status: data.type === 'disambiguation' ? 'disambiguation' : 'ok',
        title: data.title || key,
        extract: data.extract || '',
        thumbnail: data.thumbnail?.source || null,
        url: data.content_urls?.desktop?.page || null,
        type: data.type || 'standard',
      };
      summaryCache.set(key, result);
      return result;
    })
    .finally(() => {
      summaryInFlight.delete(key);
    });

  summaryInFlight.set(key, promise);
  return promise;
}

export function flagUrl(cca2) {
  if (!cca2 || typeof cca2 !== 'string') return '';
  return `https://flagcdn.com/w80/${cca2.toLowerCase()}.png`;
}

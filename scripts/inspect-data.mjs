import { writeFileSync, mkdirSync } from 'node:fs';

const COUNTRIES_URL = 'https://cdn.jsdelivr.net/npm/world-countries@5.1.0/countries.json';

const res = await fetch(COUNTRIES_URL);
if (!res.ok) throw new Error(`HTTP ${res.status}`);
const countries = await res.json();

console.log(`Total countries: ${countries.length}`);

// (a) Несимметричные границы и отсутствующие коды
const byCode = new Map(countries.map((c) => [c.cca3, c]));
const asymmetric = [];
const unknownBorders = [];

for (const c of countries) {
  for (const neighbor of c.borders || []) {
    const target = byCode.get(neighbor);
    if (!target) {
      unknownBorders.push(`${c.cca3} -> ${neighbor} (not found)`);
    } else if (!(target.borders || []).includes(c.cca3)) {
      asymmetric.push(`${c.cca3} (${c.translations?.rus?.common || c.name?.common}) -> ${neighbor} (${target.translations?.rus?.common || target.name?.common})`);
    }
  }
}

console.log('\n--- (a) Asymmetric borders ---');
console.log(asymmetric.length ? asymmetric.join('\n') : 'None');
console.log('Unknown border codes:', unknownBorders.length ? unknownBorders.join('\n') : 'None');

// (b) Страны, у которых в capital не одна столица
const nonSingleCapitals = countries
  .filter((c) => !Array.isArray(c.capital) || c.capital.length !== 1)
  .map((c) => `${c.cca3} (${c.translations?.rus?.common || c.name?.common}): ${JSON.stringify(c.capital)}`);

console.log('\n--- (b) Non-single capitals ---');
console.log(nonSingleCapitals.join('\n'));

// Save mini.json fixture (KAZ, neighbors, route to FRA, islands)
const fixtureCodes = new Set([
  'KAZ', 'CHN', 'KGZ', 'RUS', 'TKM', 'UZB',
  'POL', 'DEU', 'FRA', 'GBR', 'JPN', 'AUS',
]);
const mini = countries.filter((c) => fixtureCodes.has(c.cca3));
mkdirSync('src/lib/fixtures', { recursive: true });
writeFileSync('src/lib/fixtures/mini.json', JSON.stringify(mini, null, 2));
console.log(`\nSaved ${mini.length} countries to src/lib/fixtures/mini.json`);

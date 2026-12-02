# Через границы

Многостраничное React-приложение — географическая игра по поиску сухопутного пути между странами на графе границ (`world-countries@5.1.0`).

## Личный вариант

- **Вариант № 1**
- **Стартовая страна по умолчанию:** Казахстан (`KAZ`)
- **Задача варианта:** Страница **«Рядом»** (`/nearby`) — ползунок от 1 до 6 и список стран в пределах N границ (`withinCrossings`).

## Реализованные возможности (уровень «Продвинутый»)

- **Чистый модуль контракта** [`src/lib/borders.js`](src/lib/borders.js): `buildGraph`, `shortestPath`, `crossings`, `withinCrossings`, `doublyLandlocked`, `countryName`, `dailyIndex`, `scoreGame`, `scoreTimedGame`, `initialGame`, `gameReducer`.
- **Маршруты:** `/` (новая игра и «Задание дня»), `/play` (игровой процесс), `/nearby` (задача варианта 1), `/country/:code` (карточка страны и справка из Википедии), `/history` (история последних 20 игр и лучший счёт), `*` (404).
- **Бережные запросы:** `countries.json` загружается один раз за сессию и хранится в памяти; справка Википедии запрашивается только при открытии `/country/:code` и кешируется в `Map` (включая 404 и `disambiguation`).
- **Сохранение состояния и история:** текущая игра и история (до 20 партий) сохраняются в `localStorage` (чтение через `JSON.parse` в `try/catch`); после перезагрузки `/play` партия продолжается.
- **Поделиться результатом:** копирование строки вида `KAZ → FRA: 4 из 4, 1000 очков` в буфер обмена.
- **Режим «на время»:** таймер с уменьшением очков каждые 10 секунд (`scoreTimedGame`).
- **Схема пути на SVG:** визуализация пройденного и оптимального маршрутов по координатам `latlng`.
- **Web Worker:** вычисление самой далёкой пары стран в мире без блокировки интерфейса.
- **SPA-роутинг для Vercel:** настроен [`vercel.json`](vercel.json) (`rewrites` на `/index.html`).

## Запуск и проверка

```bash
npm install
npm run dev        # локальный сервер разработки
npx vitest run     # запуск модульных тестов (17 тестов)
npm run build      # сборка production-версии
node scripts/inspect-data.mjs  # скрипт разведки реальных данных
```

---

## Журнал данных

Проверка выполнена на реальном наборе `world-countries@5.1.0/countries.json` (250 стран) с помощью скрипта [`scripts/inspect-data.mjs`](scripts/inspect-data.mjs).

### (а) Все несимметричные границы в наборе

Найдена **1 несимметричная связь**:
- `LKA` (Шри-Ланка) → `IND` (Индия): у Шри-Ланки в поле `borders` указана Индия (`IND`), но у Индии в `borders` Шри-Ланка (`LKA`) отсутствует.

Неизвестных кодов в `borders` (отсутствующих среди 250 стран) не обнаружено.

### (б) Страны, у которых в `capital` не одна столица

Найдено **7 записей** (5 без столицы и 2 с тремя столицами):
- `ATA` (Антарктида): `[]`
- `BES` (Карибские Нидерланды): `["Kralendijk", "Oranjestad", "The Bottom"]`
- `BVT` (Остров Буве): `[]`
- `HMD` (Остров Херд и острова Макдональд): `[]`
- `MAC` (Макао): `[]`
- `UMI` (Внешние малые острова США): `[]`
- `ZAF` (Южно-Африканская Республика): `["Pretoria", "Bloemfontein", "Cape Town"]`

### (в) Проверка Википедии по маршруту «Задания дня»

Для варианта 1 (`KAZ`) на дату `2026-12-02` «Задание дня» выбрало маршрут `KAZ → MWI` (11 границ):
`KAZ → RUS → AZE → TUR → SYR → ISR → EGY → SDN → CAF → COD → TZA → MWI`.

Все 12 стран на маршруте при запросе к `ru.wikipedia.org/api/rest_v1/page/summary/{название}` вернули `type: "standard"` и точное совпадение `title` с `countryName(country)` (страниц неоднозначности или переименований на данном маршруте нет).

### Код поиска (из `scripts/inspect-data.mjs`)

```js
const byCode = new Map(countries.map((c) => [c.cca3, c]));

// (а) Несимметричные границы
for (const c of countries) {
  for (const neighbor of c.borders || []) {
    const target = byCode.get(neighbor);
    if (!target) {
      console.log(`${c.cca3} -> ${neighbor} (not found)`);
    } else if (!(target.borders || []).includes(c.cca3)) {
      console.log(`${c.cca3} -> ${neighbor}`);
    }
  }
}

// (б) Страны с числом столиц != 1
const nonSingleCapitals = countries
  .filter((c) => !Array.isArray(c.capital) || c.capital.length !== 1)
  .map((c) => `${c.cca3}: ${JSON.stringify(c.capital)}`);

// (в) Проверка Википедии для «Задания дня»
const graph = buildGraph(countries);
const reachable = withinCrossings(graph, 'KAZ', countries.length);
const dailyTarget = reachable[dailyIndex('2026-12-02', reachable.length)];
const dailyRoute = shortestPath(graph, 'KAZ', dailyTarget);
for (const code of dailyRoute) {
  const name = countryName(byCode.get(code));
  const wiki = await fetch(
    `https://ru.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(name)}`
  ).then((r) => r.json());
  if (wiki.title !== name || wiki.type !== 'standard') {
    console.log(code, name, wiki.title, wiki.type);
  }
}
```

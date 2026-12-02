import { countryName } from '../lib/borders.js';

/**
 * Схема пути на SVG по географическим координатам latlng.
 */
export function RouteSvgMap({ path = [], optimalPath = [], byCode }) {
  const allCodes = Array.from(new Set([...path, ...optimalPath]));
  const coords = allCodes
    .map((code) => {
      const c = byCode.get(code);
      if (!c || !Array.isArray(c.latlng) || c.latlng.length < 2) return null;
      return { code, lat: c.latlng[0], lng: c.latlng[1], name: countryName(c) };
    })
    .filter(Boolean);

  if (coords.length === 0) return null;

  const lats = coords.map((p) => p.lat);
  const lngs = coords.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const padLat = Math.max((maxLat - minLat) * 0.2, 5);
  const padLng = Math.max((maxLng - minLng) * 0.2, 8);

  const loLat = minLat - padLat;
  const hiLat = maxLat + padLat;
  const loLng = minLng - padLng;
  const hiLng = maxLng + padLng;

  const width = 640;
  const height = 280;

  const project = (code) => {
    const c = byCode.get(code);
    if (!c || !Array.isArray(c.latlng) || c.latlng.length < 2) return null;
    const [lat, lng] = c.latlng;
    const x = ((lng - loLng) / (hiLng - loLng)) * (width - 60) + 30;
    const y = ((hiLat - lat) / (hiLat - loLat)) * (height - 60) + 30;
    return { x, y, code, name: countryName(c) };
  };

  const userPoints = path.map(project).filter(Boolean);
  const optimalPoints = optimalPath.map(project).filter(Boolean);

  const toPolyline = (pts) => pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="svg-map-wrap">
      <div className="svg-map-legend">
        <span><i className="dot dot-user" /> Ваш маршрут</span>
        {optimalPoints.length > 0 && (
          <span><i className="dot dot-optimal" /> Оптимальный путь</span>
        )}
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="route-svg"
        role="img"
        aria-label="Схема маршрута по координатам"
      >
        <rect x="0" y="0" width={width} height={height} rx="12" fill="#f8fafc" />
        {optimalPoints.length > 1 && (
          <polyline
            points={toPolyline(optimalPoints)}
            fill="none"
            stroke="#10b981"
            strokeWidth="3"
            strokeDasharray="6 4"
            opacity="0.85"
          />
        )}
        {userPoints.length > 1 && (
          <polyline
            points={toPolyline(userPoints)}
            fill="none"
            stroke="#2563eb"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {optimalPoints.map((pt) => (
          <g key={`opt-${pt.code}`}>
            <circle cx={pt.x} cy={pt.y} r="4.5" fill="#10b981" opacity="0.8" />
          </g>
        ))}
        {userPoints.map((pt, idx) => {
          const isStart = idx === 0;
          const isEnd = idx === userPoints.length - 1;
          return (
            <g key={`usr-${pt.code}-${idx}`}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isStart || isEnd ? 6.5 : 4.5}
                fill={isStart ? '#16a34a' : isEnd ? '#dc2626' : '#2563eb'}
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <text
                x={pt.x}
                y={pt.y - 10}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="#1e293b"
              >
                {pt.code}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

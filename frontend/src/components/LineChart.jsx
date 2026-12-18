import { formatDate } from "../utils.js";

export default function LineChart({ points, title, unit }) {
  const width = 560;
  const height = 210;
  const padX = 34;
  const padTop = 20;
  const padBottom = 32;
  if (points.length < 2) return null;
  const values = points.map((p) => p.value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const span = high - low || 1;
  const minY = low - span * 0.25;
  const maxY = high + span * 0.25;
  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;
  const coords = points.map((p, i) => ({
    x: padX + (i / (points.length - 1)) * innerW,
    y: padTop + (1 - (p.value - minY) / (maxY - minY)) * innerH,
    ...p,
  }));
  const line = coords.map((c) => `${c.x},${c.y}`).join(" ");
  const area = `${padX},${padTop + innerH} ${line} ${padX + innerW},${padTop + innerH}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="chart chart-wide" role="img" aria-label={title}>
      <polygon points={area} fill="var(--mint)" fillOpacity="0.22" />
      <polyline points={line} fill="none" stroke="var(--mint-deep)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      {coords.map((c) => (
        <circle key={c.date} cx={c.x} cy={c.y} r="5" fill="#fff" stroke="var(--mint-deep)" strokeWidth="3">
          <title>{`${formatDate(c.date)}: ${c.value} ${unit}`}</title>
        </circle>
      ))}
      <text x={coords[0].x} y={height - 8} fontSize="11" fill="var(--muted)" textAnchor="start">
        {formatDate(coords[0].date, { day: "numeric", month: "short" })}
      </text>
      <text x={coords[coords.length - 1].x} y={height - 8} fontSize="11" fill="var(--muted)" textAnchor="end">
        {formatDate(coords[coords.length - 1].date, { day: "numeric", month: "short" })}
      </text>
      <text x={padX - 8} y={padTop + 4} fontSize="11" fill="var(--muted)" textAnchor="end">
        {high}
      </text>
      <text x={padX - 8} y={padTop + innerH} fontSize="11" fill="var(--muted)" textAnchor="end">
        {low}
      </text>
    </svg>
  );
}

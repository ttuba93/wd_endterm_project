import { formatDate } from "../utils.js";

export default function BarChart({ points, valueKey, color, goal, unit, title }) {
  const width = 320;
  const height = 150;
  const top = 12;
  const bottom = 26;
  const peak = Math.max(goal || 0, ...points.map((p) => p[valueKey]), 1);
  const slot = width / points.length;
  const barWidth = Math.min(28, slot - 10);
  const chartHeight = height - top - bottom;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="chart" role="img" aria-label={title}>
      {goal ? (
        <line
          x1="0"
          x2={width}
          y1={top + chartHeight - (goal / peak) * chartHeight}
          y2={top + chartHeight - (goal / peak) * chartHeight}
          stroke="var(--berry)"
          strokeOpacity="0.35"
          strokeDasharray="4 5"
        />
      ) : null}
      {points.map((point, index) => {
        const value = point[valueKey];
        const barHeight = Math.max(value > 0 ? 4 : 0, (value / peak) * chartHeight);
        const x = index * slot + (slot - barWidth) / 2;
        return (
          <g key={point.date}>
            <title>{`${formatDate(point.date)}: ${value} ${unit}`}</title>
            <rect x={x} y={top} width={barWidth} height={chartHeight} rx="9" fill={color} fillOpacity="0.16" />
            <rect x={x} y={top + chartHeight - barHeight} width={barWidth} height={barHeight} rx="9" fill={color} />
            <text x={x + barWidth / 2} y={height - 8} textAnchor="middle" fontSize="11" fill="var(--muted)">
              {formatDate(point.date, { weekday: "short" }).slice(0, 2)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

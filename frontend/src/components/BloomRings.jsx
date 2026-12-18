const RINGS = [
  { key: "water", radius: 98, color: "var(--sky)" },
  { key: "food", radius: 76, color: "var(--peach)" },
  { key: "move", radius: 54, color: "var(--lilac)" },
];

export default function BloomRings({ water = 0, food = 0, move = 0, size = 260 }) {
  const values = { water, food, move };
  return (
    <svg viewBox="0 0 240 240" width={size} height={size} role="img" aria-label="Daily progress rings for water, food and movement">
      <circle cx="120" cy="120" r="38" fill="var(--petal)" />
      <text x="120" y="132" textAnchor="middle" fontSize="34">
        🌸
      </text>
      {RINGS.map((ring) => {
        const circumference = 2 * Math.PI * ring.radius;
        const progress = Math.min(1, Math.max(0, values[ring.key]));
        return (
          <g key={ring.key} transform="rotate(-90 120 120)">
            <circle cx="120" cy="120" r={ring.radius} fill="none" stroke={ring.color} strokeOpacity="0.22" strokeWidth="15" />
            <circle
              cx="120"
              cy="120"
              r={ring.radius}
              fill="none"
              stroke={ring.color}
              strokeWidth="15"
              strokeLinecap="round"
              strokeDasharray={`${circumference * progress} ${circumference}`}
              className="ring-arc"
            />
          </g>
        );
      })}
    </svg>
  );
}

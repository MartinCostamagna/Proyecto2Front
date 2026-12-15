import { formatFechaCorta, formatKg } from '../utils/format';

export interface ChartPoint {
  fecha: string;
  value: number;
  esPR: boolean;
}

interface EvolutionChartProps {
  points: ChartPoint[];
  unit: string;
}

export function EvolutionChart({ points, unit }: EvolutionChartProps) {
  const W = 600;
  const H = 250;
  const L = 48;
  const R = 22;
  const T = 18;
  const B = 34;

  let lo = Math.min(...points.map((p) => p.value));
  let hi = Math.max(...points.map((p) => p.value));
  if (lo === hi) {
    lo -= 1;
    hi += 1;
  }
  const pad = (hi - lo) * 0.18;
  lo = Math.max(0, lo - pad);
  hi += pad;

  const getX = (i: number) =>
    points.length === 1
      ? (L + (W - R)) / 2
      : L + (i * (W - L - R)) / (points.length - 1);
  const getY = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);

  const gridLines = [0, 1, 2, 3, 4].map((i) => {
    const v = lo + ((hi - lo) * i) / 4;
    const y = getY(v);
    return { v: Math.round(v), y };
  });

  const step = Math.ceil(points.length / 8);
  const pathD = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${getX(i)} ${getY(p.value)}`)
    .join(' ');
  const last = points[points.length - 1];

  return (
    <div className="tw">
      <svg
        className="chart"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Evolución en ${unit}`}
      >
        {gridLines.map((g, idx) => (
          <g key={idx}>
            <line className="grid" x1={L} x2={W - R} y1={g.y} y2={g.y} />
            <text x={L - 8} y={g.y + 4} textAnchor="end">
              {g.v}
            </text>
          </g>
        ))}

        {points.map((p, i) =>
          i % step === 0 || i === points.length - 1 ? (
            <text key={`lbl-${i}`} x={getX(i)} y={H - 10} textAnchor="middle">
              {formatFechaCorta(p.fecha)}
            </text>
          ) : null,
        )}

        <path className="ln" d={pathD} />

        {points.map((p, i) => (
          <circle
            key={`pt-${i}`}
            className={`pt${p.esPR ? ' pr' : ''}`}
            cx={getX(i)}
            cy={getY(p.value)}
            r={p.esPR ? 6 : 4}
          >
            <title>
              {`${formatFechaCorta(p.fecha)}: ${formatKg(p.value)} ${unit}${p.esPR ? ' (récord)' : ''}`}
            </title>
          </circle>
        ))}

        <text
          className="last"
          x={Math.min(getX(points.length - 1), W - R - 4)}
          y={getY(last.value) - 12}
          textAnchor="end"
        >
          {formatKg(last.value)} {unit}
        </text>
      </svg>
    </div>
  );
}

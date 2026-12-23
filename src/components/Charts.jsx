import { useState } from "react";

export const PALETTE = ["#2563eb", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899", "#84cc16", "#f97316", "#14b8a6", "#6366f1", "#a855f7", "#64748b"];

function arcPath(cx, cy, r, start, end) {
  const x1 = cx + r * Math.sin(start), y1 = cy - r * Math.cos(start);
  const x2 = cx + r * Math.sin(end), y2 = cy - r * Math.cos(end);
  const large = end - start > Math.PI ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
}

// Pie chart + legend (amount and %), largest slice first.
export function PieWithLegend({ slices, money, dark, size = 180 }) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  if (!total) return null;
  const c = size / 2, r = size / 2 - 2;
  let angle = 0;
  return <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="shrink-0" role="img">
      {slices.length === 1
        ? <circle cx={c} cy={c} r={r} fill={slices[0].color} />
        : slices.map(s => {
          const start = angle; angle += (s.value / total) * Math.PI * 2;
          return <path key={s.name} d={arcPath(c, c, r, start, angle)} fill={s.color} stroke={dark ? "#0f172a" : "#ffffff"} strokeWidth="1.5" />;
        })}
    </svg>
    <ul className="w-full space-y-2 text-sm">
      {slices.map(s => <li key={s.name} className="flex items-center gap-2">
        <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: s.color }} />
        <span className="min-w-0 flex-1 truncate">{s.label}</span>
        <span className="font-semibold">{money(s.value)}</span>
        <span className={`w-12 text-right text-xs ${dark ? "text-slate-400" : "text-slate-500"}`}>{(s.value / total * 100).toFixed(1)}%</span>
      </li>)}
    </ul>
  </div>;
}

const compact = v => v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${Math.round(v / 100) / 10}k` : String(Math.round(v));

// Line chart: one point per month. Tap a month to read the real HK$ values.
// mode "amount": shared HK$ scale. mode "shape": each line stretched to its own height to compare movements.
export function LineChart({ series, months, monthLabel, money, dark, mode = "amount" }) {
  const [picked, setPicked] = useState(null);
  const W = 360, H = 220, L = 40, R = 20, T = 12, B = 28;
  const shape = mode === "shape";
  const max = Math.max(1, ...series.flatMap(s => s.points.map(p => p.value)));
  const niceMax = shape ? 1 : (() => { const p = 10 ** Math.floor(Math.log10(max)); return Math.ceil(max / p) * p; })();
  const plotted = series.map(s => {
    const own = Math.max(...s.points.map(p => p.value), 0);
    return { ...s, ys: s.points.map(p => (shape ? (own ? p.value / own : 0) : p.value)) };
  });
  const n = months.length;
  const x = i => n === 1 ? L + (W - L - R) / 2 : L + i * (W - L - R) / (n - 1);
  const y = v => T + (H - T - B) * (1 - v / niceMax);
  const step = Math.max(1, Math.ceil(n / 6));
  const grid = dark ? "#334155" : "#e2e8f0", text = dark ? "#94a3b8" : "#64748b";
  const pick = picked !== null && picked < n ? picked : null;
  const colW = (W - L - R) / Math.max(1, n - 1);
  return <div>
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img">
      {[0, 0.25, 0.5, 0.75, 1].map(f => <g key={f}>
        <line x1={L} x2={W - R} y1={y(niceMax * f)} y2={y(niceMax * f)} stroke={grid} strokeWidth="1" />
        {!shape && <text x={L - 4} y={y(niceMax * f) + 3} textAnchor="end" fontSize="9" fill={text}>{compact(niceMax * f)}</text>}
      </g>)}
      {months.map((m, i) => (i % step === 0 || (i === n - 1 && (n - 1) % step >= Math.ceil(step * 0.6))) && <text key={m} x={x(i)} y={H - 10} textAnchor="middle" fontSize="9" fill={text}>{monthLabel(m)}</text>)}
      {pick !== null && <line x1={x(pick)} x2={x(pick)} y1={T} y2={H - B} stroke={text} strokeDasharray="3 3" />}
      {plotted.map(s => <g key={s.name}>
        <polyline fill="none" stroke={s.color} strokeWidth={s.bold ? 2.5 : 1.8} strokeLinejoin="round" points={s.ys.map((v, i) => `${x(i)},${y(v)}`).join(" ")} />
        {n <= 24 && s.ys.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={pick === i ? 4 : 2.5} fill={s.color} />)}
      </g>)}
      {months.map((m, i) => <rect key={m} x={x(i) - colW / 2} y={T} width={Math.max(8, colW)} height={H - T - B} fill="transparent" onClick={() => setPicked(i === picked ? null : i)} />)}
    </svg>
    {pick !== null && <div className={`mt-2 rounded-xl p-3 text-sm ${dark ? "bg-slate-800" : "bg-slate-100"}`}>
      <p className="mb-1 font-semibold">{monthLabel(months[pick], true)}</p>
      {series.map(s => <p key={s.name} className="flex justify-between gap-2"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.label}</span><strong>{money(s.points[pick].value)}</strong></p>)}
    </div>}
  </div>;
}

import type { SymmetryPoint } from '../workouts/game'

const W = 300
const TARGET = 90

/** Recovering side as a percent of the other, session by session. */
export function SymmetryTrend({ points }: { points: SymmetryPoint[] }) {
  if (points.length === 0) return null
  const H = 130
  const x = (i: number) => (points.length === 1 ? W / 2 : 20 + (i * (W - 40)) / (points.length - 1))
  // 30% to 110% covers every realistic value and keeps the goal line off the edge.
  const y = (pct: number) => 14 + ((110 - Math.min(110, Math.max(30, pct))) / 80) * (H - 34)
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.pct).toFixed(1)}`).join(' ')
  const last = points[points.length - 1]
  const hit = last.pct >= TARGET
  return (
    <section className="rehab-rise space-y-2 rounded-3xl border border-white/10 bg-slate-900/70 p-4">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-lg font-black text-white">Catching up</p>
          <p className="text-xs text-slate-400">Recovering side vs the other</p>
        </div>
        <p className={`text-3xl font-black ${hit ? 'text-emerald-300' : 'text-amber-300'}`}>{last.pct}%</p>
      </div>
      {points.length < 2 && (
        <p className="text-xs text-slate-400">
          {hit ? 'Already at the goal.' : `${TARGET - last.pct} points from the ${TARGET}% goal.`} The trend line starts after your next
          two-sided session.
        </p>
      )}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={points.length < 2 ? 'hidden' : 'w-full'}
        role="img"
        aria-label={`Latest ${last.pct} percent, target ${TARGET} percent`}
      >
        <line x1="8" x2={W - 8} y1={y(TARGET)} y2={y(TARGET)} stroke="#e2e8f0" strokeDasharray="4 4" strokeWidth="1" opacity=".6" />
        <text x={W - 8} y={y(TARGET) - 5} textAnchor="end" fontSize="10" fill="#cbd5e1">
          goal {TARGET}%
        </text>
        {points.length > 1 && (
          <>
            <path d={`${line} L${x(points.length - 1)} ${H - 8} L${x(0)} ${H - 8} Z`} fill="#34d399" opacity=".12" />
            <path d={line} fill="none" stroke="#34d399" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {points.map((p, i) => (
          <circle key={i} cx={x(i)} cy={y(p.pct)} r={i === points.length - 1 ? 5.5 : 3} fill={p.pct >= TARGET ? '#34d399' : '#fbbf24'} />
        ))}
      </svg>
    </section>
  )
}

/** Pain per session as bars, with everything above 3 sitting in a red zone. */
export function PainBars({ values }: { values: { date: string; pain: number }[] }) {
  if (values.length === 0) return null
  const H = 90
  const shown = values.slice(-14)
  const bw = Math.min(18, (W - 20) / shown.length - 5)
  const y = (v: number) => H - 8 - (v / 10) * (H - 20)
  return (
    <section className="rehab-rise space-y-2 rounded-3xl border border-white/10 bg-slate-900/70 p-4">
      <p className="text-lg font-black text-white">Pain during sessions</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Pain score for each recent session">
        <rect x="0" y={y(10)} width={W} height={y(3) - y(10)} fill="#fb7185" opacity=".09" rx="6" />
        <text x={W - 6} y={y(10) + 12} textAnchor="end" fontSize="10" fill="#fda4af">
          above 3: hold the load
        </text>
        {shown.map((v, i) => (
          <rect
            key={i}
            x={10 + i * (bw + 5)}
            y={y(Math.max(0.4, v.pain))}
            width={bw}
            height={H - 8 - y(Math.max(0.4, v.pain))}
            rx="4"
            fill={v.pain > 3 ? '#fb7185' : '#34d399'}
          />
        ))}
      </svg>
    </section>
  )
}

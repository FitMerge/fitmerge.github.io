// A drawn demo for shoulder isometrics, which no photo or clip source covers.
// Top-down view: elbow bent at your side, pressing gently into something that
// does not move. The five directions light up in turn; nothing actually moves,
// which is the point of the exercise.

const DIRECTIONS = [
  { label: 'Forward', x: 150, y: 34, ax: 150, ay: 62, bx: 150, by: 44 },
  { label: 'Out to the side', x: 236, y: 104, ax: 196, ay: 100, bx: 214, by: 100 },
  { label: 'Back', x: 150, y: 176, ax: 150, ay: 138, bx: 150, by: 156 },
  { label: 'Rotate in', x: 62, y: 76, ax: 124, ay: 82, bx: 108, by: 74 },
  { label: 'Rotate out', x: 240, y: 62, ax: 178, ay: 76, bx: 194, by: 66 },
]
const STEP = 2 // seconds each direction is lit

export default function IsometricsDiagram() {
  const total = DIRECTIONS.length * STEP
  return (
    <figure className="space-y-1.5">
      <div className="rounded-xl bg-slate-800/40 p-2">
        <svg viewBox="0 0 300 200" role="img" aria-label="Five directions to press for shoulder isometrics" className="w-full">
          <style>{`
            @keyframes iso-lit { 0%, ${100 / DIRECTIONS.length}% { opacity: 1 } ${100 / DIRECTIONS.length + 1}%, 100% { opacity: 0.22 } }
            .iso-dir { opacity: 0.22; animation: iso-lit ${total}s linear infinite }
          `}</style>
          <defs>
            <marker id="iso-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0 0 L10 5 L0 10 z" fill="#34d399" />
            </marker>
          </defs>
          {/* body from above: shoulders, head, and the bent arm */}
          <ellipse cx="110" cy="104" rx="46" ry="22" fill="#334155" />
          <circle cx="110" cy="100" r="15" fill="#64748b" />
          <line x1="150" y1="104" x2="150" y2="80" stroke="#94a3b8" strokeWidth="9" strokeLinecap="round" />
          <circle cx="150" cy="100" r="9" fill="#34d399" fillOpacity="0.35" stroke="#34d399" />
          <text x="110" y="140" textAnchor="middle" fontSize="9" fill="#94a3b8">you, from above</text>
          {DIRECTIONS.map((d, i) => (
            <g key={d.label} className="iso-dir" style={{ animationDelay: `${i * STEP}s` }}>
              <line x1={d.ax} y1={d.ay} x2={d.bx} y2={d.by} stroke="#34d399" strokeWidth="3" markerEnd="url(#iso-head)" />
              <text x={d.x} y={d.y} textAnchor="middle" fontSize="10" fontWeight="600" fill="#a7f3d0">
                {d.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <figcaption className="text-xs text-slate-400">
        Elbow bent at your side. Press into a wall or your other hand at about half effort, hold, and move to the next
        direction. Nothing should move.
      </figcaption>
    </figure>
  )
}

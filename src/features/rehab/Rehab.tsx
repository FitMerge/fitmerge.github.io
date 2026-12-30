import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bandage } from 'lucide-react'
import Card from '../../components/Card'
import Button from '../../components/Button'
import ProgramDetail from '../workouts/ProgramDetail'
import ActiveSession from '../workouts/ActiveSession'
import { useWorkoutsStore } from '../../store/workouts'
import { todayISO } from '../../lib/date'
import { rewardPot } from '../workouts/rewardPot'
import { levels, milestones } from '../workouts/game'
import { isRehabSession, rehabProgram } from './rehabProgram'
import Celebration, { type Win } from './Celebration'
import './rehab.css'
import type { Program, WorkoutSession } from '../../types'

type Snapshot = { sessionId: string; pot: number; badges: Set<string>; levelsDone: Set<number> }

function snapshot(program: Program, sessions: WorkoutSession[], sessionId: string): Snapshot {
  const pot = rewardPot(program, sessions, todayISO())
  return {
    sessionId,
    pot: pot?.earned ?? 0,
    badges: new Set(milestones(program, sessions, pot).filter((m) => m.earned).map((m) => m.id)),
    levelsDone: new Set(levels(program).filter((l) => l.status === 'complete').map((l) => l.week)),
  }
}

/**
 * The Rehab tab: one home for a guided return-to-strength program. Today's
 * mission, the level path, progress and plan controls live here, and finishing
 * a session ends on a payoff screen rather than a list. The tab only exists
 * while such a program is running.
 */
export default function Rehab() {
  const navigate = useNavigate()
  const programs = useWorkoutsStore((s) => s.programs)
  const activeProgramId = useWorkoutsStore((s) => s.activeProgramId)
  const activeSessionId = useWorkoutsStore((s) => s.activeSessionId)
  const program = rehabProgram(programs, activeProgramId)
  // Coming back to the tab mid-workout lands straight back in it.
  const [inSession, setInSession] = useState(() =>
    isRehabSession(program, useWorkoutsStore.getState().sessions.find((s) => s.id === activeSessionId)),
  )
  const [win, setWin] = useState<Win | null>(null)
  const before = useRef<Snapshot | null>(null)

  // A session resumed from another tab has no snapshot yet. Nothing is banked
  // until it finishes, so taking it now measures the same thing.
  useEffect(() => {
    if (inSession && activeSessionId && program && !before.current) {
      before.current = snapshot(program, useWorkoutsStore.getState().sessions, activeSessionId)
    }
  }, [inSession, activeSessionId, program])

  // What the session changed, measured against the snapshot taken as it began.
  function onSessionExit() {
    setInSession(false)
    const snap = before.current
    before.current = null
    const state = useWorkoutsStore.getState()
    const fresh = state.programs.find((p) => p.id === program?.id)
    const session = state.sessions.find((s) => s.id === snap?.sessionId)
    if (!snap || !fresh || !session?.finishedAt) return
    const pot = rewardPot(fresh, state.sessions, todayISO())
    const level = levels(fresh).find((l) => l.status === 'complete' && !snap.levelsDone.has(l.week))
    setWin({
      earned: Math.max(0, (pot?.earned ?? 0) - snap.pot),
      potTotal: pot?.earned ?? 0,
      streak: pot?.streak ?? 0,
      newBadges: milestones(fresh, state.sessions, pot)
        .filter((m) => m.earned && !snap.badges.has(m.id))
        .map((m) => m.label),
      levelDone: level ? `Level ${level.week}${level.title ? ` · ${level.title}` : ''}` : undefined,
      sessionName: session.name.split(' · ').pop() ?? session.name,
    })
  }

  if (inSession && activeSessionId) {
    return <ActiveSession sessionId={activeSessionId} onExit={onSessionExit} focus />
  }

  if (!program) {
    return (
      <div className="space-y-4 p-4">
        <h1 className="flex items-center gap-2 text-xl font-bold text-slate-100">
          <Bandage size={20} className="text-emerald-400" /> Rehab
        </h1>
        <Card className="space-y-3">
          <p className="text-sm text-slate-300">No rehab program is running yet.</p>
          <Button variant="primary" full onClick={() => navigate('/workouts')}>
            Pick one under Train
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <>
      <ProgramDetail
        key={program.id}
        dashboard
        programId={program.id}
        onStartSession={() => {
          const state = useWorkoutsStore.getState()
          if (state.activeSessionId) before.current = snapshot(program, state.sessions, state.activeSessionId)
          setInSession(true)
        }}
        onDone={() => navigate('/')}
        onRestarted={() => setInSession(false)}
      />
      {win && <Celebration win={win} programId={program.id} onClose={() => setWin(null)} />}
    </>
  )
}

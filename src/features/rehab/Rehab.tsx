import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bandage } from 'lucide-react'
import Card from '../../components/Card'
import Button from '../../components/Button'
import ProgramDetail from '../workouts/ProgramDetail'
import ActiveSession from '../workouts/ActiveSession'
import { useWorkoutsStore } from '../../store/workouts'
import { rehabProgram } from './rehabProgram'

/**
 * The Rehab tab: one home for a guided return-to-strength program — today's
 * work, the level map, progress, and plan controls — instead of digging for it
 * under Train. The tab only exists while such a program is running.
 */
export default function Rehab() {
  const navigate = useNavigate()
  const programs = useWorkoutsStore((s) => s.programs)
  const activeProgramId = useWorkoutsStore((s) => s.activeProgramId)
  const activeSessionId = useWorkoutsStore((s) => s.activeSessionId)
  const [inSession, setInSession] = useState(false)

  const program = rehabProgram(programs, activeProgramId)

  if (inSession && activeSessionId) {
    return <ActiveSession sessionId={activeSessionId} onExit={() => setInSession(false)} />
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
    <ProgramDetail
      key={program.id}
      dashboard
      programId={program.id}
      onStartSession={() => setInSession(true)}
      onDone={() => navigate('/')}
      onRestarted={() => setInSession(false)}
    />
  )
}

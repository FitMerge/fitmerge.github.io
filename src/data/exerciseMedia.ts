// Animated demos for exercises, loaded at view time from ExerciseDB's own media
// host. Nothing is copied into this repo: their free tier permits personal,
// non-commercial apps with credit to AscendAPI, which the guide sheet shows.
// A demo is optional everywhere — if a GIF is missing or offline, the written
// steps and muscle map still carry the exercise.

export type ExerciseDemo = {
  url: string
  /** Set when the clip is the closest available movement rather than this exact
   * exercise; shown as a caption so nobody copies the wrong detail. */
  variant?: string
}

export const DEMO_CREDIT = { label: 'ExerciseDB by AscendAPI', url: 'https://ascendapi.com' }

const gif = (id: string) => `https://static.exercisedb.dev/media/${id}.gif`

/** exerciseId → ExerciseDB media id (+ a note when it is only a close variant). */
const DEMOS: Record<string, { id: string; variant?: string }> = {
  'side-lying-external-rotation': { id: 'bmBf7LN' },
  'band-row': { id: 'Nu7jqFE' },
  'chest-supported-db-row': { id: '7vG5o25' },
  'incline-push-up': { id: 'B1EVP9F' },
  'db-bench-press': { id: 'SpYC0Kp' },
  'med-ball-chest-pass': { id: 'aDoFKrE' },
  'seated-db-shoulder-press': { id: 'znQUdHY' },
  'farmer-carry': { id: 'qPEzJjA' },
  'dead-bug': { id: 'iny3m5y' },
  'pallof-press': { id: '9pa4H5m' },
  'goblet-squat': { id: 'yn8yg1r' },
  'db-romanian-deadlift': { id: 'rR0LJzx' },
  'step-up': { id: 'aXtJhlg' },
  'band-pull-apart': { id: 'sTfvVsG', variant: 'Closest demo: band reverse fly. Same pull, band anchored in front.' },
  'prone-ytw': { id: 'PbzNu7c', variant: 'Closest demo: the Y raise only, shown with dumbbells on an incline bench.' },
  'lateral-bound': { id: 'zfNHMN9', variant: 'Closest demo: skater hops. Land softer and hold each landing.' },
  'band-pole-plant': { id: 'x69MAlq', variant: 'Closest demo: cable straight-arm pulldown. Do it one arm at a time, quickly.' },
}

export function demoFor(exerciseId: string): ExerciseDemo | undefined {
  const d = DEMOS[exerciseId]
  return d ? { url: gif(d.id), variant: d.variant } : undefined
}

export const DEMO_EXERCISE_IDS = Object.keys(DEMOS)

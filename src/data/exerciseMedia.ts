// Animated demos for exercises, loaded at view time from ExerciseDB's own media
// host. Nothing is copied into this repo: their free tier permits personal,
// non-commercial apps with credit to AscendAPI, which the guide sheet shows.
// A demo is optional everywhere — if a GIF is missing or offline, the written
// steps and muscle map still carry the exercise.

export type DemoCredit = { label: string; url: string }

export type ExerciseDemo = {
  url: string
  /** Most demos are small looping GIFs; a few are photos or a short silent video. */
  kind: 'gif' | 'photo' | 'video'
  /** Set when the clip is the closest available movement rather than this exact
   * exercise, or when only part of a picture applies; shown as a caption. */
  variant?: string
  /** Who to credit, as the source's licence requires. */
  credit: DemoCredit
}

export const DEMO_CREDIT: DemoCredit = { label: 'ExerciseDB by AscendAPI', url: 'https://ascendapi.com' }

const gif = (id: string) => `https://static.exercisedb.dev/media/${id}.gif`

type Entry =
  | { id: string; variant?: string }
  | { url: string; kind: 'photo' | 'video'; variant?: string; credit: DemoCredit }

/** exerciseId → ExerciseDB media id (+ a note when it is only a close variant). */
const DEMOS: Record<string, Entry> = {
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
  'push-up': { id: 'I4hDWkc' },
  'pull-up': { id: 'lBDjFxJ' },
  'single-arm-db-row': { id: 'C0MA9bC' },
  'glute-bridge': { id: 'u0cNiij' },
  'bulgarian-split-squat': { id: 'qx4fgX7' },
  'calf-raise': { id: '6HmFgmx' },
  cycling: { id: 'H1PESYI' },
  'band-pulldown': { id: 'DptumMx' },
  'half-kneeling-db-press': { id: '1TkiAFK', variant: 'Closest demo: shown standing. Do the same press from one knee.' },
  'half-kneeling-band-press': { id: 'peAeMR3', variant: 'Closest demo: two-arm standing band press. Yours is one arm, from one knee, pressing up and forward.' },
  'band-face-pull': { id: 'tc5dYrf', variant: 'Closest demo: band rear-delt row. Pull a little higher, toward your face.' },
  'band-speed-press': { id: '4x5Okof', variant: 'Closest demo: seated band chest press. Stand in a split stance and press fast.' },
  'band-rotational-chop': { id: 'S1JXDAG', variant: 'Closest demo: seated band twist. Same trunk turn, done standing and fast.' },
  'band-external-rotation': { id: 'FWdVhcW', variant: 'Closest demo: shown with a cable. Same move with a band, elbow pinned to your side.' },
  'band-internal-rotation': { id: 'YPoVrBi', variant: 'Closest demo: shown seated with a cable. Do it standing with a band, elbow pinned to your side.' },
  'wall-push-up-plus': { id: 'GdMa1ET', variant: 'Closest demo: the shoulder-blade push on a bench. Yours has hands on a wall.' },
  'db-floor-press': { id: '7w6i0vE', variant: 'Closest demo: shown with kettlebells, one arm at a time. Press both dumbbells together.' },
  'side-plank-knee': { id: 'RKjH6Lt', variant: 'Closest demo: shown with straight legs. Bend your knees and rest on the bottom knee.' },
  'suitcase-carry': { id: 'qPEzJjA', variant: 'Closest demo: farmer carry with two weights. Carry one weight on one side and stay tall.' },
  plank: { id: 'VBAWRPG', variant: 'Closest demo: shown with a plate on the back. Do it without the weight.' },
  // Openly licensed photos and one animation, for rehab moves ExerciseDB lacks.
  'pendulum-swing': {
    url: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/3/31/EJERCICIO_DE_CODMAN.ogv/EJERCICIO_DE_CODMAN.ogv.480p.vp9.webm',
    kind: 'video',
    credit: { label: 'Aurora Díaz Guerra, CC BY-SA 3.0, via Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:EJERCICIO_DE_CODMAN.ogv' },
  },
  'bird-dog': {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/82/Bird_dog_exercise.jpg/500px-Bird_dog_exercise.jpg',
    kind: 'photo',
    credit: { label: 'PTPioneer, CC BY 2.0, via Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Bird_dog_exercise.jpg' },
  },
  'doorway-chest-stretch': {
    url: 'https://ars.els-cdn.com/content/image/1-s2.0-S2666639122000694-gr14.jpg',
    kind: 'photo',
    variant: 'Look at the bottom two photos (C and D). The top two are a different stretch.',
    credit: { label: 'Ahmed et al., JSES Rev Rep Tech 2022, CC BY 4.0', url: 'https://doi.org/10.1016/j.xrrt.2022.05.008' },
  },
  'wall-slide': {
    url: 'https://ars.els-cdn.com/content/image/1-s2.0-S2666639122000694-gr15.jpg',
    kind: 'photo',
    variant: 'Look at the bottom photos (C and D): a one-arm slide up the wall. Yours uses both forearms.',
    credit: { label: 'Ahmed et al., JSES Rev Rep Tech 2022, CC BY 4.0', url: 'https://doi.org/10.1016/j.xrrt.2022.05.008' },
  },
  'scapular-setting': {
    url: 'https://www.mdpi.com/medicina/medicina-62-02184/article_deploy/html/images/medicina-62-02184-g009.png',
    kind: 'photo',
    variant: 'Look at photo A only: the shoulder blade drawn gently back and down.',
    credit: { label: 'Kim & Kim, Medicina 2026, CC BY 4.0', url: 'https://doi.org/10.3390/medicina62112184' },
  },
}

export function demoFor(exerciseId: string): ExerciseDemo | undefined {
  const d = DEMOS[exerciseId]
  if (!d) return undefined
  if ('id' in d) return { url: gif(d.id), kind: 'gif', variant: d.variant, credit: DEMO_CREDIT }
  return d
}

export const DEMO_EXERCISE_IDS = Object.keys(DEMOS)

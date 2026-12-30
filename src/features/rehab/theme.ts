/** One colour per level, so the path, the hero and the badges agree. */
export const LEVEL_COLORS = [
  { main: '#34d399', dark: '#047857', soft: 'rgba(52,211,153,.14)' },
  { main: '#38bdf8', dark: '#0369a1', soft: 'rgba(56,189,248,.14)' },
  { main: '#a78bfa', dark: '#6d28d9', soft: 'rgba(167,139,250,.14)' },
  { main: '#fbbf24', dark: '#b45309', soft: 'rgba(251,191,36,.14)' },
  { main: '#fb7185', dark: '#be123c', soft: 'rgba(251,113,133,.14)' },
]
export const levelColor = (week: number) => LEVEL_COLORS[(week - 1) % LEVEL_COLORS.length]

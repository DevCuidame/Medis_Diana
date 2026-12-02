// Textos y agrupación de los horarios del agendamiento.

export interface TimeSlot {
  start_time: string
  end_time: string
  available: boolean
}

export function slotLabel(time: string): string {
  const [h, m] = time.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'p. m.' : 'a. m.'}`
}

const PERIODS = [
  { label: 'Mañana', from: 0, to: 12 },
  { label: 'Tarde', from: 12, to: 19 },
  { label: 'Noche', from: 19, to: 24 },
]

export function groupSlots<T extends TimeSlot>(slots: T[]): Array<{ label: string; slots: T[] }> {
  return PERIODS.map(({ label, from, to }) => ({
    label,
    slots: slots.filter((s) => {
      const hour = Number(s.start_time.split(':')[0])
      return hour >= from && hour < to
    }),
  })).filter((group) => group.slots.length > 0)
}

export function capitalizeFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

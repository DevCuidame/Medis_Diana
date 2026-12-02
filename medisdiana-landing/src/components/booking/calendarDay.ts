export type DayTone = 'off' | 'selected' | 'open' | 'full' | 'plain'

export function describeDay(day: { past: boolean; sunday: boolean; availability: boolean | undefined; selected: boolean }): {
  disabled: boolean
  tone: DayTone
  /** Para lectores de pantalla: el estado no depende solo del color. */
  note: string
} {
  if (day.past || day.sunday) return { disabled: true, tone: 'off', note: 'no disponible' }
  if (day.selected) return { disabled: false, tone: 'selected', note: 'seleccionado' }
  if (day.availability === true) return { disabled: false, tone: 'open', note: 'con disponibilidad' }
  if (day.availability === false) return { disabled: false, tone: 'full', note: 'sin cupos' }
  return { disabled: false, tone: 'plain', note: '' }
}

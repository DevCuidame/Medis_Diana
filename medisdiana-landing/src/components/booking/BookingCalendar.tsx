import { describeDay } from './calendarDay'
import './booking.css'

const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

interface BookingCalendarProps {
  year: number
  month: number
  todayStr: string
  selectedDate: string | null
  /** dateStr → tiene cupos; sin entrada mientras se consulta. */
  availability: Record<string, boolean>
  isPast: (day: number) => boolean
  canGoBack: boolean
  onPrev: () => void
  onNext: () => void
  onPick: (day: number) => void
}

function Chevron({ d }: { d: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d={d} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function BookingCalendar(props: BookingCalendarProps) {
  const { year, month, todayStr, selectedDate, availability, isPast, canGoBack, onPrev, onNext, onPick } = props
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  return (
    <div className="bk-card bk-calendar">
      <div className="bk-calendar__nav">
        <button type="button" className="bk-icon-button" onClick={onPrev} disabled={!canGoBack} aria-label="Mes anterior">
          <Chevron d="M15 18l-6-6 6-6" />
        </button>
        <h2 className="bk-calendar__month" aria-live="polite">{MONTHS[month]} {year}</h2>
        <button type="button" className="bk-icon-button" onClick={onNext} aria-label="Mes siguiente">
          <Chevron d="M9 18l6-6-6-6" />
        </button>
      </div>

      <div className="bk-calendar__grid" aria-hidden="true">
        {DAYS.map((d) => <div key={d} className="bk-calendar__weekday">{d}</div>)}
      </div>

      <div className="bk-calendar__grid">
        {Array.from({ length: firstDay }).map((_, i) => <div key={`e${i}`} />)}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1
          const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
          const state = describeDay({
            past: isPast(day),
            sunday: new Date(year, month, day).getDay() === 0,
            availability: availability[dateStr],
            selected: dateStr === selectedDate,
          })
          return (
            <button
              key={day}
              type="button"
              className={`bk-day bk-day--${state.tone}${dateStr === todayStr ? ' bk-day--today' : ''}`}
              disabled={state.disabled}
              aria-label={`${day} de ${MONTHS[month].toLowerCase()}${state.note ? `, ${state.note}` : ''}`}
              onClick={() => onPick(day)}
            >
              {day}
            </button>
          )
        })}
      </div>

      <div className="bk-calendar__legend">
        <span><i className="bk-dot bk-dot--open" /> Con disponibilidad</span>
        <span><i className="bk-dot bk-dot--full" /> Sin cupos</span>
      </div>
    </div>
  )
}

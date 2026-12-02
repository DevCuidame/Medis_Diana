import { groupSlots, slotLabel, type TimeSlot } from './slotText'
import './TimeSlots.css'

interface TimeSlotsProps<T extends TimeSlot> {
  slots: T[]
  onSelect: (slot: T) => void
}

export function TimeSlots<T extends TimeSlot>({ slots, onSelect }: TimeSlotsProps<T>) {
  return (
    <div className="slots">
      {groupSlots(slots).map((group) => (
        <section key={group.label} className="slots__group" aria-label={`Horarios de la ${group.label.toLowerCase()}`}>
          <h2 className="slots__period">{group.label}</h2>
          <ul className="slots__list">
            {group.slots.map((slot) => (
              <li key={slot.start_time} className="slots__item">
                <button type="button" className="slots__button" disabled={!slot.available} onClick={() => onSelect(slot)}>
                  <span>{slotLabel(slot.start_time)}</span>
                  {!slot.available && <span className="slots__taken">Ocupado</span>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

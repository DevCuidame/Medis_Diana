import './booking.css'

export interface SummaryItem {
  label: string
  value: string
  detail?: string
  /** Se muestra como etiqueta de estado. */
  badge?: boolean
}

/** Resumen de la cita: casillas iguales y centradas. */
export function Summary({ items }: { items: SummaryItem[] }) {
  return (
    <dl className="bk-summary">
      {items.map((item) => (
        <div key={item.label} className="bk-summary__item">
          <dt>{item.label}</dt>
          <dd>
            <span className={item.badge ? 'bk-summary__badge' : undefined}>{item.value}</span>
            {item.detail && <small>{item.detail}</small>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

import './booking.css'

/** Encabezado centrado, igual en todos los pasos del agendamiento. */
export function StepHeading({ title, subtitle, chip }: { title: string; subtitle?: string; chip?: string }) {
  return (
    <div className="bk-heading">
      <h1 className="bk-heading__title">{title}</h1>
      {subtitle && <p className="bk-heading__subtitle">{subtitle}</p>}
      {chip && <p className="bk-heading__chip">{chip}</p>}
    </div>
  )
}

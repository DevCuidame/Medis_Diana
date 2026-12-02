import { useEffect, useRef, useState } from 'react'
import { cardDescription, cardTitle, categoryLabel } from './serviceCardText'
import './ServiceCards.css'

export interface ServiceCardData {
  prof_service_id: number
  name: string
  description?: string | null
  duration_minutes: number
  category: string
}

interface ServiceCardsProps<T extends ServiceCardData> {
  services: T[]
  selectedId: number | null
  /** Nombre del médico, solo cuando el servicio NO lo atiende la doctora del encabezado. */
  otherDoctor: (service: T) => string | null
  onSelect: (service: T) => void
}

/** Descripción recortada a 4 líneas; "Leer más" aparece solo si de verdad no cabe (según el ancho). */
function CardDescription({ id, text }: { id: string; text: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const [open, setOpen] = useState(false)
  const [clipped, setClipped] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node || open) return
    const measure = () => setClipped(node.scrollHeight > node.clientHeight + 1)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    void document.fonts?.ready.then(measure)
    return () => observer.disconnect()
  }, [text, open])

  return (
    <>
      <p ref={ref} id={id} className={`svc-card__desc${open ? ' svc-card__desc--open' : ''}`}>{text}</p>
      <div className="svc-card__more-slot">
        {(clipped || open) && (
          <button type="button" className="svc-card__more" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
            {open ? 'Leer menos' : 'Leer más'}
          </button>
        )}
      </div>
    </>
  )
}

export function ServiceCards<T extends ServiceCardData>({ services, selectedId, otherDoctor, onSelect }: ServiceCardsProps<T>) {
  return (
    <ul className="svc-grid">
      {services.map((svc, index) => {
        const title = cardTitle(svc.name)
        const description = cardDescription(svc.description)
        const doctor = otherDoctor(svc)

        return (
          <li
            key={svc.prof_service_id}
            className={`svc-card${selectedId === svc.prof_service_id ? ' svc-card--selected' : ''}`}
            style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
          >
            <p className="svc-card__meta">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
                <path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {svc.duration_minutes} min, {categoryLabel(svc.category).toLowerCase()}
            </p>

            <h2 className="svc-card__title">{title}</h2>

            <CardDescription id={`svc-desc-${svc.prof_service_id}`} text={description} />

            {doctor && <p className="svc-card__doctor">{doctor}</p>}

            <button type="button" className="svc-card__cta" onClick={() => onSelect(svc)} aria-label={`Agendar ${title}`}>
              Agendar
            </button>
          </li>
        )
      })}
    </ul>
  )
}

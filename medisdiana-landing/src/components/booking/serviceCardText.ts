// Textos de las tarjetas de servicio tal como los debe leer un paciente.

const NEUTRAL_DESCRIPTION = 'Consulta con la Dra. Diana.'

const CATEGORY_LABELS: Record<string, string> = {
  consultation: 'Consulta',
  therapy: 'Terapia',
  diagnostic: 'Diagnóstico',
  procedure: 'Procedimiento',
}

/** Quita espacios dobles y una comilla suelta (dato mal digitado). */
export function cardTitle(name: string): string {
  let title = name.replace(/\s+/g, ' ').trim()
  const quotes = (title.match(/"/g) ?? []).length
  if (quotes % 2 === 1) title = title.replace(/"(?!.*")/, '').trim()
  return title
}

/** Algunos servicios traen como descripción la ficha técnica ("01 | Modalidad: INTRAMURAL, …"). */
export function cardDescription(description: string | null | undefined): string {
  const text = (description ?? '').trim()
  if (!text || /^\d{1,2}$/.test(text)) return NEUTRAL_DESCRIPTION
  if (!/^\d{1,2}\s*\|/.test(text)) return text

  const inPerson = /intramural/i.test(text)
  const remote = /telemedicina/i.test(text)
  if (inPerson && remote) return 'Atención presencial o por telemedicina.'
  if (inPerson) return 'Atención presencial en el consultorio.'
  if (remote) return 'Atención por telemedicina.'
  return NEUTRAL_DESCRIPTION
}

export function categoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category.charAt(0).toUpperCase() + category.slice(1)
}

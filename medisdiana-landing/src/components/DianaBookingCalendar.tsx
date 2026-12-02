import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ServiceCards } from './booking/ServiceCards'
import { TimeSlots } from './booking/TimeSlots'
import { capitalizeFirst, slotLabel } from './booking/slotText'
import { BookingCalendar } from './booking/BookingCalendar'
import { PatientForm, type BookingForm } from './booking/PatientForm'
import { StepHeading } from './booking/StepHeading'
import { Summary } from './booking/Summary'
import { cardTitle } from './booking/serviceCardText'

// ─── Config ────────────────────────────────────────────────────────────────
// En dev pasa por el proxy de Vite (evita CORS de doc-api contra localhost).
const DOC_API = import.meta.env.DEV ? '/doc-api/api' : 'https://doc-api.cuidame.tech/api'
const DIANA_PROFESSIONAL_ID = 12
const DIANA_DISPLAY_NAME = 'Dra. Diana Cristina Medina Camargo'

// El servicio elegido puede pertenecer a Diana o a cualquier médico de su
// equipo (professionals.head_professional_id = DIANA_PROFESSIONAL_ID) — la
// cita debe agendarse y mostrarse a nombre de quien realmente atiende ese
// servicio, no siempre de Diana.
function doctorLabel(professionalId: number, professionalName: string): string {
  if (professionalId === DIANA_PROFESSIONAL_ID) return DIANA_DISPLAY_NAME
  return professionalName || DIANA_DISPLAY_NAME
}

// ─── Types ─────────────────────────────────────────────────────────────────
interface Slot {
  start_time: string
  end_time: string
  available: boolean
}

interface ProfService {
  prof_service_id: number
  service_id: number
  name: string
  description?: string
  duration_minutes: number
  category: string
  professional_id: number
  professional_name: string
}

type BookingStep = 'service' | 'calendar' | 'slots' | 'form' | 'success'


// ─── Helpers ───────────────────────────────────────────────────────────────
function toLocalDateStr(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function formatDateLong(dateStr: string): string {
  const [y, mo, d] = dateStr.split('-').map(Number)
  const date = new Date(y, mo - 1, d)
  return date.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

// ─── Palette ───────────────────────────────────────────────────────────────
const C = {
  primary: '#1D4ED8',
  primaryLight: '#2563EB',
  primaryMuted: '#EFF6FF',
  accent: '#0EA5E9',
  text: '#0F172A',
  textMuted: '#475569',
  textFaint: '#94A3B8',
  border: '#E2E8F0',
  white: '#FFFFFF',
  bg: '#F5F7FA',
  success: '#16A34A',
  successBg: '#F0FDF4',
  danger: '#DC2626',
}
const FONT = '"Hanken Grotesk", Inter, system-ui, sans-serif'

// ─── Component ─────────────────────────────────────────────────────────────
interface DianaBookingCalendarProps {
  onBackToHome?: () => void
}

export default function DianaBookingCalendar({ onBackToHome }: DianaBookingCalendarProps) {
  const today = new Date()
  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth())
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [slots, setSlots] = useState<Slot[]>([])
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null)
  const [step, setStep] = useState<BookingStep>('service')
  const [services, setServices] = useState<ProfService[]>([])
  const [loadingServices, setLoadingServices] = useState(true)
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null)
  const [selectedServiceName, setSelectedServiceName] = useState<string>('')
  const [selectedProfessionalId, setSelectedProfessionalId] = useState<number>(DIANA_PROFESSIONAL_ID)
  const [selectedProfessionalName, setSelectedProfessionalName] = useState<string>(DIANA_DISPLAY_NAME)
  const [form, setForm] = useState<BookingForm>({
    identification_number: '', notes: '',
    isNewPatient: false,
    first_name: '', last_name: '', identification_type: '', email: '', phone: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [bookedAppointment, setBookedAppointment] = useState<any>(null)
  // Cache of dates with slots: dateStr → boolean
  const [availability, setAvailability] = useState<Record<string, boolean>>({})

  // Cada paso empieza arriba: en celular, si no, el encabezado fijo tapa el inicio del siguiente.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [step])

  // Load professional services once
  useEffect(() => {
    fetch(`${DOC_API}/booking/professionals/${DIANA_PROFESSIONAL_ID}/services`)
      .then(r => r.json())
      .then(data => { setServices(Array.isArray(data?.data) ? data.data : []) })
      .catch(() => { setServices([]) })
      .finally(() => setLoadingServices(false))
  }, [])

  // Hoy, para marcarlo en el calendario
  const todayStr = toLocalDateStr(today)

  // Preload availability for current month visible days
  const preloadMonth = useCallback(async (year: number, month: number) => {
    const daysCount = new Date(year, month + 1, 0).getDate()
    const promises: Promise<void>[] = []

    for (let d = 1; d <= daysCount; d++) {
      const date = new Date(year, month, d)
      // Skip past days and Sundays (Diana doesn't work Sundays — adjust if needed)
      if (date < today || date.getDay() === 0) continue
      const dateStr = toLocalDateStr(date)
      if (availability[dateStr] !== undefined) continue

      promises.push(
        fetch(`${DOC_API}/booking/professionals/${selectedProfessionalId}/slots/${dateStr}`)
          .then(r => r.json())
          .then(data => {
            const s: Slot[] = Array.isArray(data?.data) ? data.data : []
            setAvailability(prev => ({ ...prev, [dateStr]: s.some(sl => sl.available) }))
          })
          .catch(() => setAvailability(prev => ({ ...prev, [dateStr]: false })))
      )
    }

    await Promise.all(promises)
  }, [selectedProfessionalId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    preloadMonth(viewYear, viewMonth)
  }, [viewYear, viewMonth, preloadMonth])

  // Distintos médicos tienen distintos horarios — la disponibilidad cacheada
  // por fecha ya no sirve si cambia el profesional del servicio elegido.
  useEffect(() => {
    setAvailability({})
  }, [selectedProfessionalId])

  const loadSlots = async (dateStr: string) => {
    setLoadingSlots(true)
    setSlots([])
    setError(null)
    try {
      const res = await fetch(`${DOC_API}/booking/professionals/${selectedProfessionalId}/slots/${dateStr}`)
      const data = await res.json()
      setSlots(Array.isArray(data?.data) ? data.data : [])
    } catch {
      setError('No se pudo cargar la disponibilidad. Intenta de nuevo.')
    } finally {
      setLoadingSlots(false)
    }
  }

  const handleDayClick = (day: number) => {
    const date = new Date(viewYear, viewMonth, day)
    if (date < today && toLocalDateStr(date) !== todayStr) return
    const dateStr = toLocalDateStr(date)
    setSelectedDate(dateStr)
    setSelectedSlot(null)
    setStep('slots')
    loadSlots(dateStr)
  }

  const handleSlotSelect = (slot: Slot) => {
    if (!slot.available) return
    setSelectedSlot(slot)
    setStep('form')
    setError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedDate || !selectedSlot) return
    setSubmitting(true)
    setError(null)
    try {
      let res: Response
      if (form.isNewPatient) {
        if (!form.first_name || !form.last_name || !form.identification_type || !form.identification_number) {
          throw new Error('Por favor completa todos los campos obligatorios.')
        }
        res = await fetch(`${DOC_API}/booking/register-and-book`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            first_name: form.first_name.trim(),
            last_name: form.last_name.trim(),
            identification_type: form.identification_type,
            identification_number: form.identification_number.trim(),
            email: form.email.trim() || undefined,
            phone: form.phone.trim() || undefined,
            professional_id: selectedProfessionalId,
            appointment_date: selectedDate,
            start_time: selectedSlot.start_time,
            end_time: selectedSlot.end_time,
            notes: form.notes.trim() || undefined,
            clinical_service_id: selectedServiceId ?? undefined,
          }),
        })
      } else {
        res = await fetch(`${DOC_API}/booking/request`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            identification_number: form.identification_number.trim(),
            professional_id: selectedProfessionalId,
            appointment_date: selectedDate,
            start_time: selectedSlot.start_time,
            end_time: selectedSlot.end_time,
            notes: form.notes.trim() || undefined,
            clinical_service_id: selectedServiceId ?? undefined,
          }),
        })
      }
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.message ?? 'No se pudo solicitar la cita.')
      }
      setBookedAppointment(data.data)
      setStep('success')
    } catch (err: any) {
      setError(err.message ?? 'Error al solicitar la cita. Intenta de nuevo.')
    } finally {
      setSubmitting(false)
    }
  }

  const goBack = () => {
    if (step === 'success') {
      setStep('service')
      setSelectedDate(null)
      setSelectedSlot(null)
      setSelectedServiceId(null)
      setSelectedServiceName('')
      setSelectedProfessionalId(DIANA_PROFESSIONAL_ID)
      setSelectedProfessionalName(DIANA_DISPLAY_NAME)
      setForm({ identification_number: '', notes: '', isNewPatient: false, first_name: '', last_name: '', identification_type: '', email: '', phone: '' })
      setBookedAppointment(null)
    } else if (step === 'form') {
      setStep('slots')
      setSelectedSlot(null)
      setError(null)
    } else if (step === 'slots') {
      setStep('calendar')
      setSelectedDate(null)
    } else if (step === 'calendar') {
      setStep('service')
    } else {
      onBackToHome?.()
    }
  }

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1) }
    else setViewMonth(m => m - 1)
  }
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1) }
    else setViewMonth(m => m + 1)
  }

  const isPast = (day: number) => {
    const d = new Date(viewYear, viewMonth, day)
    const t = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    return d < t
  }

  const nowMinutes = today.getHours() * 60 + today.getMinutes()
  const isSlotPast = (startTime: string) => {
    if (selectedDate !== todayStr) return false
    const [h, m] = startTime.split(':').map(Number)
    return h * 60 + m <= nowMinutes
  }
  // Horarios del día que ya pasaron (si es hoy) se ocultan por completo, tanto
  // libres como ocupados — no tiene sentido dejarlos en la grilla.
  const visibleSlots = slots.filter(s => !isSlotPast(s.start_time))
  const availableSlots = visibleSlots.filter(s => s.available)

  return (
    <div style={{ minHeight: '100vh', background: C.bg, fontFamily: FONT }}>
      {/* Header */}
      <header style={{
        background: C.white,
        borderBottom: `1px solid ${C.border}`,
        padding: '1rem 1.5rem',
        position: 'sticky', top: 0, zIndex: 50,
      }}>
        <div style={{ maxWidth: 900, margin: '0 auto', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button
            onClick={step === 'service' ? onBackToHome : goBack}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'none', border: 'none', cursor: 'pointer', padding: '6px 10px',
              borderRadius: 8, color: C.textMuted, fontFamily: FONT, fontSize: '0.82rem', fontWeight: 600,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {step === 'service' ? 'Inicio' : 'Atrás'}
          </button>

          <div style={{ flex: 1, textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <span style={{
                width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                background: `linear-gradient(135deg, ${C.primary}, ${C.accent})`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="4" width="18" height="18" rx="3" stroke="white" strokeWidth="2" />
                  <path d="M3 9h18M8 2v4M16 2v4" stroke="white" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </span>
              <div>
                <p style={{ margin: 0, fontSize: '0.75rem', color: C.textFaint, fontWeight: 500 }}>Agendar cita con</p>
                <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: 700, color: C.text }}>Dra. Diana Cristina Medina Camargo</p>
              </div>
            </div>
          </div>

          {/* Contrapeso del botón de volver; en celular se encoge para que el nombre no se parta en 3 líneas */}
          <div style={{ width: 'clamp(0px, calc(20vw - 70px), 80px)' }} />
        </div>
      </header>

      {/* Progress bar */}
      <div style={{ height: 3, background: C.border }}>
        <motion.div
          style={{ height: '100%', background: `linear-gradient(90deg, ${C.primary}, ${C.accent})`, transformOrigin: 'left' }}
          animate={{ scaleX: step === 'service' ? 0.2 : step === 'calendar' ? 0.4 : step === 'slots' ? 0.6 : step === 'form' ? 0.8 : 1 }}
          transition={{ duration: 0.4 }}
        />
      </div>

      <div style={{ maxWidth: step === 'service' ? 1200 : 900, margin: '0 auto', padding: '2rem 1.25rem 4rem' }}>
        <AnimatePresence mode="wait">

          {/* ── STEP 0: Service selection ── */}
          {step === 'service' && (
            <motion.div key="service"
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.28 }}
            >
              <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
                <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', fontWeight: 700, color: C.text, margin: 0, textWrap: 'balance' }}>
                  ¿Qué tipo de consulta necesitas?
                </h1>
                <p style={{ color: C.textMuted, fontSize: '0.9rem', marginTop: 6 }}>
                  Selecciona el servicio con el que deseas agendar tu cita con la Dra. Diana.
                </p>
              </div>

              {loadingServices ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: C.textMuted }}>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>
                    <circle cx="12" cy="12" r="10" stroke={C.border} strokeWidth="3" />
                    <path d="M12 2a10 10 0 0 1 10 10" stroke={C.primary} strokeWidth="3" strokeLinecap="round" />
                  </svg>
                  <p style={{ marginTop: 12, fontSize: '0.9rem' }}>Cargando servicios…</p>
                </div>
              ) : services.length === 0 ? (
                /* Si no hay servicios configurados, saltar directo al calendario */
                <div style={{ textAlign: 'center' }}>
                  <p style={{ color: C.textMuted, fontSize: '0.9rem', marginBottom: '1.25rem' }}>
                    Agenda tu consulta médica directamente.
                  </p>
                  <button
                    onClick={() => setStep('calendar')}
                    style={{
                      padding: '0.9rem 2rem', borderRadius: 10, border: 'none',
                      background: `linear-gradient(135deg, ${C.primary}, ${C.accent})`,
                      color: C.white, fontFamily: FONT, fontSize: '0.9rem', fontWeight: 700,
                      cursor: 'pointer', boxShadow: '0 6px 20px rgba(29,78,216,0.28)',
                    }}
                  >
                    Seleccionar fecha →
                  </button>
                </div>
              ) : (
                <ServiceCards
                  services={services}
                  selectedId={selectedServiceId}
                  otherDoctor={svc => (svc.professional_id === DIANA_PROFESSIONAL_ID ? null : doctorLabel(svc.professional_id, svc.professional_name))}
                  onSelect={svc => {
                    setSelectedServiceId(svc.prof_service_id)
                    setSelectedServiceName(svc.name)
                    setSelectedProfessionalId(svc.professional_id)
                    setSelectedProfessionalName(doctorLabel(svc.professional_id, svc.professional_name))
                    setStep('calendar')
                  }}
                />
              )}
            </motion.div>
          )}

          {/* ── STEP 1: Calendar ── */}
          {step === 'calendar' && (
            <motion.div key="calendar"
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <StepHeading title="Selecciona una fecha" subtitle="Elige el día para tu consulta."
                chip={selectedServiceName ? cardTitle(selectedServiceName) : undefined} />
              <BookingCalendar
                year={viewYear} month={viewMonth} todayStr={todayStr}
                selectedDate={selectedDate} availability={availability} isPast={isPast}
                canGoBack={!(viewYear === today.getFullYear() && viewMonth === today.getMonth())}
                onPrev={prevMonth} onNext={nextMonth} onPick={handleDayClick}
              />
            </motion.div>
          )}

          {/* ── STEP 2: Time slots ── */}
          {step === 'slots' && selectedDate && (
            <motion.div key="slots"
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.28 }}
            >
              <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
                <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', fontWeight: 700, color: C.text, margin: 0 }}>
                  Elige un horario
                </h1>
                <p style={{ color: C.textMuted, fontSize: '0.95rem', marginTop: 6 }}>
                  {capitalizeFirst(formatDateLong(selectedDate))}
                </p>
                {selectedServiceName && (
                  <p style={{ display: 'inline-block', margin: '0.5rem 0 0', padding: '0.35rem 0.9rem', borderRadius: 999, background: C.primaryMuted, color: C.primary, fontSize: '0.82rem', fontWeight: 700 }}>
                    {cardTitle(selectedServiceName)}
                  </p>
                )}
              </div>

              {loadingSlots ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: C.textMuted }}>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>
                    <circle cx="12" cy="12" r="10" stroke={C.border} strokeWidth="3" />
                    <path d="M12 2a10 10 0 0 1 10 10" stroke={C.primary} strokeWidth="3" strokeLinecap="round" />
                  </svg>
                  <p style={{ marginTop: 12, fontSize: '0.9rem' }}>Cargando horarios…</p>
                </div>
              ) : error ? (
                <div style={{ background: '#FEF2F2', border: `1px solid #FCA5A5`, borderRadius: 12, padding: '1.25rem', color: C.danger, fontSize: '0.9rem' }}>
                  {error}
                </div>
              ) : availableSlots.length === 0 ? (
                <div style={{
                  background: C.white, borderRadius: 16, border: `1px solid ${C.border}`,
                  padding: '2.5rem', textAlign: 'center', color: C.textMuted, fontSize: '0.9rem',
                }}>
                  No hay horarios disponibles para este día.
                  <br />
                  <button onClick={goBack} style={{ marginTop: 12, color: C.primary, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem', fontFamily: FONT }}>
                    Elegir otra fecha
                  </button>
                </div>
              ) : (
                <>
                  <TimeSlots slots={visibleSlots} onSelect={handleSlotSelect} />
                  <p style={{ textAlign: 'center', marginTop: '1rem' }}>
                    <button type="button" onClick={goBack} style={{ minHeight: 44, color: C.primary, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem', fontFamily: FONT, textDecoration: 'underline', textUnderlineOffset: 3 }}>
                      Elegir otra fecha
                    </button>
                  </p>
                </>
              )}
            </motion.div>
          )}

          {/* ── STEP 3: Patient form ── */}
          {step === 'form' && selectedDate && selectedSlot && (
            <motion.div key="form"
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <StepHeading title="Confirma tu cita" subtitle="Completa tus datos para solicitar el turno." />
              <Summary items={[
                { label: 'Fecha', value: capitalizeFirst(formatDateLong(selectedDate)) },
                { label: 'Hora', value: `${slotLabel(selectedSlot.start_time)} a ${slotLabel(selectedSlot.end_time)}` },
                ...(selectedServiceName ? [{ label: 'Servicio', value: cardTitle(selectedServiceName) }] : []),
                { label: 'Médico', value: selectedProfessionalName, detail: selectedProfessionalId === DIANA_PROFESSIONAL_ID ? 'Especialista en Medicina Familiar' : undefined },
              ]} />
              <PatientForm form={form} onChange={patch => setForm(f => ({ ...f, ...patch }))}
                error={error} submitting={submitting} onSubmit={handleSubmit} onBack={goBack} />
            </motion.div>
          )}

          {/* ── STEP 4: Success ── */}
          {step === 'success' && (
            <motion.div key="success" className="bk-success"
              initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <div className="bk-success__mark">
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M5 13l4 4L19 7" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <StepHeading title="¡Cita solicitada!" subtitle={`Tu solicitud fue enviada a ${selectedProfessionalName}. Queda pendiente de confirmación.`} />
              {bookedAppointment && selectedDate && selectedSlot && (
                <Summary items={[
                  { label: 'Fecha', value: capitalizeFirst(formatDateLong(selectedDate)) },
                  { label: 'Hora', value: `${slotLabel(selectedSlot.start_time)} a ${slotLabel(selectedSlot.end_time)}` },
                  ...(selectedServiceName ? [{ label: 'Servicio', value: cardTitle(selectedServiceName) }] : []),
                  { label: 'Médico', value: selectedProfessionalName },
                  { label: 'Estado', value: 'Pendiente de confirmación', badge: true },
                ]} />
              )}
              <div className="bk-actions bk-actions--stack">
                <button type="button" className="bk-button bk-button--primary" onClick={goBack}>Agendar otra cita</button>
                <button type="button" className="bk-button bk-button--secondary" onClick={onBackToHome}>Volver al inicio</button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}

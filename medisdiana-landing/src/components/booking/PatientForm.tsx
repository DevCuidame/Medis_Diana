import type { FormEvent, InputHTMLAttributes } from 'react'
import './booking.css'

export interface BookingForm {
  // Existing patient
  identification_number: string
  notes: string
  // New patient extra fields
  isNewPatient: boolean
  first_name: string
  last_name: string
  identification_type: string
  email: string
  phone: string
}

const ID_TYPES = [
  { value: 'Cédula de Ciudadanía', label: 'Cédula de Ciudadanía (CC)' },
  { value: 'Tarjeta de Identidad', label: 'Tarjeta de Identidad (TI)' },
  { value: 'Cédula de Extranjería', label: 'Cédula de Extranjería (CE)' },
  { value: 'Pasaporte', label: 'Pasaporte (PP)' },
  { value: 'Registro Civil', label: 'Registro Civil (RC)' },
  { value: 'Menor sin Identificación', label: 'Menor sin Identificación' },
]

interface PatientFormProps {
  form: BookingForm
  onChange: (patch: Partial<BookingForm>) => void
  error: string | null
  submitting: boolean
  onSubmit: (event: FormEvent) => void
  onBack: () => void
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; hint?: string }

function Field({ id, label, hint, ...input }: FieldProps) {
  return (
    <div className="bk-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-describedby={hint ? `${id}-hint` : undefined} {...input} />
      {hint && <p id={`${id}-hint`} className="bk-field__hint">{hint}</p>}
    </div>
  )
}

export function PatientForm({ form, onChange, error, submitting, onSubmit, onBack }: PatientFormProps) {
  return (
    <form className="bk-card bk-form" onSubmit={onSubmit}>
      <div className="bk-toggle" role="group" aria-label="Tipo de paciente">
        {[{ value: false, label: 'Ya soy paciente' }, { value: true, label: 'Nuevo paciente' }].map((option) => (
          <button key={option.label} type="button" aria-pressed={form.isNewPatient === option.value} onClick={() => onChange({ isNewPatient: option.value })}>
            {option.label}
          </button>
        ))}
      </div>

      {form.isNewPatient && (
        <>
          <div className="bk-row">
            <Field id="bk-first" label="Nombre *" required autoComplete="given-name" placeholder="Ingresa el nombre"
              value={form.first_name} onChange={(e) => onChange({ first_name: e.target.value })} />
            <Field id="bk-last" label="Apellido *" required autoComplete="family-name" placeholder="Ingresa el apellido"
              value={form.last_name} onChange={(e) => onChange({ last_name: e.target.value })} />
          </div>
          <div className="bk-field">
            <label htmlFor="bk-idtype">Tipo de documento *</label>
            <select id="bk-idtype" required value={form.identification_type} onChange={(e) => onChange({ identification_type: e.target.value })}>
              <option value="">Selecciona el tipo</option>
              {ID_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
        </>
      )}

      <Field id="bk-idnumber" label="Número de documento *" required placeholder="Ej: 1234567890"
        hint={form.isNewPatient ? undefined : 'El número de cédula con el que te registraste con la Dra. Diana.'}
        value={form.identification_number} onChange={(e) => onChange({ identification_number: e.target.value })} />

      {form.isNewPatient && (
        <div className="bk-row">
          <Field id="bk-email" label="Correo electrónico *" type="email" required autoComplete="email" placeholder="ejemplo@correo.com"
            value={form.email} onChange={(e) => onChange({ email: e.target.value })} />
          <Field id="bk-phone" label="Teléfono *" type="tel" required autoComplete="tel" placeholder="3001234567"
            value={form.phone} onChange={(e) => onChange({ phone: e.target.value })} />
        </div>
      )}

      <div className="bk-field">
        <label htmlFor="bk-notes">Motivo de consulta (opcional)</label>
        <textarea id="bk-notes" rows={3} placeholder="Describe brevemente el motivo de tu consulta…"
          value={form.notes} onChange={(e) => onChange({ notes: e.target.value })} />
      </div>

      {error && <div role="alert" className="bk-error">{error}</div>}

      <div className="bk-actions">
        <button type="button" className="bk-button bk-button--secondary" onClick={onBack}>Volver</button>
        <button type="submit" className="bk-button bk-button--primary" disabled={submitting}>
          {submitting ? 'Solicitando…' : 'Solicitar cita'}
        </button>
      </div>
    </form>
  )
}

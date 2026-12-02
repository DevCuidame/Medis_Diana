// Se ejecuta con: npx tsx --test src/components/booking/calendarDay.test.ts
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { describeDay } from './calendarDay'

const base = { past: false, sunday: false, availability: undefined as boolean | undefined, selected: false }

test('pasados y domingos no se pueden elegir', () => {
  assert.equal(describeDay({ ...base, past: true }).disabled, true)
  assert.equal(describeDay({ ...base, sunday: true }).disabled, true)
  assert.equal(describeDay(base).disabled, false)
})

test('el tono y el texto para lectores de pantalla dependen de la disponibilidad', () => {
  assert.deepEqual(describeDay({ ...base, availability: true }), { disabled: false, tone: 'open', note: 'con disponibilidad' })
  assert.deepEqual(describeDay({ ...base, availability: false }), { disabled: false, tone: 'full', note: 'sin cupos' })
  assert.deepEqual(describeDay(base), { disabled: false, tone: 'plain', note: '' })
  assert.deepEqual(describeDay({ ...base, past: true, availability: true }), { disabled: true, tone: 'off', note: 'no disponible' })
})

test('el día elegido manda sobre la disponibilidad', () => {
  assert.equal(describeDay({ ...base, availability: true, selected: true }).tone, 'selected')
})

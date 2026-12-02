// Se ejecuta con: npx tsx --test src/components/booking/slotText.test.ts
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { capitalizeFirst, groupSlots, slotLabel } from './slotText'

const slot = (start_time: string, available = true) => ({ start_time, end_time: start_time, available })

test('slotLabel usa formato de 12 horas', () => {
  assert.equal(slotLabel('14:00:00'), '2:00 p. m.')
  assert.equal(slotLabel('09:30'), '9:30 a. m.')
  assert.equal(slotLabel('12:00'), '12:00 p. m.')
  assert.equal(slotLabel('00:15'), '12:15 a. m.')
})

test('groupSlots separa mañana, tarde y noche, y omite los grupos vacíos', () => {
  const groups = groupSlots([slot('08:00'), slot('11:30'), slot('12:00'), slot('18:30'), slot('19:00')])
  assert.deepEqual(groups.map((g) => [g.label, g.slots.length]), [['Mañana', 2], ['Tarde', 2], ['Noche', 1]])
  assert.deepEqual(groupSlots([slot('14:00')]).map((g) => g.label), ['Tarde'])
  assert.deepEqual(groupSlots([]), [])
})

test('capitalizeFirst solo toca la primera letra (no "9 De Diciembre")', () => {
  assert.equal(capitalizeFirst('miércoles, 9 de diciembre de 2026'), 'Miércoles, 9 de diciembre de 2026')
})

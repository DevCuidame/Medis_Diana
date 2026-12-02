// Se ejecuta con: npx tsx --test src/components/booking/serviceCardText.test.ts
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cardDescription, cardTitle, categoryLabel } from './serviceCardText'

test('cardTitle quita comillas sueltas y espacios dobles', () => {
  assert.equal(cardTitle('Programa de Sobrepeso y Obesidad"'), 'Programa de Sobrepeso y Obesidad')
  assert.equal(cardTitle('  consulta  de obesidad '), 'consulta de obesidad')
})

test('cardTitle conserva comillas que sí van en pareja', () => {
  assert.equal(cardTitle('Programa "Vive sano"'), 'Programa "Vive sano"')
})

test('la ficha técnica RIPS se traduce a lenguaje de paciente', () => {
  assert.equal(cardDescription('01 | Modalidad: INTRAMURAL, TELEMEDICINA INTERACTIVA'), 'Atención presencial o por telemedicina.')
  assert.equal(cardDescription('02 | Modalidad: INTRAMURAL'), 'Atención presencial en el consultorio.')
  assert.equal(cardDescription('01 | Modalidad: TELEMEDICINA INTERACTIVA'), 'Atención por telemedicina.')
})

test('una descripción normal queda igual; sin descripción hay un texto neutro', () => {
  assert.equal(cardDescription('Espacio de escucha activa.'), 'Espacio de escucha activa.')
  assert.equal(cardDescription(null), 'Consulta con la Dra. Diana.')
  assert.equal(cardDescription('01'), 'Consulta con la Dra. Diana.')
})

test('categoryLabel', () => {
  assert.equal(categoryLabel('consultation'), 'Consulta')
  assert.equal(categoryLabel('therapy'), 'Terapia')
  assert.equal(categoryLabel('diagnostic'), 'Diagnóstico')
  assert.equal(categoryLabel('otra'), 'Otra')
})

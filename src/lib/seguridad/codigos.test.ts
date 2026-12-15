// Ejecutar: npm run test:unit  (node --test, sin dependencias)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generarCodigos, hashCodigo, normalizarCodigo } from './codigos.ts'

const S = 'x'.repeat(32)

test('genera 10 códigos distintos con formato XXXXX-XXXXX y alfabeto sin ambiguos', () => {
  const c = generarCodigos()
  assert.equal(c.length, 10)
  assert.equal(new Set(c).size, 10)
  for (const k of c) assert.match(k, /^[ABCDEFGHJKMNPQRSTVWXYZ23456789]{5}-[ABCDEFGHJKMNPQRSTVWXYZ23456789]{5}$/)
})

test('dos generaciones no repiten códigos', () => {
  const a = new Set(generarCodigos())
  assert.ok(generarCodigos().every((k) => !a.has(k)))
})

test('normaliza mayúsculas, guiones y espacios; rechaza lo que no puede ser un código', () => {
  assert.equal(normalizarCodigo(' abcde-fgh23 '), 'ABCDEFGH23')
  assert.equal(normalizarCodigo('ABCDE FGH23'), 'ABCDEFGH23')
  assert.equal(normalizarCodigo('corto'), null)
  assert.equal(normalizarCodigo('ABCDE-FGH23-X'), null)
  assert.equal(normalizarCodigo("ABCDE'FGH2"), null)
})

test('el hash es HMAC de 64 hex, depende del secreto, de la persona y del código', () => {
  const h = hashCodigo(S, 'u1', 'ABCDEFGH23')
  assert.match(h, /^[0-9a-f]{64}$/)
  assert.equal(h, hashCodigo(S, 'u1', 'ABCDEFGH23'))
  assert.notEqual(h, hashCodigo('y'.repeat(32), 'u1', 'ABCDEFGH23'))
  assert.notEqual(h, hashCodigo(S, 'u2', 'ABCDEFGH23'))
  assert.notEqual(h, hashCodigo(S, 'u1', 'ABCDEFGH24'))
})

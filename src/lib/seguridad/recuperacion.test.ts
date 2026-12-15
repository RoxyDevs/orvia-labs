import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ejecutarRecuperacion, type PasosRecuperacion } from './recuperacion.ts'

/** Simula la base y Supabase Auth con el mismo contrato que 0015, y permite hacer fallar cada paso. */
function simulador(opciones: { factores?: number; codigosValidos?: string[] } = {}) {
  const estado = {
    factores: opciones.factores ?? 1,
    codigos: new Set(opciones.codigosValidos ?? ['BUENO1', 'BUENO2']),
    pendiente: false,
    finalizadas: 0,
    revocados: false,
    otrasSesiones: true,
    llamadasCanje: 0,
    falla: { borrar: false, sesiones: false, finalizar: false, pendiente: false },
  }
  const pasos = (codigo: string): PasosRecuperacion => ({
    pendiente: async () => (estado.falla.pendiente ? null : estado.pendiente),
    tieneSegundoFactor: async () => estado.factores > 0,
    canjear: async () => {
      estado.llamadasCanje++
      if (estado.pendiente) return 'pendiente'
      if (!estado.codigos.delete(codigo)) return 'invalido'
      estado.pendiente = true
      return 'iniciada'
    },
    borrarFactores: async () => {
      if (estado.falla.borrar) return false
      estado.factores = 0
      return true
    },
    cerrarOtrasSesiones: async () => {
      if (estado.falla.sesiones) return false
      estado.otrasSesiones = false
      return true
    },
    finalizar: async () => {
      if (estado.falla.finalizar) return null
      if (!estado.pendiente) return 'sin_pendiente'
      estado.pendiente = false
      estado.finalizadas++
      estado.codigos.clear()
      estado.revocados = true
      return 'finalizada'
    },
  })
  return { estado, pasos }
}

test('camino feliz: borra factores, cierra sesiones, finaliza y revoca', async () => {
  const { estado, pasos } = simulador()
  assert.equal(await ejecutarRecuperacion(pasos('BUENO1')), 'ok')
  assert.equal(estado.factores, 0)
  assert.equal(estado.otrasSesiones, false)
  assert.equal(estado.finalizadas, 1)
  assert.equal(estado.revocados, true)
})

test('código inválido: no toca factores ni sesiones', async () => {
  const { estado, pasos } = simulador()
  assert.equal(await ejecutarRecuperacion(pasos('MALO')), 'invalido')
  assert.equal(estado.factores, 1)
  assert.equal(estado.otrasSesiones, true)
  assert.equal(estado.pendiente, false)
})

test('sin segundo factor registrado no se empieza (no se gasta el código)', async () => {
  const { estado, pasos } = simulador({ factores: 0 })
  assert.equal(await ejecutarRecuperacion(pasos('BUENO1')), 'error')
  assert.equal(estado.llamadasCanje, 0)
  assert.ok(estado.codigos.has('BUENO1'))
})

for (const paso of ['borrar', 'sesiones', 'finalizar'] as const) {
  test(`si falla "${paso}", queda pendiente y se reintenta SIN otro código hasta terminar`, async () => {
    const { estado, pasos } = simulador()
    estado.falla[paso] = true
    assert.equal(await ejecutarRecuperacion(pasos('BUENO1')), 'reintentar')
    assert.equal(estado.pendiente, true, 'la recuperación sigue pendiente')
    assert.equal(estado.finalizadas, 0, 'no se registró como hecha')
    assert.equal(estado.revocados, false, 'no se revocó antes de tiempo')
    assert.ok(estado.codigos.has('BUENO2'), 'el fallo no gastó los demás códigos')

    // Reintento sin código (lo que hace el botón "Reintentar"), todavía fallando: sigue pendiente, sin canjear.
    const canjesAntes = estado.llamadasCanje
    assert.equal(await ejecutarRecuperacion(pasos('')), 'reintentar')
    assert.equal(estado.llamadasCanje, canjesAntes, 'un reintento no vuelve a canjear')

    estado.falla[paso] = false
    assert.equal(await ejecutarRecuperacion(pasos('')), 'ok')
    assert.equal(estado.factores, 0)
    assert.equal(estado.otrasSesiones, false)
    assert.equal(estado.finalizadas, 1)
    assert.equal(estado.revocados, true)
    assert.equal(estado.codigos.size, 0)
  })
}

test('después de borrar los factores (nextLevel ya es aal1) el reintento igual termina', async () => {
  const { estado, pasos } = simulador()
  estado.falla.finalizar = true
  assert.equal(await ejecutarRecuperacion(pasos('BUENO1')), 'reintentar')
  assert.equal(estado.factores, 0)
  estado.falla.finalizar = false
  assert.equal(await ejecutarRecuperacion(pasos('')), 'ok')
  assert.equal(estado.finalizadas, 1)
})

test('finalizar es idempotente: un segundo envío no registra dos veces', async () => {
  const { estado, pasos } = simulador()
  assert.equal(await ejecutarRecuperacion(pasos('BUENO1')), 'ok')
  // Un doble envío que llega tarde ya no encuentra pendiente: entra por el canje, que rechaza el código usado.
  assert.equal(await ejecutarRecuperacion(pasos('BUENO1')), 'error') // ya no hay factor: no hay nada que recuperar
  assert.equal(estado.finalizadas, 1)
})

test('envíos simultáneos: los dos terminan bien y se registra una sola vez', async () => {
  const { estado, pasos } = simulador()
  const [a, b] = await Promise.all([ejecutarRecuperacion(pasos('BUENO1')), ejecutarRecuperacion(pasos('BUENO1'))])
  assert.deepEqual([a, b], ['ok', 'ok'])
  assert.equal(estado.finalizadas, 1)
})

test('si no se puede consultar el estado, no se hace nada', async () => {
  const { estado, pasos } = simulador()
  estado.falla.pendiente = true
  assert.equal(await ejecutarRecuperacion(pasos('BUENO1')), 'error')
  assert.equal(estado.llamadasCanje, 0)
  assert.equal(estado.factores, 1)
})

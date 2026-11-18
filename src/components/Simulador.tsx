'use client'

import { useId, useState } from 'react'
import { plans } from '@/config/services'

const plan = plans.find((p) => p.id === 'whatsapp-base')!
const num = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 })
const usd = (v: number) => `USD ${new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(Math.round(v))}`

interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step?: number
  suffix?: string
  onChange: (v: number) => void
}

function Slider({ label, value, min, max, step = 1, suffix = '', onChange }: SliderProps) {
  const id = useId()
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <label htmlFor={id} className="text-mute">
          {label}
        </label>
        <output htmlFor={id} className="font-semibold tabular-nums">
          {num.format(value)}
          {suffix}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-full bg-raised accent-[#34e0c0]"
      />
    </div>
  )
}

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs text-mute">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-mute">{hint}</p>}
    </div>
  )
}

/** Gráfico de barras: horas al mes dedicadas a responder, hoy vs con Orvia. */
function GraficoHoras({ hoy, con }: { hoy: number; con: number }) {
  const W = 240
  const H = 240
  const base = H - 34
  const top = 28
  const max = Math.max(hoy, 1)
  const bar = (v: number) => Math.max(2, ((base - top) * v) / max)
  const items = [
    { label: 'Hoy', v: hoy, x: 28, fill: 'rgba(154,163,178,0.55)' },
    { label: 'Con Orvia', v: con, x: 132, fill: 'url(#g-horas)' },
  ]
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      role="img"
      aria-label={`Horas al mes dedicadas a responder consultas: hoy ${num.format(hoy)}, con Orvia ${num.format(con)}`}
    >
      <defs>
        <linearGradient id="g-horas" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#8b7cff" />
          <stop offset="1" stopColor="#34e0c0" />
        </linearGradient>
      </defs>
      <line x1="20" x2={W - 20} y1={base} y2={base} stroke="rgba(255,255,255,0.12)" />
      {items.map((it) => (
        <g key={it.label}>
          <rect
            x={it.x}
            y={base - bar(it.v)}
            width="80"
            height={bar(it.v)}
            rx="8"
            fill={it.fill}
            style={{ transition: 'all 0.4s ease' }}
          />
          <text x={it.x + 40} y={base - bar(it.v) - 8} textAnchor="middle" fontSize="14" fontWeight="600" fill="#f4f6fa">
            {num.format(it.v)} h
          </text>
          <text x={it.x + 40} y={H - 10} textAnchor="middle" fontSize="12" fill="#9aa3b2">
            {it.label}
          </text>
        </g>
      ))}
    </svg>
  )
}

/** Gráfico de líneas: ingresos potenciales acumulados vs costo acumulado del plan, a 6 meses. */
function GraficoIngresos({ ingresoMes, costoMes }: { ingresoMes: number; costoMes: number }) {
  const W = 380
  const H = 250
  const L = 70
  const R = 16
  const T = 16
  const B = 34
  const months = [0, 1, 2, 3, 4, 5, 6]
  const maxV = Math.max(ingresoMes * 6, costoMes * 6, 1) * 1.1
  const x = (m: number) => L + ((W - L - R) * m) / 6
  const y = (v: number) => H - B - ((H - T - B) * v) / maxV
  const line = (per: number) => months.map((m, i) => `${i ? 'L' : 'M'}${x(m)},${y(per * m)}`).join(' ')
  const area = `${line(ingresoMes)} L${x(6)},${y(0)} L${x(0)},${y(0)} Z`
  const ticks = [0, 0.5, 1].map((k) => maxV * k)
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      role="img"
      aria-label={`Ingresos potenciales acumulados a 6 meses: ${usd(ingresoMes * 6)}, frente a un costo del plan de ${usd(costoMes * 6)}`}
    >
      <defs>
        <linearGradient id="g-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#34e0c0" stopOpacity="0.35" />
          <stop offset="1" stopColor="#34e0c0" stopOpacity="0" />
        </linearGradient>
      </defs>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,0.08)" />
          <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="12" fill="#9aa3b2">
            {usd(t)}
          </text>
        </g>
      ))}
      {months.map((m) => (
        <text key={m} x={x(m)} y={H - 12} textAnchor="middle" fontSize="12" fill="#9aa3b2">
          {m === 0 ? '' : `Mes ${m}`}
        </text>
      ))}
      <path d={area} fill="url(#g-area)" style={{ transition: 'd 0.4s ease' }} />
      <path d={line(costoMes)} fill="none" stroke="#9aa3b2" strokeWidth="2" strokeDasharray="5 5" />
      <path d={line(ingresoMes)} fill="none" stroke="#34e0c0" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx={x(6)} cy={y(ingresoMes * 6)} r="4.5" fill="#34e0c0" />
      <circle cx={x(6)} cy={y(costoMes * 6)} r="4" fill="#9aa3b2" />
    </svg>
  )
}

/**
 * Simulador. No muestra resultados de clientes: calcula una estimación con los datos y supuestos que
 * pone cada persona. Las fórmulas están a la vista y se aclara que no es una promesa de resultados.
 */
export default function Simulador() {
  const [consultas, setConsultas] = useState(300)
  const [minutos, setMinutos] = useState(4)
  const [ticket, setTicket] = useState(40)
  const [resuelve, setResuelve] = useState(60)
  const [perdidas, setPerdidas] = useState(15)
  const [cierre, setCierre] = useState(10)

  const horasHoy = (consultas * minutos) / 60
  const horasCon = horasHoy * (1 - resuelve / 100)
  const horasRecup = horasHoy - horasCon
  const ventasExtra = consultas * (perdidas / 100) * (cierre / 100)
  const ingresoMes = ventasExtra * ticket
  const costoMes = plan.monthlyUsd
  const ventasParaCubrir = Math.max(1, Math.ceil(costoMes / ticket))

  return (
    <section id="simulador" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-24">
      <div className="max-w-2xl">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Calculá cuánto podrías recuperar.</h2>
        <p className="mt-4 text-lg text-mute">
          Poné los números de tu negocio y mirá una estimación del tiempo y de las ventas que hoy se escapan.
          Los valores iniciales son de ejemplo: cambialos por los tuyos.
        </p>
      </div>

      <div className="mt-12 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="card space-y-6 p-6">
          <h3 className="text-base font-semibold">Tu negocio</h3>
          <Slider label="Consultas por mes" value={consultas} min={50} max={2000} step={10} onChange={setConsultas} />
          <Slider label="Minutos por consulta" value={minutos} min={1} max={15} onChange={setMinutos} suffix=" min" />
          <Slider label="Valor de cada venta" value={ticket} min={5} max={500} step={5} onChange={setTicket} suffix=" USD" />

          <details className="group rounded-xl border border-line p-4">
            <summary className="cursor-pointer list-none text-sm font-medium [&::-webkit-details-marker]:hidden">
              Supuestos que podés ajustar
            </summary>
            <div className="mt-4 space-y-5">
              <Slider
                label="Consultas que resuelve el asistente"
                value={resuelve}
                min={20}
                max={90}
                step={5}
                onChange={setResuelve}
                suffix="%"
              />
              <Slider
                label="Consultas que hoy se pierden por no responder a tiempo"
                value={perdidas}
                min={0}
                max={40}
                onChange={setPerdidas}
                suffix="%"
              />
              <Slider label="Consultas que terminan en venta" value={cierre} min={1} max={40} onChange={setCierre} suffix="%" />
            </div>
          </details>
        </div>

        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Kpi label="Horas recuperadas al mes" value={`${num.format(horasRecup)} h`} hint="Tiempo que dejás de dedicar a responder" />
            <Kpi label="Ventas extra al mes" value={num.format(ventasExtra)} hint="De consultas que hoy se pierden" />
            <Kpi label="Ingresos potenciales" value={usd(ingresoMes)} hint={`Plan desde ${usd(costoMes)} al mes`} />
          </div>

          <div className="grid gap-6 md:grid-cols-[0.8fr_1.2fr]">
            <div className="card p-5">
              <h3 className="text-sm font-semibold">Horas al mes dedicadas a responder</h3>
              <GraficoHoras hoy={horasHoy} con={horasCon} />
            </div>
            <div className="card p-5">
              <h3 className="text-sm font-semibold">Ingresos potenciales vs. costo del plan</h3>
              <GraficoIngresos ingresoMes={ingresoMes} costoMes={costoMes} />
              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-mute">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 rounded bg-aurora-teal" aria-hidden="true" /> Ingresos potenciales acumulados
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 rounded bg-mute" aria-hidden="true" /> Costo acumulado del plan
                </span>
              </p>
            </div>
          </div>

          <p className="text-sm text-mute">
            Con {ventasParaCubrir} {ventasParaCubrir === 1 ? 'venta extra' : 'ventas extra'} al mes cubrís el costo del
            plan {plan.name}.
          </p>
        </div>
      </div>

      <p className="mt-8 max-w-3xl text-xs text-mute">
        Estimación ilustrativa con los datos y supuestos que ingresás; no es una promesa de resultados, que
        dependen de cada negocio. Horas recuperadas = consultas × minutos × % que resuelve el asistente. Ventas
        extra = consultas × % que hoy se pierden × % que termina en venta. No incluye la tarifa de WhatsApp
        (Meta), que se paga aparte.
      </p>
    </section>
  )
}

import { fmt } from '@/i18n/config'

export interface Dia {
  etiqueta: string
  total: number
}

/** Barras de los últimos días. Cada barra tiene su número encima: no depende solo del color. */
export function GraficoActividad({ dias, titulo, resumen }: { dias: Dia[]; titulo: string; resumen: string }) {
  const W = 300
  const H = 120
  const base = H - 22
  const tope = 22
  const max = Math.max(1, ...dias.map((d) => d.total))
  const ancho = 26
  const paso = (W - 16) / dias.length
  return (
    <figure>
      <figcaption className="mb-2 flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">{titulo}</span>
        <span className="text-xs text-mute">{resumen}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${titulo}: ${resumen}`}>
        <defs>
          <linearGradient id="g-act" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#3b74ff" />
            <stop offset="1" stopColor="#5cd6ff" />
          </linearGradient>
        </defs>
        <line x1="8" x2={W - 8} y1={base} y2={base} stroke="rgba(255,255,255,0.12)" />
        {dias.map((d, i) => {
          const x = 8 + paso * i + (paso - ancho) / 2
          const alto = d.total === 0 ? 0 : Math.max(4, ((base - tope) * d.total) / max)
          return (
            <g key={i}>
              {d.total === 0 ? (
                <rect x={x} y={base - 2} width={ancho} height="2" rx="1" fill="rgba(255,255,255,0.18)" />
              ) : (
                <>
                  <rect x={x} y={base - alto} width={ancho} height={alto} rx="6" fill="url(#g-act)" />
                  <text x={x + ancho / 2} y={base - alto - 5} textAnchor="middle" fontSize="11" fontWeight="600" fill="#e3e9ef">
                    {d.total}
                  </text>
                </>
              )}
              <text x={x + ancho / 2} y={H - 6} textAnchor="middle" fontSize="10.5" fill="#8d9ab0">
                {d.etiqueta}
              </text>
            </g>
          )
        })}
      </svg>
    </figure>
  )
}

export interface Segmento {
  clave: string
  etiqueta: string
  valor: number
  color: string
}

/** Barra segmentada del estado de las tarjetas, con leyenda y cantidades. */
export function BarraEstados({ segmentos, titulo, vacio }: { segmentos: Segmento[]; titulo: string; vacio: string }) {
  const total = segmentos.reduce((s, x) => s + x.valor, 0)
  const resumen = segmentos.map((s) => `${s.etiqueta}: ${s.valor}`).join(', ')
  return (
    <figure>
      <figcaption className="mb-3 text-sm font-medium">{titulo}</figcaption>
      {total === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-4 text-sm text-mute">{vacio}</p>
      ) : (
        <>
          <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-raised" role="img" aria-label={`${titulo}: ${resumen}`}>
            {segmentos
              .filter((s) => s.valor > 0)
              .map((s) => (
                <span key={s.clave} style={{ width: `${(s.valor / total) * 100}%`, background: s.color }} />
              ))}
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {segmentos.map((s) => (
              <li key={s.clave} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.color }} aria-hidden="true" />
                <span className="text-mute">{s.etiqueta}</span>
                <span className="ml-auto font-semibold tabular-nums">{s.valor}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </figure>
  )
}

export const textoTotal = (plantilla: string, n: number) => fmt(plantilla, { n })

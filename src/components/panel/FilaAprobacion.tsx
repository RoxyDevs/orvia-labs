import { ChevronDown } from 'lucide-react'
import { decidir, reabrir } from '@/app/[lang]/panel/acciones'
import type { Dictionary } from '@/i18n/dictionaries/es'

interface Base {
  id: string
  canal: string
  titulo: string
  t: Dictionary['panel']
}

const canalDe = (t: Dictionary['panel'], canal: string) =>
  (t.channels as Record<string, string>)[canal] ?? t.channels.otro

/** Tarjeta pendiente: cerrada muestra canal y título; abierta, el texto y los tres botones. */
export function FilaPendiente({ id, canal, titulo, contenido, t, puedeDecidir }: Base & { contenido: string; puedeDecidir: boolean }) {
  return (
    <details className="group rounded-xl border border-line transition-colors open:bg-raised/40">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="shrink-0 rounded-full bg-raised px-2.5 py-1 text-xs text-mute">{canalDe(t, canal)}</span>
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{titulo}</span>
        <ChevronDown size={16} className="shrink-0 text-mute transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="px-4 pb-4">
        <p className="whitespace-pre-wrap text-sm text-mute">{contenido}</p>
        {puedeDecidir && (
          <form action={decidir} className="mt-4 flex flex-wrap gap-2">
            <input type="hidden" name="id" value={id} />
            <button name="estado" value="aprobada" className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-night">{t.approve}</button>
            <button name="estado" value="cambios" className="rounded-full border border-line px-4 py-2 text-sm hover:bg-raised">{t.changes}</button>
            <button name="estado" value="rechazada" className="rounded-full border border-line px-4 py-2 text-sm hover:bg-raised">{t.reject}</button>
          </form>
        )}
      </div>
    </details>
  )
}

const COLOR_ESTADO: Record<string, string> = { aprobada: '#a7d8c7', cambios: '#f5b84a', rechazada: '#ff6b81' }

/** Tarjeta ya decidida: estado a la vista y botón para reabrirla. */
export function FilaDecidida({ id, canal, titulo, estado, t, puedeDecidir }: Base & { estado: string; puedeDecidir: boolean }) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COLOR_ESTADO[estado] ?? '#8e968f' }} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{titulo}</p>
        <p className="text-xs text-mute">
          {canalDe(t, canal)} · {(t.decided.states as Record<string, string>)[estado] ?? estado}
        </p>
      </div>
      {puedeDecidir && (
        <form action={reabrir}>
          <input type="hidden" name="id" value={id} />
          <button className="rounded-full border border-line px-4 py-1.5 text-sm hover:bg-raised">{t.decided.reopen}</button>
        </form>
      )}
    </li>
  )
}

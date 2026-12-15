import type { Metadata } from 'next'
import { ChevronDown } from 'lucide-react'
import { cargarContexto } from '@/lib/panel/contexto'
import { FilaDecidida, FilaPendiente } from '@/components/panel/FilaAprobacion'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n'

export const dynamic = 'force-dynamic'

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const params = await props.params;
  if (!isLocale(params.lang)) return {}
  return { title: getDictionary(params.lang).panel.shell.approvals }
}

export default async function AprobacionesPage(props: { params: Promise<{ lang: string }> }) {
  const params = await props.params;
  const { t, supabase, cuenta, puedeDecidir } = await cargarContexto(params.lang)
  if (!cuenta) return null

  const [{ data: pendientes }, { data: decididas }] = await Promise.all([
    supabase.from('aprobaciones').select('id, canal, titulo, contenido').eq('cuenta_id', cuenta.id)
      .eq('estado', 'pendiente').order('creada_en', { ascending: false }).limit(50),
    supabase.from('aprobaciones').select('id, canal, titulo, estado').eq('cuenta_id', cuenta.id)
      .neq('estado', 'pendiente').order('decidida_en', { ascending: false }).limit(30),
  ])

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">{t.shell.approvals}</h1>
        <p className="mt-2 text-sm text-mute">{t.toApproveText}</p>
      </header>

      <section className="card p-5 sm:p-6" aria-labelledby="t-aprob-h">
        <h2 id="t-aprob-h" className="text-lg font-semibold">{t.toApprove}</h2>
        {pendientes && pendientes.length > 0 ? (
          <div className="mt-4 space-y-2">
            {pendientes.map((a) => (
              <FilaPendiente key={a.id} id={a.id} canal={a.canal} titulo={a.titulo} contenido={a.contenido} t={t} puedeDecidir={puedeDecidir} />
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-xl border border-dashed border-line p-5 text-center text-sm text-mute">{t.nothing}</p>
        )}
      </section>

      <details className="card group">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 sm:p-6 [&::-webkit-details-marker]:hidden">
          <span>
            <span className="block text-lg font-semibold">{t.decided.title}</span>
            <span className="mt-1 block text-sm text-mute">{t.decided.text}</span>
          </span>
          <ChevronDown size={18} className="shrink-0 text-mute transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="border-t border-line px-5 pb-3 sm:px-6">
          {decididas && decididas.length > 0 ? (
            <ul className="divide-y divide-line">
              {decididas.map((d) => (
                <FilaDecidida key={d.id} id={d.id} canal={d.canal} titulo={d.titulo} estado={d.estado} t={t} puedeDecidir={puedeDecidir} />
              ))}
            </ul>
          ) : (
            <p className="py-4 text-sm text-mute">{t.decided.empty}</p>
          )}
        </div>
      </details>
    </div>
  )
}

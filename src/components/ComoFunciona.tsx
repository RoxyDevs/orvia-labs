const steps = [
  {
    title: 'Nos contás quién sos',
    text: 'Por WhatsApp o email: qué vendés, cómo atendés hoy y qué te quita más tiempo.',
  },
  {
    title: 'Configuramos tu equipo',
    text: 'Cargamos la información de tu negocio o tu marca y dejamos listos los agentes que elegiste.',
  },
  {
    title: 'Probás y aprobás',
    text: 'Tenés 3 días gratis para probar. Vos revisás las respuestas y los textos antes de que salgan a tus clientes.',
  },
  {
    title: 'Suscripción simple',
    text: 'Pagás con el medio disponible en tu país. En el plan mensual podés cancelar cuando quieras.',
  },
]

export default function ComoFunciona() {
  return (
    <section id="como-funciona" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-24">
      <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">Cómo empezar.</h2>
      <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <li key={s.title} className="relative">
            <span className="text-aurora text-4xl font-semibold tabular-nums">{String(i + 1).padStart(2, '0')}</span>
            <h3 className="mt-3 text-base font-semibold">{s.title}</h3>
            <p className="mt-2 text-sm text-mute">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

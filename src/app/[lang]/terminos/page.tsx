import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import LegalPage from '@/components/LegalPage'
import { brand } from '@/config/brand'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n'
import { alternatesFor } from '@/i18n/seo'
import { trial } from '@/config/services'

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const params = await props.params;
  if (!isLocale(params.lang)) return {}
  return { title: 'Términos del servicio', alternates: alternatesFor(params.lang, '/terminos') }
}

export default async function TerminosPage(props: { params: Promise<{ lang: string }> }) {
  const params = await props.params;
  if (!isLocale(params.lang)) notFound()
  const contacto = brand.contactEmail ? `a ${brand.contactEmail}` : 'por los canales de contacto del sitio'
  return (
    <LegalPage lang={params.lang} t={getDictionary(params.lang)} title="Términos del servicio" updated="noviembre de 2026">
      <section>
        <h2>1. Quién presta el servicio</h2>
        <p>
          {brand.descriptor} es un servicio prestado por {brand.legalName ?? brand.founder.fullName}
          {brand.cuit ? ` (CUIT ${brand.cuit})` : ''}, con domicilio en {brand.location}. Al crear una cuenta o
          contratar un plan aceptás estos términos y la política de privacidad. Si no estás de acuerdo, no uses el servicio.
        </p>
      </section>

      <section>
        <h2>2. Tu cuenta</h2>
        <ul>
          <li>Tenés que ser mayor de 18 años y darnos datos verdaderos.</li>
          <li>Cuidá tus credenciales y el segundo factor de acceso. Lo que se haga desde tu cuenta se considera hecho por vos, salvo que nos avises a tiempo de un uso no autorizado.</li>
          <li>Por ahora el servicio no está disponible para organismos públicos ni para uso político o electoral.</li>
        </ul>
      </section>

      <section>
        <h2>3. Qué incluye el servicio y cómo funcionan los agentes de IA</h2>
        <p>
          Cada plan describe en el sitio qué incluye y sus límites (por ejemplo, la cantidad de conversaciones o de
          generaciones por período). Los asistentes y agentes son sistemas de inteligencia artificial y se presentan
          como tales. Pueden equivocarse, inventar datos o redactar algo que no refleje tu negocio.
        </p>
        <p className="mt-3">
          Por eso el servicio está pensado con supervisión humana: lo que el agente propone queda pendiente hasta que vos
          lo aprobás, y podés pausar los agentes o pasar una conversación a una persona. Revisar y aprobar es
          tu responsabilidad. Lo que producen los agentes no es asesoramiento legal, médico, contable, financiero ni de
          ningún otro tipo profesional.
        </p>
      </section>

      <section>
        <h2>4. Tu responsabilidad sobre el contenido y el uso</h2>
        <p>Quien contrata es responsable de lo que se publica o se envía en su nombre, y de:</p>
        <ul>
          <li>Tener los derechos sobre los textos, imágenes, marcas, música y datos que cargás o aprobás.</li>
          <li>Declarar la publicidad o los acuerdos pagos y no afirmar que usaste un producto que no probaste ni inventar resultados, testimonios o precios.</li>
          <li>Tener el consentimiento necesario para escribirle a tus clientes, y no enviar mensajes masivos no solicitados.</li>
          <li>Cumplir las políticas de las plataformas que uses (WhatsApp/Meta, Instagram, TikTok y otras) y la normativa aplicable a tu actividad.</li>
          <li>No cargar datos sensibles (de salud, bancarios, contraseñas o documentos de identidad) salvo que sea imprescindible y estés autorizado a hacerlo.</li>
        </ul>
        <p className="mt-3">
          No se puede usar el servicio para suplantar personas, engañar, acosar, difundir contenido ilícito o violar derechos de terceros.
        </p>
      </section>

      <section>
        <h2>5. Plataformas y proveedores de terceros</h2>
        <p>
          El servicio depende de plataformas de terceros (WhatsApp, redes sociales, proveedores de inteligencia artificial,
          de pagos y de alojamiento) que pueden cambiar sus reglas, sus precios o su disponibilidad, o suspender una cuenta,
          sin que podamos evitarlo. Sus costos propios, como la tarifa de mensajes de WhatsApp, no están incluidos y se
          pagan por separado.
        </p>
      </section>

      <section>
        <h2>6. Datos personales</h2>
        <p>
          Si cargás datos de tus propios clientes, vos sos quien decide para qué se usan, y nosotros los tratamos por
          tu cuenta y solo para prestarte el servicio. Cómo lo hacemos se explica en la política de privacidad. No usamos tu
          contenido para entrenar modelos propios.
        </p>
      </section>

      <section>
        <h2>7. Propiedad intelectual</h2>
        <ul>
          <li>Tus materiales y los contenidos que apruebes siguen siendo tuyos. Nos das una licencia limitada para procesarlos y mostrarlos solo para prestarte el servicio.</li>
          <li>El software, la marca, los diseños y las plantillas de Orvia son nuestros. Contratar el servicio no te los transfiere.</li>
          <li>Las salidas de la inteligencia artificial pueden parecerse a otras y no garantizamos que sean únicas ni que estén libres de reclamos de terceros.</li>
        </ul>
      </section>

      <section>
        <h2>8. Planes, prueba gratis y pagos</h2>
        <ul>
          <li>Cada negocio tiene una prueba gratis de {trial.days} días desde que crea su cuenta, sin cargar tarjeta. Cuando termina, para seguir usando los agentes hace falta elegir un plan; el cobro empieza recién cuando te suscribís.</li>
          <li>Los precios de referencia están en dólares estadounidenses. El cobro se hace con el medio de pago que elijas. Cuando se cobra en pesos, el monto se calcula con la cotización informada al contratar y se mantiene mientras dure esa suscripción.</li>
          <li>Podemos cambiar los precios con aviso por escrito de al menos 30 días. Si no estás de acuerdo, podés cancelar sin costo antes de que el cambio rija.</li>
          <li>El plan anual se paga por adelantado, equivale a 10 meses de servicio y mantiene el precio durante el año contratado.</li>
          <li>
            Oferta Black November: los primeros 10 clientes que inicien su suscripción hasta el 30 de noviembre de 2026,
            a las 23:59 (hora de Argentina), tienen la puesta en marcha sin costo y el precio de su plan congelado por 12
            meses desde la contratación. Los cupos se asignan por orden de contratación y la oferta termina al agotarse o
            al llegar la fecha, lo que ocurra primero.
          </li>
          <li>Emitimos el comprobante que corresponda según la normativa fiscal vigente.</li>
        </ul>
      </section>

      <section>
        <h2>9. Renovación, baja y arrepentimiento</h2>
        <ul>
          <li>Las suscripciones se renuevan en cada período hasta que las canceles. Podés darte de baja cuando quieras desde la sección Plan del panel o escribiéndonos; no hay permanencia mínima ni penalidad. La baja rige desde el siguiente período de facturación.</li>
          <li>Si contratás como consumidor o consumidora, tenés derecho a arrepentirte dentro del plazo que fija la normativa de defensa del consumidor, y te devolvemos lo pagado por el mismo medio. Nos escribís y confirmamos tu pedido dentro de las 24 horas con un código de seguimiento.</li>
          <li>En el plan anual, si cancelás antes de que termine el año, no se reintegra el período ya usado, salvo que corresponda por ley.</li>
        </ul>
      </section>

      <section>
        <h2>10. Suspensión y cierre</h2>
        <p>
          Podemos suspender o cerrar una cuenta si se usa en contra de estos términos, de las políticas de las plataformas
          o de la ley, o si hay riesgo para otras personas. Cuando sea posible, avisamos antes. También podemos pausar los
          agentes de una cuenta de inmediato ante un uso riesgoso. Al cerrarse la cuenta podés pedir tus datos y, pasado el
          plazo de conservación que exija la ley, los eliminamos.
        </p>
      </section>

      <section>
        <h2>11. Disponibilidad y cambios en el servicio</h2>
        <p>
          Hacemos nuestro mejor esfuerzo para que el servicio funcione de forma continua, pero puede haber interrupciones por
          mantenimiento o por fallas propias o de terceros. No prometemos una disponibilidad determinada. Podemos mejorar,
          modificar o retirar funciones; si retiramos una que contrataste, te lo avisamos con anticipación y podés cancelar.
        </p>
      </section>

      <section>
        <h2>12. Límites de responsabilidad</h2>
        <p>
          No garantizamos resultados comerciales específicos (ventas, seguidores, alcance, clientes). En la medida en que la
          ley lo permita, no respondemos por daños indirectos, lucro cesante ni pérdida de oportunidades, ni por lo que ocurra
          por fallas de terceros, por contenidos que aprobaste o por un uso del servicio contrario a estos términos.
        </p>
        <p className="mt-3">
          Si contratás como empresa o profesional, nuestra responsabilidad total por cualquier reclamo se limita al monto
          que pagaste en los 12 meses anteriores al hecho, y vos mantenés indemne a Orvia frente a reclamos de terceros por
          los contenidos que cargaste o aprobaste o por un uso indebido de tu cuenta.
        </p>
        <p className="mt-3">
          Nada de esto limita la responsabilidad que la ley no permite limitar, como la derivada de dolo o culpa grave, ni los
          derechos irrenunciables de las personas consumidoras.
        </p>
      </section>

      <section>
        <h2>13. Cambios en estos términos</h2>
        <p>
          Podemos actualizar estos términos y te avisaremos con al menos 30 días de anticipación cuando el cambio te afecte. Si
          seguís usando el servicio después de esa fecha, lo aceptás; si no, podés cancelar antes sin costo.
        </p>
      </section>

      <section>
        <h2>14. Ley aplicable, reclamos y contacto</h2>
        <p>
          Estos términos se rigen por las leyes de la República Argentina. Antes de iniciar un reclamo judicial, intentemos
          resolverlo por contacto directo. Si sos consumidor o consumidora, podés elegir el tribunal de tu domicilio y acudir
          a los organismos de defensa del consumidor. Para empresas y profesionales, intervienen los tribunales ordinarios
          de la ciudad de Rosario, Santa Fe.
        </p>
        <p className="mt-3">
          Para consultas, reclamos, bajas o arrepentimiento escribinos {contacto}. Atendemos de lunes a viernes en horario comercial (hora de Argentina).
        </p>
      </section>
    </LegalPage>
  )
}

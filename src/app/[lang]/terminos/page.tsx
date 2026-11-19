import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import LegalPage from '@/components/LegalPage'
import { brand } from '@/config/brand'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n'
import { alternatesFor } from '@/i18n/seo'
import { trial } from '@/config/services'

export function generateMetadata({ params }: { params: { lang: string } }): Metadata {
  if (!isLocale(params.lang)) return {}
  return { title: 'Términos del servicio', alternates: alternatesFor(params.lang, '/terminos') }
}

export default function TerminosPage({ params }: { params: { lang: string } }) {
  if (!isLocale(params.lang)) notFound()
  return (
    <LegalPage lang={params.lang} t={getDictionary(params.lang)} title="Términos del servicio" updated="noviembre de 2026">
      <section>
        <h2>1. Quién presta el servicio</h2>
        <p>
          {brand.descriptor} es un servicio prestado por {brand.founder.fullName}, con domicilio en{' '}
          {brand.location}. Al contratar cualquiera de los planes aceptás estos términos.
        </p>
      </section>

      <section>
        <h2>2. Qué incluye el servicio</h2>
        <p>
          Cada plan describe en el sitio qué incluye y sus límites (por ejemplo, la cantidad de
          conversaciones o de ejecuciones por mes). Los asistentes y agentes son sistemas de inteligencia
          artificial, y así se presentan ante tus clientes y ante vos. Pueden cometer errores: por eso vos
          aprobás los contenidos antes de publicarlos y podés pedir que una conversación pase a una persona.
        </p>
      </section>

      <section>
        <h2>3. Precios y pagos</h2>
        <ul>
          <li>Cada plan incluye una prueba gratis de {trial.days} días, una por negocio. Si cancelás antes de que termine, no se cobra; si no, comienza la suscripción.</li>
          <li>Los precios están expresados en dólares estadounidenses. El cobro se hace con el medio de pago que elijas, en la moneda y al tipo de cambio que aplique ese proveedor.</li>
          <li>Los precios pueden actualizarse, con aviso por escrito de al menos 30 días.</li>
          <li>El plan anual se paga por adelantado, equivale a 10 meses de servicio y mantiene el precio durante el año contratado.</li>
          <li>
            Oferta Black November: los primeros 10 clientes que inicien su suscripción hasta el 30 de noviembre de
            2026, a las 23:59 (hora de Argentina), tienen la puesta en marcha sin costo y el precio de su plan
            congelado por 12 meses desde la contratación. Los cupos se asignan por orden de contratación y la
            oferta termina al agotarse o al llegar la fecha, lo que ocurra primero.
          </li>
          <li>Los costos que cobran terceros, como la tarifa de mensajes de WhatsApp (Meta), no están incluidos y se pagan por separado.</li>
        </ul>
      </section>

      <section>
        <h2>4. Cancelación</h2>
        <p>
          En el plan mensual podés cancelar cuando quieras, desde tu suscripción o escribiéndonos, y no
          hay permanencia mínima. La cancelación rige desde el siguiente período de facturación. En el
          plan anual, si cancelás antes de que termine el año, no se reintegra el período ya pagado salvo
          que corresponda por ley.
        </p>
      </section>

      <section>
        <h2>5. Uso responsable</h2>
        <p>
          El servicio no puede usarse para suplantar a otras personas, difundir información falsa ni enviar
          mensajes masivos sin consentimiento. Quien contrata es responsable de lo que se publica o se envía
          en su nombre y de cumplir las normas que correspondan, incluidas las de WhatsApp (Meta) y, cuando
          aplique, la normativa electoral y de publicidad.
        </p>
      </section>

      <section>
        <h2>6. Tu información</h2>
        <p>
          Sos responsable de que la información y los contenidos que nos entregues se puedan usar para dar
          el servicio. El tratamiento de datos personales se explica en la política de privacidad.
        </p>
      </section>

      <section>
        <h2>7. Límites de responsabilidad</h2>
        <p>
          Hacemos nuestro mejor esfuerzo para que el servicio funcione de forma continua, pero depende de
          plataformas de terceros (WhatsApp, redes sociales, proveedores de IA y de pagos) que pueden
          cambiar o fallar. No garantizamos resultados comerciales específicos.
        </p>
      </section>

      <section>
        <h2>8. Cambios y consultas</h2>
        <p>
          Podemos actualizar estos términos y te avisaremos con anticipación cuando el cambio te afecte.
          Para cualquier duda escribinos
          {brand.contactEmail ? ` a ${brand.contactEmail}` : ' por los canales de contacto del sitio'}.
        </p>
      </section>
    </LegalPage>
  )
}

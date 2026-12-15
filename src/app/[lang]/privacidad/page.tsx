import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import LegalPage from '@/components/LegalPage'
import { brand } from '@/config/brand'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n'
import { alternatesFor } from '@/i18n/seo'

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const params = await props.params;
  if (!isLocale(params.lang)) return {}
  return { title: 'Política de privacidad', alternates: alternatesFor(params.lang, '/privacidad') }
}

export default async function PrivacidadPage(props: { params: Promise<{ lang: string }> }) {
  const params = await props.params;
  if (!isLocale(params.lang)) notFound()
  return (
    <LegalPage lang={params.lang} t={getDictionary(params.lang)} title="Política de privacidad" updated="noviembre de 2026">
      <section>
        <h2>1. Responsable</h2>
        <p>
          El responsable del tratamiento de los datos es {brand.founder.fullName}, con domicilio en{' '}
          {brand.location}
          {brand.contactEmail ? `, contacto: ${brand.contactEmail}` : ''}.
        </p>
      </section>

      <section>
        <h2>2. Qué datos tratamos</h2>
        <ul>
          <li>Datos de contacto y de tu negocio que nos das al consultar o contratar.</li>
          <li>Datos de pago, que procesan Mercado Pago y PayPal. Nosotros no guardamos números de tarjeta.</li>
          <li>Las conversaciones y la información que procesa el asistente cuando lo configurás para atender a tus clientes.</li>
        </ul>
      </section>

      <section>
        <h2>3. Para qué los usamos</h2>
        <p>
          Para prestar el servicio que contrataste, cobrarlo, darte soporte y mejorar su funcionamiento.
          No vendemos datos personales ni los usamos para fines ajenos al servicio.
        </p>
      </section>

      <section>
        <h2>4. Con quién los compartimos</h2>
        <p>
          Con los proveedores necesarios para operar: la plataforma de mensajería (Meta/WhatsApp), los
          medios de pago, los proveedores de modelos de inteligencia artificial y el alojamiento del sitio.
          Algunos de ellos pueden estar fuera de tu país.
        </p>
      </section>

      <section>
        <h2>5. Tus derechos</h2>
        <p>
          Podés pedir acceso, rectificación, actualización o supresión de tus datos escribiéndonos
          {brand.contactEmail ? ` a ${brand.contactEmail}` : ' por los canales de contacto del sitio'}. Si sos
          cliente y cargás datos de tus propios clientes en el servicio, sos responsable de contar con su
          consentimiento para ese tratamiento.
        </p>
        <p className="mt-3">
          La Agencia de Acceso a la Información Pública es el órgano de control de la Ley 25.326 de
          Protección de los Datos Personales y atiende denuncias y reclamos por incumplimientos. Si estás en otro país de Latinoamérica, también respetamos los derechos que reconozca la ley de protección de datos de tu país.
        </p>
      </section>

      <section>
        <h2>6. Cuando cargás datos de tus clientes</h2>
        <p>
          Si usás el servicio para atender o contactar a tus propios clientes, vos decidís para qué se usan sus datos y
          nosotros los tratamos por tu cuenta, solo para prestarte el servicio y bajo tus instrucciones. Cada negocio ve únicamente
          sus propios datos. No usamos ese contenido para entrenar modelos propios ni lo mezclamos con el de otras cuentas.
        </p>
      </section>

      <section>
        <h2>7. Inteligencia artificial</h2>
        <p>
          Los agentes usan modelos de inteligencia artificial de terceros para redactar propuestas y respuestas. No se toman
          decisiones con efectos legales sobre las personas solo por procesamiento automático: lo importante pasa por la
          revisión de una persona. Evitá cargar datos sensibles (de salud, bancarios, contraseñas) en el servicio.
        </p>
      </section>

      <section>
        <h2>8. Transferencias a otros países</h2>
        <p>
          Algunos proveedores (alojamiento, inteligencia artificial, mensajería, pagos) tratan datos en servidores fuera de
          Argentina. Elegimos proveedores que ofrecen medidas de seguridad razonables y condiciones comerciales de tratamiento de datos.
        </p>
      </section>

      <section>
        <h2>9. Conservación y seguridad</h2>
        <p>
          Conservamos los datos mientras dure el servicio y el tiempo que exija la ley. Aplicamos medidas
          razonables de seguridad, como el acceso protegido con verificación en dos pasos y el aislamiento de los datos de cada cuenta. Si ocurre un incidente de seguridad que te afecte, te lo informaremos.
        </p>
      </section>
    </LegalPage>
  )
}

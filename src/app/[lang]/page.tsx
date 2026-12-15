import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import LaunchBanner from '@/components/LaunchBanner'
import BlackNovemberPopup from '@/components/BlackNovemberPopup'
import Navbar from '@/components/Navbar'
import Hero from '@/components/Hero'
import Servicios from '@/components/Servicios'
import Equipo from '@/components/Equipo'
import Simulador from '@/components/Simulador'
import ComoFunciona from '@/components/ComoFunciona'
import Faq from '@/components/Faq'
import Contacto from '@/components/Contacto'
import Footer from '@/components/Footer'
import AsistenteFaq from '@/components/AsistenteFaq'
import { isLocale, localeInfo } from '@/i18n/config'
import { getDictionary } from '@/i18n'
import { alternatesFor } from '@/i18n/seo'

export async function generateMetadata(props: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const params = await props.params;
  if (!isLocale(params.lang)) return {}
  return { alternates: alternatesFor(params.lang, '/') }
}

export default async function HomePage(props: { params: Promise<{ lang: string }> }) {
  const params = await props.params;
  if (!isLocale(params.lang)) notFound()
  const lang = params.lang
  const t = getDictionary(lang)

  return (
    <>
      <LaunchBanner t={t.banner} />
      <Navbar lang={lang} t={t.nav} />
      <main>
        <Hero t={t.hero} assistant={t.assistant} team={t.team} />
        <Servicios lang={lang} t={t.services} />
        <Equipo t={t.team} />
        <Simulador lang={lang} t={t.sim} planName={t.services.plans['whatsapp-base'].name} />
        <ComoFunciona t={t.how} />
        <Faq t={t.faq} />
        <Contacto t={t.contact} waMessage={t.assistant.waMessage} />
      </main>
      <Footer lang={lang} t={t.footer} tagline={t.meta.tagline} />
      <BlackNovemberPopup t={t.popup} intl={localeInfo[lang].intl} ctaHref="#servicios" />
      <AsistenteFaq t={t.assistant} faq={t.faq} />
    </>
  )
}

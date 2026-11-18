import LaunchBanner from '@/components/LaunchBanner'
import Navbar from '@/components/Navbar'
import Hero from '@/components/Hero'
import Servicios from '@/components/Servicios'
import Equipo from '@/components/Equipo'
import ComoFunciona from '@/components/ComoFunciona'
import Faq from '@/components/Faq'
import Contacto from '@/components/Contacto'
import Footer from '@/components/Footer'
import AsistenteFaq from '@/components/AsistenteFaq'

export default function HomePage() {
  return (
    <>
      <LaunchBanner />
      <Navbar />
      <main>
        <Hero />
        <Servicios />
        <Equipo />
        <ComoFunciona />
        <Faq />
        <Contacto />
      </main>
      <Footer />
      <AsistenteFaq />
    </>
  )
}

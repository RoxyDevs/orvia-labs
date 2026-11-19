import { notFound } from 'next/navigation'

/** Cualquier ruta que no exista cae acá y muestra el 404 del idioma. */
export default function CatchAll() {
  notFound()
}

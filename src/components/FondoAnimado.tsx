/**
 * Fondo animado de la página: luces de aurora que flotan despacio detrás del contenido.
 * Solo usa CSS (transformaciones aceleradas por la GPU), sin librerías ni imágenes.
 * Si la persona pidió menos movimiento en su sistema, queda quieto.
 */
export default function FondoAnimado() {
  return (
    <div className="fondo-animado" aria-hidden="true">
      <span className="fondo-luz fondo-luz-1" />
      <span className="fondo-luz fondo-luz-2" />
      <span className="fondo-luz fondo-luz-3" />
      <span className="fondo-rejilla" />
    </div>
  )
}

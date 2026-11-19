# Precios y mercado

Resumen de la investigación de mercado del 17 de noviembre de 2026 que respalda `src/config/services.ts`.
Los precios de terceros pueden haber cambiado: revalidalos en la página oficial de cada empresa antes de
publicar cualquier comparación.

## Lo que se encontró

- El asistente de WhatsApp a USD 29 con IA incluida y puesta en marcha hecha por una persona queda por
  debajo de los competidores argentinos directos: Botias desde USD 49 (unas 200 conversaciones) y Awam desde
  ARS 75.950 (300 conversaciones).
- Plataformas con IA incluida y onboarding: USD 99 a 259 por mes (Aurora Inbox, Wasapi, Leadsales, Botmaker,
  Cliengo Business).
- Un community manager en Argentina cobra entre ARS 120.000 y ARS 650.000 por mes.
- Las boutiques de automatización publican proyectos desde USD 1.200 a 1.500 y abonos desde USD 800 por mes.
- No se encontró un paquete publicado de atención, contenido y automatización por menos de USD 400 por mes.
- Cobrar en pesos evita al cliente el IVA digital y las percepciones de un SaaS extranjero pagado con tarjeta.

## Riesgo de margen: costos de Meta

Según la investigación, desde el 1 de octubre de 2026 Meta cobra los mensajes de servicio de WhatsApp después de
los primeros 1.000 gratis por número y por mes, a unos USD 0,026 por mensaje en Argentina. Con unas 4 respuestas
por conversación, 100 conversaciones extra cuestan unos USD 10 a 12 solo en Meta. La IA cuesta menos de USD 0,02
por conversación con modelos económicos.

Por eso el excedente se publica en **USD 12 cada 100 conversaciones con la tarifa de Meta aparte**. Si decidís
absorber el costo de Meta, el excedente debería ser de unos USD 18 cada 100.

**Antes de lanzar:** descargá la tarifa oficial de Meta para Argentina (los valores de la investigación salen
de terceros que la reproducen) y medí el costo real con tus primeras 50 conversaciones.

## Pendientes de decisión

- Pack Pyme: USD 149 para los 10 fundadores y USD 179 de lista.
- Módulos "Próximamente": cobros en el chat, recordatorios de turnos y respuestas a reseñas. Se muestran como
  próximamente porque todavía no existen. Pasalos a `available: true` cuando estén listos.
- Moneda: precios en USD para toda Latinoamérica, con aviso de 30 días ante cualquier ajuste.
- Prueba gratis de 3 días. Recomendación: pedir el medio de pago desde el inicio y limitar la prueba a un
  tope de conversaciones (por ejemplo, 50) para que la prueba no te cueste más de lo previsto.
- Los datos de mercado de esta investigación son de Argentina. Antes de abrir otros países, relevá la
  competencia y la tarifa de Meta de cada uno.

## Comparativa pública en la web

La sección de planes muestra "Lo que pagarías por separado" con rangos de mercado sin nombrar empresas
(plataformas de atención con IA, agencias de automatización, community manager en Argentina). Los números salen
de la investigación de arriba (noviembre de 2026). Si cambian, se editan en `compare` de cada diccionario
(`src/i18n/dictionaries/*.ts`). Regla: solo rangos que se puedan comprobar en páginas públicas, nunca inflados.

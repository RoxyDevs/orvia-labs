# Segmento 1: creadores (influencers y creadores UGC)

Estado: borrador para validar. Todo lo de abajo son hipótesis hasta hablar con 3 a 5 personas de cada perfil.

## Dos perfiles distintos

| | Influencer | Creador UGC |
|---|---|---|
| Qué vende | Su audiencia y su influencia | Videos y fotos hechos para que la marca los use |
| Quién es su cliente | Marcas y seguidores | Marcas (el contenido no sale de su cuenta) |
| Qué le cuesta tiempo | Ideas, guiones, constancia, responder mensajes | Conseguir marcas, pitchear, ordenar briefs, entregas y cobros |
| Qué mide | Retención, alcance, crecimiento | Pedidos ganados, horas por proyecto, recompra |

## Qué haría Orvia por cada uno (siempre con aprobación humana)

**Para ambos: ganchos y guiones**
- Por cada idea, 3 aperturas distintas (curiosidad, ruptura de patrón, afirmación fuerte o dolor reconocible), pensadas para entenderse **sin sonido**: texto en pantalla y primer plano.
- Guion con estructura: gancho, cambio a mitad del video (la zona de los segundos 10 a 25 es donde más se cae), pago de la promesa y cierre corto.
- Una nota de qué medir después (retención a los 3 segundos y completitud) para aprender de lo publicado.

**Para influencers**
- Calendario semanal con variedad de formatos.
- Reutilización de una idea en Reels, TikTok y publicaciones.
- Respuestas sugeridas a comentarios y mensajes frecuentes.
- Propuesta a marcas con tarifario por alcance.

**Para creadores UGC**
- Mensaje de contacto a marcas con 4 partes: necesidad observada, entregable concreto, una muestra, pregunta sobre quién maneja el presupuesto. Un solo seguimiento a los 5 días hábiles; si no responde, se corta.
- Ayuda para armar el tarifario **por alcance** (cantidad de videos, duración, versiones, revisiones, material en bruto, publicación, derechos de uso). No inventamos precios: el creador carga los suyos.
- Checklist de brief y de derechos de uso (orgánico, publicidad paga, edición, exclusividad, portfolio). Es una lista para ordenar la conversación, no asesoramiento legal.
- Tablero simple: marca, estado (contactada, respondió, brief, entregado, cobrado), fechas y montos.

## Lo que Orvia no hace en este segmento
- No promete viralidad ni resultados: la mejor evidencia pública sobre ganchos es de autores con muestras chicas y sin control. Los ganchos son hipótesis para probar.
- No inventa testimonios, resultados, métricas ni clientes.
- No publica ni envía nada sin aprobación. La publicación automática por API llega después de validar.
- No automatiza mensajes directos desde el navegador (las plataformas lo prohíben).
- Recuerda declarar la publicidad paga y no afirmar que usó un producto que no probó.
- Advierte sobre estafas frecuentes: quien pide dinero, contraseñas o códigos de acceso no es un cliente.

## Cambios técnicos necesarios (en orden)
1. **Perfil de creador** (migración 0007): tipo (influencer o UGC), nicho, plataformas, objetivo, formatos que domina y si da la cara. Se suma al perfil actual.
2. **Agente de Contenido v2**: salida estructurada con 3 aperturas por idea, guion con las partes de arriba y nota de medición. La salida se valida y queda "pendiente" como hoy.
3. **Registro de resultados**: el creador anota a mano la retención y completitud de lo publicado, para que el agente ajuste. Sin APIs al principio.
4. **UGC: contacto a marcas, tarifario por alcance y tablero** (tabla propia con RLS).
5. **Calendario** semanal con aprobación.
6. **Publicación por API** (Instagram y TikTok) solo después de las aprobaciones de las plataformas.

## Preguntas para entrevistar (15 minutos)
1. ¿Cuánto tiempo por semana te lleva pensar qué publicar y escribirlo?
2. ¿Qué parte del proceso evitás o postergás?
3. ¿Qué herramientas usás hoy (y cuánto pagás)?
4. ¿Cómo conseguiste tus últimas dos marcas o clientes? (UGC)
5. ¿Qué te quita más tiempo en un proyecto además de grabar? (UGC)
6. ¿Qué te haría confiar en que una IA escribe cosas que suenan a vos?
7. ¿Cuánto pagarías por mes si te ahorrara 5 horas por semana?

## Fuentes consultadas (noviembre de 2026)
- [Hook Engineering: The Science of the First 3 Seconds (dev.to)](https://dev.to/bulkdl/hook-engineering-the-science-of-the-first-3-seconds-in-short-form-video-2026-2jp9): tipos de gancho; cifras propias del autor, sin control, y enlaza una herramienta propia.
- [Why 3-Second Hooks Are Overrated (autoclip.dev)](https://autoclip.dev/blog/why-3-second-hooks-are-overrated): la forma del video y la zona media importan; es opinión de un proveedor, sin datos.
- [How to find UGC clients and win paid projects (stackinfluence.com)](https://stackinfluence.com/blog/how-to-find-ugc-clients-and-win-paid-projects): estructura de pitch, portfolio, derechos de uso y errores comunes; los números del artículo son ilustrativos.

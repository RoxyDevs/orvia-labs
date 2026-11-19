# WhatsApp oficial para Orvia: guía de verificación en Meta

Objetivo: dejar lista la cuenta de Meta para conectar WhatsApp (API oficial) a Orvia Reception.
Conviene empezar ya: la verificación es lo que más tarda y no depende de nosotras.

## Qué necesitás tener a mano
- Un perfil personal de Facebook con historia (Meta suele rechazar cuentas de menos de 6 meses).
- Constancia de CUIT (ARCA/AFIP) con el nombre **exactamente** como figura, con tildes y mayúsculas.
- Un comprobante de domicilio **reciente** (menos de 3 meses) a nombre y domicilio del CUIT: factura de luz, agua, internet o resumen bancario.
- Un sitio web con datos reales de la empresa: orvia-ia.vercel.app sirve para empezar, pero un dominio propio con email de contacto lo hace más creíble.
- Un número de teléfono que reciba SMS o llamada. Ese número no puede estar usándose ya en la app común de WhatsApp (o hay que migrarlo).

## Pasos
1. Entrá a business.facebook.com y creá el **Business Manager** (administrador comercial) con el nombre legal, domicilio, teléfono y sitio web idénticos a tus documentos.
2. Seguridad del negocio → **Verificación del negocio**. Subí la constancia de CUIT y el comprobante de domicilio.
3. Esperá la revisión. Tiempos informados por terceros: 1 a 5 días hábiles, 3 a 7 en total si hay una corrección.
4. Si lo rechazan, el motivo más común es que el nombre o el domicilio no coinciden letra por letra con el documento. Corregí y reenviá a las 24-48 h.
5. Con el negocio verificado, creamos la app en Meta for Developers, agregamos el producto WhatsApp y registramos el número. Esa parte la hacemos juntas.

## Costos (a presupuestar)
Meta cobra por mensaje entregado, según categoría y país. Los mensajes que envía el cliente no se cobran.
- Marketing: el más caro. Utilidad, autenticación y servicio: más baratos.
- Referencia para Argentina que encontré (fuente de un proveedor, **aproximada**): marketing ~USD 0,086; utilidad, autenticación y servicio ~USD 0,022.
- Desde el 1 de octubre de 2026, las respuestas de servicio son gratis solo hasta 1.000 por mes y por número, y las de utilidad enviadas dentro de la ventana de 24 h ahora se cobran (según otra fuente de terceros).
- Antes de fijar precios hay que confirmar la tarifa oficial de Meta para Argentina. Regla de Orvia: el consumo de WhatsApp se traslada al cliente o se incluye en el precio. Nunca se vende a pérdida.

## Fuentes consultadas (de terceros, verificar contra Meta)
- https://www.aurorainbox.com/en/2026/05/14/what-is-meta-business-verification/
- https://www.chatdaddy.tech/blog/whatsapp-business-api-argentina
- https://www.dragapp.com/blog/whatsapp-business-api-pricing/

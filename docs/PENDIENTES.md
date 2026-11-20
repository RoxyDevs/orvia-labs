# Pendientes antes de publicar

## Datos de contacto
- [ ] Definir el email de contacto con el dominio nuevo y cargarlo en `NEXT_PUBLIC_CONTACT_EMAIL`.
- [ ] Cargar el número de WhatsApp en `NEXT_PUBLIC_WHATSAPP_NUMBER`.
- [ ] Cargar las URLs de TikTok, Instagram y LinkedIn cuando existan.

## Pagos
- [ ] Crear los 10 planes en Mercado Pago y cargar los enlaces (ver `CHECKOUT.md`).
- [ ] Probar un pago real de monto mínimo.
- [ ] PayPal: para vender en toda Latinoamérica probablemente sea necesario. Verificar la cuenta y que ofrezca
  suscripciones en Argentina.
- [ ] Configurar la prueba gratis de 3 días en cada plan de Mercado Pago y de PayPal.
- [ ] Confirmar si Mercado Pago puede cobrar a compradores de otros países con tu cuenta.

## Textos legales
- [ ] Revisar `/terminos` y `/privacidad`. Son textos base y no los revisó ningún abogado: conviene mostrarlos
  a tu contador o a una asesoría jurídica gratuita antes de lanzar.
- [ ] Averiguar si corresponde inscribir la base de datos de clientes (Ley 25.326).
- [ ] Al vender en otros países pueden aplicar sus leyes de datos personales y de consumo; revisarlo antes de
  hacer publicidad paga fuera de Argentina.

## Administración
- [ ] Confirmar con el contador la inscripción en ARCA y cómo se emite el comprobante de cada cobro.
- [ ] Cargar `legalName` y `cuit` en `src/config/brand.ts` solo cuando existan.
- [ ] Registrar la marca ORVIA en el INPI (clases 9, 35 y 42).

## Políticas a confirmar (el sitio ya las menciona)
- [ ] Plan mensual sin permanencia y cancelable cuando el cliente quiera.
- [ ] Prueba gratis de 3 días, una por negocio, con cancelación sin cargo antes de que termine.
- [ ] Aviso de 30 días antes de cada actualización trimestral de precios.
- [ ] Verificar las políticas vigentes de WhatsApp Business para asistentes con IA.

## Black November
- [ ] Cada vez que alguien contrate dentro de la oferta, sumar 1 a `slotsTaken` en `src/config/launch.ts` y subir el cambio. Si no vas a mantenerlo al día, poné `showSlots: false`.
- [ ] El precio congelado por 12 meses es un compromiso: no cambies el precio de un plan de un cliente de la oferta durante ese período.
- [ ] La puesta en marcha sin costo lleva tu tiempo de configuración: atendé los cupos de a uno.
- [ ] Revisar con tu contador cómo impactan los primeros cobros en el tope del monotributo social.


## Correos de novedades (en preparación)
Hecho: banner (`public/email/banner.jpg`) y plantilla (`src/lib/email/plantilla.ts`), sin envío.
Falta, en este orden:
- [ ] Dominio propio y casilla de envío (sin esto no se puede enviar correo de marketing confiable).
- [ ] Servicio de envío de correos y registros SPF, DKIM y DMARC en el dominio.
- [x] Casilla de consentimiento (sin tildar) al crear la cuenta, y interruptor en Panel > Plan. Se guarda cuándo se aceptó (migración 0007). Quien no la tildó o ya estaba registrada no recibe novedades: solo correos del servicio (prueba por vencer, cobros).
- [x] Baja: página `/baja-novedades` con enlace firmado y dirección `/api/novedades/baja` para la cabecera `List-Unsubscribe` (usa `cabecerasDeBaja` de la plantilla). Falta cargar `NEWSLETTER_SECRET` y `SUPABASE_SERVICE_ROLE_KEY` en Vercel.
- [ ] Revisión del texto legal del pie con el abogado (en Argentina, la Disposición DNPDP 4/2009 pide aviso del derecho de baja y una leyenda específica).
- [ ] Pantalla de envío solo para tu cuenta: la IA propone el borrador, vos aprobás y se envía por tandas con registro de lo enviado.

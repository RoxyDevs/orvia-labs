# Pendientes antes de publicar

## Datos de contacto
- [ ] Definir el email de contacto con el dominio nuevo y cargarlo en `NEXT_PUBLIC_CONTACT_EMAIL`.
- [ ] Cargar el número de WhatsApp en `NEXT_PUBLIC_WHATSAPP_NUMBER`.
- [ ] Cargar las URLs de TikTok, Instagram y LinkedIn cuando existan.

## Pagos
- [ ] Crear los 10 planes en Mercado Pago y cargar los enlaces (ver `CHECKOUT.md`).
- [ ] Probar un pago real de monto mínimo.
- [ ] PayPal, solo si la cuenta está verificada y ofrece suscripciones en Argentina.

## Textos legales
- [ ] Revisar `/terminos` y `/privacidad`. Son textos base y no los revisó ningún abogado: conviene mostrarlos
  a tu contador o a una asesoría jurídica gratuita antes de lanzar.
- [ ] Averiguar si corresponde inscribir la base de datos de clientes (Ley 25.326).

## Administración
- [ ] Confirmar con el contador la inscripción en ARCA y cómo se emite el comprobante de cada cobro.
- [ ] Cargar `legalName` y `cuit` en `src/config/brand.ts` solo cuando existan.
- [ ] Registrar la marca ORVIA en el INPI (clases 9, 35 y 42).

## Políticas a confirmar (el sitio ya las menciona)
- [ ] Plan mensual sin permanencia y cancelable cuando el cliente quiera.
- [ ] Aviso de 30 días antes de cada actualización trimestral de precios.
- [ ] Verificar las políticas vigentes de WhatsApp Business para asistentes con IA.

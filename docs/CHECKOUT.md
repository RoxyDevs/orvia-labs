# Cómo conectar los pagos

## Alcance: toda Latinoamérica

Orvia vende en toda la región, así que el medio de pago tiene que funcionar fuera de Argentina.
Antes de lanzar, confirmá en tu panel de Mercado Pago si tu cuenta argentina puede cobrar a compradores de
otros países. Si no, PayPal en dólares pasa a ser el medio principal para el resto de la región.

## Prueba gratis de 3 días

Al crear cada plan, configurá un período de prueba de 3 días, tanto en Mercado Pago como en PayPal.
Verificá que tu panel lo ofrezca: el nombre y el lugar de la opción cambian según la plataforma. Una prueba
con medio de pago cargado desde el inicio evita que se abuse de ella.

## Mercado Pago (en pesos, para Argentina)

Hacen falta 10 enlaces: 5 planes × mensual y anual.

1. Entrá a tu cuenta de Mercado Pago y creá un plan de suscripción por cada combinación.
2. Cargá el monto en pesos de cada uno. Referencia en USD (anual = 10 meses):

| Plan | Mensual (USD) | Anual (USD) |
| --- | --- | --- |
| Asistente de WhatsApp | 29 | 290 |
| Asistente Completo | 59 | 590 |
| Contenido con IA | 49 | 490 |
| Automatización de procesos | 79 | 790 |
| Pack Pyme (fundadores) | 149 | 1.490 |

3. Copiá el enlace de cada plan y pegalo en la variable que corresponde (nombres en `.env.example`).
4. Hacé una prueba real con un monto mínimo antes del lanzamiento.

El monto en pesos queda fijo en cada plan. Cada trimestre hay que recalcularlo y actualizar el plan.

## PayPal (opcional)

Solo cuando la cuenta esté verificada y confirmes que ofrece suscripciones en Argentina:

1. Creá los planes de suscripción y copiá los enlaces.
2. Cargalos en las variables `NEXT_PUBLIC_PAYPAL_*`.
3. Poné `NEXT_PUBLIC_PAYPAL_ENABLED=true`.

## Registro de cobros

Mientras los cobros entren por cuentas personales, anotá cada uno en una planilla (fecha, cliente,
servicio, monto, medio de pago, comprobante) y pasásela a tu contador.

## Cobro automático dentro del panel (suscripción mensual)

Cómo funciona:
1. Toda cuenta nueva tiene **3 días de prueba gratis desde que se crea, sin tarjeta** (`cuentas.prueba_hasta`).
2. Vencida la prueba, los agentes quedan bloqueados (aprobaciones e historial se pueden seguir viendo) hasta que la persona dueña se suscriba desde **Panel > Plan**. Las cuentas con plan `creadora` no vencen.
3. "Suscribirme" crea una suscripción en Mercado Pago (`/preapproval`) y lleva a la persona a cargar su tarjeta. El monto en pesos se calcula en el servidor: `USD del plan x USD_ARS`, redondeado a 100.
4. Mercado Pago avisa a `/api/pagos/mercadopago`. El aviso **se valida con la firma** y, sin confiar en su contenido, se vuelve a consultar el estado a Mercado Pago antes de guardarlo (activa, pausada, cancelada).

Para activarlo hace falta, en Vercel (todas como Secret): `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, y `USD_ARS` (puede ser variable normal). En Mercado Pago, configurar el webhook con la URL `https://<tu-dominio>/api/pagos/mercadopago` y el evento de suscripciones. Correr `supabase/migrations/0006_suscripciones.sql`. Sin esas variables el panel muestra "cobro automático en habilitación" con un botón de WhatsApp.

Límites a tener presentes:
- La prueba es propia del panel (no del plan de Mercado Pago), así que se cobra desde que la persona se suscribe.
- El monto en pesos queda fijo por suscripción: con inflación o cambio de cotización conviene recalcular y avisar. No está confirmado que Mercado Pago permita cobrar en USD en Argentina.
- Mercado Pago se ofrece solo en español y portugués; en otros idiomas se pide escribir por WhatsApp. PayPal sigue pendiente de verificación.
- Probar primero con credenciales de prueba de Mercado Pago antes de cobrar a clientes reales.

# Cómo conectar los pagos

## Mercado Pago (principal, en pesos)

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

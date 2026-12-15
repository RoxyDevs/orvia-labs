# Orvia Labs

Sitio de **Orvia**: un equipo de agentes de IA para pymes (atención por WhatsApp, contenido y
automatización), con suscripciones mensuales y anuales en dólares para toda Latinoamérica y 3 días de prueba gratis.

Es un repositorio nuevo e independiente. Reutiliza la base técnica de un proyecto anterior
(Next.js 15, React 19, Tailwind), pero no incluye su código, su marca, su historial ni sus cuentas.

## Empezar

```bash
npm install
cp .env.example .env.local   # opcional: el sitio funciona sin variables
npm run dev                  # http://localhost:3000
```

Comandos: `npm run lint`, `npm run typecheck`, `npm run build`.

## Dónde cambiar cada cosa

| Qué | Dónde |
| --- | --- |
| Nombre, contacto, redes, razón social y CUIT | `src/config/brand.ts` y variables `NEXT_PUBLIC_*` |
| Servicios, precios y módulos | `src/config/services.ts` |
| Oferta de lanzamiento (fecha y cupos) | `src/config/launch.ts` |
| Enlaces de pago | variables `NEXT_PUBLIC_MP_*` y `NEXT_PUBLIC_PAYPAL_*` (ver `docs/CHECKOUT.md`) |
| Colores | `src/app/globals.css` |

## Cómo funciona el pago

Cada plan tiene un botón. Si cargaste el enlace de suscripción de Mercado Pago del plan, el botón
lleva directo al pago. Si no, lleva a una consulta por WhatsApp o email. Así podés publicar antes de
terminar de crear todos los planes.

## Reglas de la marca

- Los agentes se presentan siempre como agentes de IA.
- No se usa "S.R.L.", "S.A." ni similares mientras `legalName` sea `null` en `brand.ts`.
- No hay testimonios, logos de clientes ni cifras inventadas. Agregá solo lo real.

## Antes de publicar

Ver `docs/PENDIENTES.md`.

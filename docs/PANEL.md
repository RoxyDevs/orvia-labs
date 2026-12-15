# Panel de clientes (etapa 1)

Login con correo y contraseña (mín. 12 caracteres), **segundo factor obligatorio** (app de códigos TOTP),
cuentas por cliente con roles y bandeja de aprobación. Sin las variables de Supabase el sitio funciona y el panel
muestra "no activado".

## Activarlo (una vez)
1. Crear un proyecto en https://supabase.com (región São Paulo, la más cercana).
2. En **SQL Editor** pegar y ejecutar `supabase/migrations/0001_cuentas_y_aislamiento.sql`.
3. **Authentication → Providers → Email**: dejar activa la confirmación de correo. En **MFA** habilitar TOTP.
4. **Authentication → URL Configuration**: Site URL `https://orvia-ia.vercel.app` y Redirect URL `https://orvia-ia.vercel.app/auth/callback`.
5. En Vercel → Environment Variables cargar `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   (Project Settings → API; usar la clave **anon/publishable**, nunca la `service_role`) y hacer Redeploy.

## Qué protege cada pieza
- `src/middleware.ts`: valida la sesión en el servidor y bloquea todo `/panel` sin segundo factor (nivel aal2).
- RLS en la base: cada tabla solo devuelve filas de las cuentas del usuario; no hay políticas de alta/baja directas.
- `crear_cuenta` y `decidir_aprobacion`: funciones atómicas que además escriben el registro de actividad.
- Cabeceras de seguridad en `next.config.mjs`; cierre de sesión solo por POST; mensajes de error que no revelan si un correo existe.

## Pendiente antes de lanzar (checklist)
- [x] Prueba automática de aislamiento (usuario A no lee datos de B): `npm run test:db`, también en CI.
- [ ] Límite de intentos y CAPTCHA en el alta (Supabase: Auth → Rate limits / Attack protection).
- [ ] Códigos de recuperación del segundo factor y llaves de acceso (passkeys).
- [ ] Correos de confirmación con el dominio propio (SMTP propio).
- [ ] Revisión legal de términos y privacidad para el panel.
- [ ] Etapa 2: agentes escriben aprobaciones (con la clave de servicio, solo en servidor).

## Cuenta Creadora (pruebas)
`supabase/seed_creadora.sql` convierte tu usuario en dueña de una cuenta con plan `creadora` (todos los servicios, sin límites)
y carga 4 aprobaciones de ejemplo. Se ejecuta solo desde el SQL Editor; ningún usuario del panel puede cambiar su plan.

## Agente de Contenido (etapa 2)

1. Ejecutá `supabase/migrations/0002_perfil_y_agente_contenido.sql` en el SQL Editor (una sola vez).
2. Creá una clave en console.anthropic.com y cargala en Vercel como `ANTHROPIC_API_KEY` (tipo Secret, **sin** `NEXT_PUBLIC_`). Redeploy.
3. Fijá un límite de gasto mensual en la consola de Anthropic.

Cómo está protegido:
- El agente corre con la sesión de la persona: no usa clave de servicio. Solo dueño y editor pueden usarlo (lo valida la base).
- Las propuestas siempre quedan "pendientes" hasta que una persona las aprueba.
- Cupo de 5 generaciones por cuenta cada 24 h, reservado ANTES de llamar al modelo (tabla `uso_agentes`).
- La respuesta del modelo se valida (forma, canal, largos) antes de guardarse, y el perfil se trata como dato, no como instrucción.

## Base de conocimiento y agente de Recepción
- Migraciones `0004_base_de_conocimiento.sql` y `0005_agente_recepcion.sql` (correr en orden en el SQL Editor).
- Recepción: busca en `conocimiento` (texto completo en español, `buscar_conocimiento`), y si hay documentos relacionados le pide al modelo una respuesta usando solo esos documentos. Si no hay documentos, no llama al modelo y deriva a una persona. Siempre queda "pendiente" en Aprobaciones.
- Cupo: 20 consultas por cuenta cada 24 h (se reserva antes de llamar al modelo). Usa la misma `ANTHROPIC_API_KEY`.
- El mensaje del cliente y los documentos se tratan como datos, nunca como instrucciones.

## Sesiones y reingreso

- Cuando la sesión se cierra, el panel redirige a `/ingresar?motivo=sesion&volver=<ruta>`: avisa el motivo y, al volver a ingresar (y pasar el segundo factor), lleva a la pantalla donde estaba. `volver` solo acepta rutas internas del panel (`src/lib/destino.ts`); cualquier otra cosa se ignora.
- En cada dispositivo se recuerda únicamente el correo del último ingreso exitoso (`localStorage`, clave `orvia:ultimo-ingreso`), nunca la contraseña ni tokens. La pantalla ofrece "Continuar como r***@…" y "Usar otra cuenta" (que borra el recuerdo).
- Si las sesiones se cierran antes de lo esperado, revisar en Supabase → Authentication → Sessions que no haya "Time-box user sessions" ni "Inactivity timeout" configurados (algunas son de planes pagos), y que se use siempre el mismo dominio (orvia-ia.vercel.app): las cookies no se comparten entre dominios.

## Recuperar contraseña

- Flujo: `/recuperar` (pide el correo) → correo de Supabase → `/auth/callback?next=restablecer` → `/restablecer` (contraseña nueva). Si la cuenta tiene segundo factor, `/restablecer` también pide el código de la app antes de cambiar la contraseña: el correo solo no alcanza para tomar una cuenta.
- `/recuperar` responde lo mismo exista o no el correo (no revela qué correos tienen cuenta). El ingreso también usa un mensaje único ("Correo o contraseña incorrectos") y ofrece crear cuenta o recuperar la contraseña.
- El enlace usa PKCE: hay que abrirlo en el mismo navegador donde se pidió. Si no, `/recuperar?enlace=invalido` explica qué hacer.
- **Configuración obligatoria en Supabase** (Authentication → URL Configuration): Site URL `https://orvia-ia.vercel.app` y en Redirect URLs `https://orvia-ia.vercel.app/auth/callback`.
- **Antes de abrir a clientes:** el correo que envía Supabase por defecto solo llega a los miembros del equipo del proyecto y tiene un límite muy bajo por hora. Hay que configurar un SMTP propio (Authentication → Emails → SMTP Settings), con dominio verificado y SPF/DKIM/DMARC. Es el mismo proveedor que se va a usar para las novedades por correo. Sin eso, ni la confirmación de cuenta ni la recuperación de contraseña le llegan a nadie que no sea del equipo.
- Pendiente: códigos de recuperación del segundo factor (si se pierde el celular hoy no hay forma de reingresar sin intervención manual).

## Seguridad fase 0 (migración 0014)

**Todavía no ejecutar 0014 en producción.** Primero tiene que pasar por un proyecto Supabase de staging (ver "Plan de migración").

Qué cambia:
- **El segundo factor lo exige también la base.** Todas las tablas tienen la política restrictiva `requiere_segundo_factor` y las funciones de permiso (`es_miembro`, `puede_editar`) piden una sesión `aal2`. Con solo correo y contraseña, la API de Supabase devuelve 0 filas y rechaza cualquier escritura, aunque alguien la llame directo con la clave pública. `es_miembro` y `puede_editar` ya no las puede ejecutar `anon`.
- **El registro no se puede saltear.** Se quitó el UPDATE directo sobre `aprobaciones`; las decisiones pasan solo por `decidir_aprobacion` y `reabrir_aprobacion`, que anotan quién y cuándo. Nadie con sesión puede editar ni borrar el registro.
- **Una sola prueba gratis por persona, varias organizaciones permitidas.** Una persona puede crear hasta 5 organizaciones (agencias, consultores, varios negocios); solo la primera trae los 3 días gratis. Lo garantiza un índice único (`cuentas_una_prueba_por_persona`) y las altas de una misma persona se serializan con un lock, así que dos pedidos simultáneos no obtienen dos pruebas ni pasan el límite.
- **Restricción temporal del panel:** todavía no hay selector de organización ni invitaciones; el panel muestra siempre la organización más antigua de la persona. Las demás existen en la base pero no se ven hasta que se construya el selector (fase 1).

Toda tabla nueva tiene que llevar `enable row level security` y la política `requiere_segundo_factor`; toda función `security definer` nueva tiene que fijar `search_path`, no ser ejecutable por `anon` y verificar `sesion_aal2` / `es_miembro` / `puede_editar`. Las pruebas automáticas fallan si falta algo de esto.

## Qué está probado y qué no

| Nivel | Qué cubre | Estado |
| --- | --- | --- |
| Pruebas simuladas (CI, `npm run test:db`) | Postgres 16 vacío + todas las migraciones + `00_auth_simulado.sql` (roles, `auth.uid()`, `auth.jwt()` imitados). Aislamiento entre cuentas, sesión `aal1`, registro inalterable, intentos rechazados sin efectos, una prueba gratis por persona con 8 altas simultáneas, inventario de funciones `security definer`, RLS en toda tabla. | Hecho, corre en cada PR |
| Pruebas en Supabase real (staging) | MFA y nivel `aal2` reales, refresh de sesión, cookies, PostgREST y RPC reales, storage. | **Pendiente. Bloquea producción.** |
| Prueba manual del panel | Ingreso con código, generar, aprobar, plan, recuperar contraseña. | Pendiente (vista previa de Vercel + staging) |
| Dependencias | `npm audit` en CI: producción sin ningún aviso; desarrollo desde "high". Cero avisos no significa cero vulnerabilidades. | Hecho |

`00_auth_simulado.sql` nunca se ejecuta en Supabase: allí esos objetos ya existen.

## Controles pendientes antes de abrir a clientes

1. **Staging en Supabase:** proyecto separado de producción, con las 14 migraciones, donde se repiten las pruebas con usuarios reales con y sin segundo factor, llamando a la API REST y a las RPC directamente.
2. **Recuperación del segundo factor:** hoy si se pierde el celular solo se recupera a mano. Diseñar códigos de recuperación de un solo uso (guardados con hash), con límite de intentos, registro en auditoría y aviso por correo. Sin ningún atajo general que saltee `aal2`.
3. **Cobertura de autorización:** extender las pruebas a vistas, buckets de storage y RPC nuevas a medida que existan.

## Plan de migración de 0014 (cuando staging esté listo)

1. Backup de producción y verificación de que se puede restaurar.
2. Ejecutar 0014 en staging y repetir las pruebas reales del punto anterior.
3. Verificar en producción que toda persona con cuenta tiene el segundo factor activo (`auth.mfa_factors` con estado `verified`); quien no lo tenga lo va a configurar en `/panel/seguridad`, como hoy.
4. Mergear y desplegar el código, después ejecutar 0014 en producción, después ingresar con el código y revisar Aprobaciones, Equipo y Plan.
5. Vuelta atrás si algo falla: `supabase/rollback/0014_revertir.sql` (quita las políticas de segundo factor y vuelve a dejar el control solo en la web, sin borrar datos). Probarlo también en staging.

## Pruebas de la base

`npm run test:db` crea una base vacía, aplica todas las migraciones en orden y corre `supabase/tests/` y la prueba de altas simultáneas. Necesita `psql` y un Postgres 15+ como superusuario (variables `PGHOST`, `PGUSER`, `PGPASSWORD`). En GitHub corre en cada PR (job `base-de-datos`).

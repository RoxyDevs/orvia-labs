# Recuperación del segundo factor

Estado: implementado en la rama `claude/recuperacion-mfa`, probado con Postgres y autenticación **simulada** y con
pruebas unitarias. **No probado en Supabase real** (no hay staging). La migración 0015 no se ejecuta en producción sin
staging, backup y aprobación de Roxana.

## Flujo

1. Con la sesión completa (`aal2`), la persona genera 10 códigos en **Plan → Códigos de recuperación**. Se muestran una
   sola vez. Generar de nuevo anula los anteriores. Al registrar el TOTP por primera vez, el panel la lleva a esa sección.
2. Si pierde el celular: ingresa con correo y contraseña (queda en `aal1`) y en la pantalla del código toca
   "Usar un código de recuperación".
3. **Paso 1 (base):** el servidor verifica la sesión (`getUser`, que tenga un factor registrado) y llama a
   `usar_codigo_recuperacion(persona, hash, hash_ip)` con la clave de servicio. Si el código es válido, se marca usado
   y se abre una recuperación **pendiente** por 30 minutos. Todavía no se revoca ni se registra nada más.
4. **Paso 2 (Auth):** el servidor borra los factores TOTP y cierra las otras sesiones de la persona.
5. **Paso 3 (base):** `finalizar_recuperacion(persona)` cierra la recuperación, **revoca los otros códigos** y la
   registra en el registro de cada organización de la persona. Es idempotente: una segunda llamada responde
   `sin_pendiente` y no registra dos veces.
6. Si el paso 2 o el 3 fallan (por ejemplo, Supabase Auth no responde), la pantalla dice "tu código fue aceptado" y
   muestra **Reintentar**. El reintento no pide otro código: el servidor ve la recuperación pendiente y retoma desde
   el paso 2 (borrar factores ya borrados no falla). Mientras está pendiente, otro código no se consume ni cuenta como
   fallo. Si vence sin terminar, el código usado no vuelve a servir y los demás siguen vigentes; si vence justo
   mientras se borraban los factores, `finalizar_recuperacion` igual la cierra para no perder la revocación ni el registro.
7. La persona sigue en `aal1`: **no ve ningún dato** hasta registrar un TOTP nuevo (lo exigen el middleware, el
   servidor y la base). Después genera códigos nuevos.

La lógica de los pasos está en `src/lib/seguridad/recuperacion.ts`, separada de Supabase para probar cada fallo parcial
(`recuperacion.test.ts`).

No existe ningún camino que dé acceso a datos sin un segundo factor verificado. La recuperación solo reemplaza el factor.

## Controles

| Amenaza | Control | Prueba |
| --- | --- | --- |
| Copia filtrada de la base | Se guarda `HMAC-SHA256(SEGUNDO_FACTOR_PEPPER, persona:código)`. Sin el secreto del servidor no se pueden probar códigos. ~49 bits por código | `codigos.test.ts` |
| Reutilización | `usado_en`; al finalizar la recuperación los demás se revocan | `03`, `test:staging --con-recuperacion` |
| Fallo a mitad de camino (Auth caído) | Recuperación pendiente de 30 min, reintento sin otro código, finalización idempotente; nada se registra ni revoca hasta terminar | `03`, `recuperacion.test.ts` |
| Código de otra persona | El hash incluye el id de la persona y se busca solo entre sus códigos | `03`, `test:staging --con-recuperacion` |
| Fuerza bruta | 5 fallos **reales** en 15 min por persona y 20 por hora por IP → bloqueado sin gastar códigos; los mal escritos también cuentan. Los intentos durante un bloqueo se registran aparte (`recuperacion_bloqueada`, `recuperacion_bloqueada_ip`) y **no lo prolongan** | `03` |
| Bloqueo perpetuo | Como solo cuentan los fallos reales, insistir durante el bloqueo no lo extiende. Límite conocido: quien tenga la contraseña puede generar 5 fallos reales cada 15 minutos; la respuesta es cambiar la contraseña (cierra esa vía) | `03` |
| IP en la base | Se guarda solo `HMAC(SEGUNDO_FACTOR_PEPPER, ip)`; la app no puede leer la columna (permiso por columnas) | `03`, `codigos.test.ts` |
| Contraseña robada sin el celular | Con `aal1` no se pueden ver, contar ni reemplazar códigos; para canjear hace falta un código | `03` |
| Llamada directa a la API | El canje solo lo ejecuta `service_role`; `authenticated` y `anon` no | `02`, `03` |
| Enumeración de cuentas | No hay formulario que reciba un correo: hay que haber ingresado con la contraseña. Los mensajes no dicen si un código existe en otra cuenta | Revisión de código |
| Sesión abierta en el celular perdido | Se cierran las otras sesiones (`signOut({ scope: 'others' })`): se revocan sus refresh tokens. Si falla, la recuperación queda pendiente y se reintenta. **Límite:** el access token ya emitido sigue valiendo hasta que vence (1 hora por defecto en Supabase); conviene bajar la duración del JWT | `recuperacion.test.ts`; en Supabase real: `test:staging --con-recuperacion` (refresh y getUser de la otra sesión deben fallar; mide lo del access token) |
| Falsificar o borrar el historial | Sin permisos de escritura en `seguridad_eventos` ni `seguridad_codigos` desde la app | `03` |
| Aviso al titular | Panel: aviso con la fecha de la última recuperación e intentos fallidos de 30 días | Revisión de código |

## Pendiente (antes de habilitarla para clientes)

- **Aviso por correo (requisito):** configurar SMTP propio en Supabase y activar las notificaciones de seguridad
  (Authentication → Emails) de "factor MFA eliminado". **Verificar en staging que el correo llega** al borrar el TOTP.
  Hasta entonces el único aviso es el del panel, que el titular ve recién al volver a entrar con un factor nuevo.
- **Staging:** `npm run test:staging -- --con-recuperacion` y la prueba manual en el navegador
  (`docs/STAGING_Y_BACKUPS.md` §3) con sesiones reales aal1/aal2.
- **Duración del JWT:** evaluar bajarla (por ejemplo, 10–15 min) para acortar la vida del access token de una sesión
  cerrada. Afecta a toda la app: probar en staging.
- **IP detrás de otro proxy:** el límite por IP confía en `x-real-ip` / `x-forwarded-for` que fija Vercel. Si la app
  se mueve detrás de otro proxy que no las reescriba, se podrían falsificar (el límite por persona sigue rigiendo).
- **Recuperación sin códigos** (los perdió también): sigue siendo manual. Antes de ofrecerla, definir verificación de
  identidad con espera obligatoria y aviso, para no crear una puerta trasera.

## Passkeys

Recomendación: sumarlas **como segundo factor adicional**, no como reemplazo de los códigos. Reducen el phishing y la
dependencia de un solo celular (se sincronizan entre dispositivos). Supabase Auth tiene soporte de WebAuthn en evolución;
antes de implementarlo hay que confirmar que la sesión con passkey quede en `aal2` (si no, la base la rechazaría) y
probarlo en staging. Prioridad: después de organizaciones y staging.

## Configuración

- `SUPABASE_SERVICE_ROLE_KEY` y `SEGUNDO_FACTOR_PEPPER` (32+ caracteres, distinto por entorno) solo en el servidor.
  Sin cualquiera de los dos, la generación y el canje responden "no disponible".
- Si se cambia el secreto, los códigos existentes dejan de servir: avisar y pedir que se generen nuevos.
- Vuelta atrás: `supabase/rollback/0015_revertir.sql` (borra códigos y eventos de recuperación; el registro de cada
  organización conserva las entradas). La prueba compara el esquema contra uno sin 0015.

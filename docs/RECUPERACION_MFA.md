# Recuperación del segundo factor

Estado: implementado en la rama `claude/recuperacion-mfa`, probado con Postgres y autenticación **simulada** y con
pruebas unitarias. **No probado en Supabase real** (no hay staging). La migración 0015 no se ejecuta en producción sin
staging, backup y aprobación de Roxana.

## Flujo

1. Con la sesión completa (`aal2`), la persona genera 10 códigos en **Plan → Códigos de recuperación**. Se muestran una
   sola vez. Generar de nuevo anula los anteriores. Al registrar el TOTP por primera vez, el panel la lleva a esa sección.
2. Si pierde el celular: ingresa con correo y contraseña (queda en `aal1`) y en la pantalla del código toca
   "Usar un código de recuperación".
3. El servidor verifica la sesión (`getUser`, que tenga un factor registrado) y llama a `usar_codigo_recuperacion`
   con la clave de servicio.
4. Si el código es válido: se marca usado, **se revocan los otros 9**, se registra en el registro de cada organización
   de la persona, se borran sus factores TOTP y se cierran sus otras sesiones.
5. La persona sigue en `aal1`: **no ve ningún dato** hasta registrar un TOTP nuevo (lo exigen el middleware, el
   servidor y la base). Después genera códigos nuevos.

No existe ningún camino que dé acceso a datos sin un segundo factor verificado. La recuperación solo reemplaza el factor.

## Controles

| Amenaza | Control | Prueba |
| --- | --- | --- |
| Copia filtrada de la base | Se guarda `HMAC-SHA256(SEGUNDO_FACTOR_PEPPER, persona:código)`. Sin el secreto del servidor no se pueden probar códigos. ~49 bits por código | `codigos.test.ts` |
| Reutilización | `usado_en` + bloqueo por persona; después de un canje los demás se revocan | `03` |
| Código de otra persona | El hash incluye el id de la persona y se busca solo entre sus códigos | `03`, `test:staging --con-recuperacion` |
| Fuerza bruta | 5 fallos en 15 min por persona → bloqueado sin gastar códigos; los mal escritos también cuentan | `03` |
| Contraseña robada sin el celular | Con `aal1` no se pueden ver, contar ni reemplazar códigos; para canjear hace falta un código | `03` |
| Llamada directa a la API | El canje solo lo ejecuta `service_role`; `authenticated` y `anon` no | `02`, `03` |
| Enumeración de cuentas | No hay formulario que reciba un correo: hay que haber ingresado con la contraseña. Los mensajes no dicen si un código existe en otra cuenta | Revisión de código |
| Sesión abierta en el celular perdido | Se cierran las otras sesiones (`signOut({ scope: 'others' })`); si falla, la recuperación informa error | Revisión de código |
| Falsificar o borrar el historial | Sin permisos de escritura en `seguridad_eventos` ni `seguridad_codigos` desde la app | `03` |
| Aviso al titular | Panel: aviso con la fecha de la última recuperación e intentos fallidos de 30 días | Revisión de código |

## Pendiente

- **Aviso por correo:** activar en Supabase (Authentication → Emails → notificaciones de seguridad) el aviso de
  "factor MFA eliminado", que se dispara al borrar el TOTP. Requiere SMTP propio. Verificar en staging.
- **Staging:** `npm run test:staging -- --con-recuperacion` y prueba manual en el navegador.
- **Límite por IP:** hoy el límite es por persona. Sumar uno por IP cuando haya un rate limiter compartido.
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

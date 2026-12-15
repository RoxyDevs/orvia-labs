# Staging en Supabase, backups y checklist de migración

Nada de esto se ejecutó todavía: no hay proyecto de staging ni acceso a producción desde el repositorio.
Ninguna credencial va en el repositorio. Lo que tiene que hacer Roxana está marcado con **[Roxana]**.

## 1. Crear staging (una vez)

1. **[Roxana]** Crear un proyecto Supabase nuevo `orvia-staging`, región São Paulo, con contraseña de base distinta a producción. Plan Free alcanza para pruebas.
2. **[Roxana]** Authentication → Providers → Email: confirmación de correo activa. Authentication → Multi-Factor: TOTP habilitado.
3. **[Roxana]** Authentication → URL Configuration: Site URL = URL de la vista previa de Vercel; Redirect URLs: `https://*-techai2026.vercel.app/auth/callback` y `http://localhost:3000/auth/callback`.
4. SQL Editor: ejecutar en orden `supabase/migrations/0001` … `0015`, una por una, sin saltear ninguna. **No** ejecutar `supabase/tests/00_auth_simulado.sql` (es solo para Postgres sin Supabase).
5. **[Roxana]** En Vercel, solo para el entorno *Preview*: `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` de staging. `SUPABASE_SERVICE_ROLE_KEY` de staging y un `SEGUNDO_FACTOR_PEPPER` propio de staging si se prueba la recuperación o el webhook. Nunca usar claves de producción en Preview.

## 2. Pruebas automáticas contra staging

En una máquina propia (no en CI todavía), con las claves de staging en variables de entorno:

```bash
STAGING_SUPABASE_URL=https://<ref-staging>.supabase.co \
STAGING_SUPABASE_ANON_KEY=... \
STAGING_SUPABASE_SERVICE_ROLE_KEY=... \
PRODUCCION_SUPABASE_REF=<ref-de-produccion> \
CONFIRMO_STAGING=si \
npm run test:staging                       # o: npm run test:staging -- --con-recuperacion (requiere 0015)
```

El script se niega a correr si la URL contiene el ref de producción. Crea dos personas `staging-prueba-<ejecución>-*`,
registra TOTP real, verifica explícitamente `aal1` y `aal2`, refresh de sesión, lecturas y escrituras cruzadas por REST y
RPC. Para no dar falsos positivos, una lectura vacía solo cuenta si no hubo error y quien tiene permiso sí ve filas, y un
rechazo solo cuenta si el error es de autorización. Cada persona queda registrada para limpieza apenas se crea (aunque
falle un paso posterior, o con Ctrl+C), se borra solo lo de esa ejecución y se verifica que no quede nada. Si la
limpieza informa restos, buscar en Authentication → Users el identificador de ejecución que imprime.

## 3. Pruebas manuales (vista previa de Vercel + staging)

| Paso | Resultado esperado |
| --- | --- |
| Alta con correo, confirmar, registrar TOTP | Entra al panel |
| Recargar, navegar 10 minutos, volver después de 1 h (refresh) | Sigue dentro sin pedir el código otra vez |
| Abrir el panel en otra ventana privada solo con contraseña | Pide el código; no muestra datos |
| Crear organización, generar contenido, aprobar, ver Plan | Funciona; aparece en Registro |
| Cerrar sesión y usar "atrás" del navegador | Vuelve al ingreso |
| Segunda persona: no ve nada de la primera | Panel vacío propio |
| Cookies (DevTools → Application) | `sb-*` con `HttpOnly`, `Secure`, `SameSite=Lax` |

### Recuperación del segundo factor (requiere 0015, `SEGUNDO_FACTOR_PEPPER` y `SUPABASE_SERVICE_ROLE_KEY` en Preview)

Usar una persona de prueba con dos navegadores: **N1** (sesión completa, simula el celular perdido) y **N2** (ventana
privada). Anotar fecha, hora y resultado de cada paso; un paso sin anotar no cuenta como probado.

| Paso | Resultado esperado |
| --- | --- |
| N1 con TOTP: Plan → generar códigos | Se muestran 10 una sola vez; al recargar ya no se ven y dice "10 restantes" |
| N2: ingresar solo con contraseña | Pide el código; Plan, Aprobaciones y Registro no muestran datos (aal1) |
| N2: "Usar un código de recuperación" con un código mal escrito 5 veces, después uno válido | Los 5 dicen "código inválido"; el válido dice "demasiados intentos" y NO se gasta (Plan en N1 sigue en 10) |
| N2: seguir intentando 3 veces más, esperar 15 min desde el 5.º fallo y usar el código válido | El bloqueo termina a los 15 min (no se prolonga por los intentos extra) |
| N2: código válido | La pantalla pide registrar un TOTP nuevo; todavía no muestra datos |
| N1: recargar o navegar | Sale al ingreso en cuanto vence su token (anotar cuántos minutos tardó) |
| N2: registrar TOTP nuevo | Entra al panel; Plan muestra el aviso de recuperación con fecha y pide generar códigos nuevos; Registro de cada organización muestra "segundo factor recuperado" una vez |
| Usar otro código viejo (ya revocado) en otro ingreso | "Código inválido" |
| Correo del titular | Llega el aviso de factor eliminado (requiere SMTP y notificaciones de seguridad). **Si no llega, la recuperación no se habilita para clientes** |

El fallo a mitad de camino (Auth caído entre el canje y el borrado) no se puede provocar desde el navegador, porque esas
llamadas salen del servidor: está cubierto por `recuperacion.test.ts` (orquestación) y `03` (estados en la base).

## 4. Backups y restauración

| Tema | Propuesta para la etapa actual |
| --- | --- |
| Frecuencia | Backup diario automático de Supabase (plan Pro) + `pg_dump` manual antes de cada migración |
| Retención | 7 días automáticos (Pro). Dumps manuales: 30 días |
| Cifrado | Backups de Supabase cifrados en reposo. Dumps manuales: cifrados con `age` o `gpg` antes de guardarlos, en almacenamiento privado con 2FA |
| Acceso | Solo Roxana y una persona técnica designada. Nunca en el repositorio ni en chats |
| Restauración | En un proyecto separado (staging o `orvia-restore`), nunca sobre producción |
| Prueba periódica | Mensual, y antes de cada migración: restaurar, contar filas por tabla, ingresar con una cuenta de prueba |
| RPO / RTO | RPO 24 h (diario) o pocos minutos si se activa PITR; RTO 4 h. Revisar al tener clientes pagos |
| Error humano | Restaurar en proyecto aparte y copiar solo las filas afectadas, con registro de qué se copió |
| Incidente de seguridad | Rotar claves (anon, service_role, Mercado Pago, Anthropic), cerrar sesiones, restaurar si hubo alteración, avisar a clientes afectados |

Un backup no está validado hasta restaurarlo y comprobarlo.

**[Roxana]** Para empezar: pasar producción a plan Pro (backups diarios) o, mientras tanto, hacer un `pg_dump` con la
cadena de conexión directa y restaurarlo en staging.

## 5. Checklist de migración 0014

- [ ] Compatibilidad con 0001–0013: verificada en CI (`test-db.sh` aplica todas en orden y prueba datos previos).
- [ ] **[Roxana]** Staging creado y `npm run test:staging` en verde (pegar la salida en el PR).
- [ ] Pruebas manuales de la sección 3 en verde.
- [ ] Rollback ensayado en staging (y vuelto a aplicar 0014).
- [ ] **[Roxana]** Backup de producción hecho **y restaurado** en un proyecto aparte.
- [ ] Impacto medido en producción con las consultas de abajo (solo lectura).
- [ ] Aprobación explícita de Roxana para producción.
- [ ] Orden: 1) merge y deploy del código (funciona con o sin 0014) → 2) ejecutar 0014 en el SQL Editor → 3) ingresar con código y revisar Aprobaciones, Equipo, Plan y Registro → 4) vigilar errores 24 h.
- [ ] Si falla: `supabase/rollback/0014_revertir.sql` (vuelta atrás completa: reabre los riesgos que 0014 cerraba; ver docs/SEGURIDAD.md §5) y, si hubo daño de datos, restaurar el backup.

```sql
-- Personas con organización y sin TOTP verificado (hoy tampoco pueden entrar al panel sin configurarlo)
select distinct m.usuario_id from public.miembros m
where not exists (select 1 from auth.mfa_factors f where f.user_id = m.usuario_id and f.status = 'verified');
-- Personas con más de 5 organizaciones propias (las conservan, no pueden crear otra)
select usuario_id, count(*) from public.miembros where rol = 'dueno' group by 1 having count(*) > 5;
-- Organizaciones con más de una dueña (creada_por toma una de ellas)
select cuenta_id, count(*) from public.miembros where rol = 'dueno' group by 1 having count(*) > 1;
```

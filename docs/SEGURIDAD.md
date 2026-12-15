# Seguridad de Orvia de extremo a extremo

Estado en la rama `claude/project-thread-svg388` (PR #1). **Nada de esto está en producción** y 0014 no se ejecuta
en producción hasta tener staging, backup restaurado y la aprobación de Roxana. Este documento no certifica que la
plataforma sea segura ni que esté lista para clientes: separa lo probado de lo pendiente.

Regla general: ninguna capa alcanza sola. Cada pedido pasa por middleware (sesión + segundo factor), servidor (vuelve a
exigir `aal2`), base (RLS + política restrictiva `requiere_segundo_factor` + controles dentro de cada función) y, para lo
que sale de Orvia, por Aprobaciones.

## 1. Mapa por capa

| Capa | Qué hay | Probado | Pendiente |
| --- | --- | --- | --- |
| Autenticación | Correo + contraseña (12+), TOTP obligatorio, códigos de recuperación de un solo uso (`docs/RECUPERACION_MFA.md`). Mensajes que no revelan si un correo existe. | Auth simulado + unitarias | Staging real; CAPTCHA y límites de Supabase Auth; aviso por correo; passkeys |
| Base de datos | RLS en las 16 tablas + política restrictiva `aal2`. Sin `UPDATE`/`INSERT`/`DELETE` directos: toda escritura pasa por funciones que validan rol y dejan registro. | Simulado, por comportamiento (sección 3) | Staging real |
| Servidor (server actions) | `cargarContexto`, `miCuenta` y `miCuentaDueno` exigen `aal2` además del middleware. La organización y el rol salen siempre de la base, nunca del formulario. Nunca usan la clave de servicio. | Lint/tipos/build | Prueba manual con sesión real |
| Rutas API | `/api/pagos/mercadopago`: firma HMAC + reconsulta a Mercado Pago. `/api/novedades/baja`: enlace firmado. Usan la clave de servicio solo para su función. | Revisión de código | Límite de pedidos por IP; validar plan y monto del cobro (riesgo R-07 de la auditoría) |
| Archivos | No hay subidas ni buckets de storage. | N/A | Cuando existan: bucket privado por organización, políticas con `es_miembro` + `aal2`, URLs firmadas cortas y prueba en `supabase/tests/` |
| Agentes de IA | Corren con la sesión de la persona y solo con datos de **su** organización (RLS). Sin herramientas ni acceso a la base. Todo resultado queda en Aprobaciones. **Ningún agente tiene acceso global**: no usan la clave de servicio. | Simulado (búsqueda y lecturas cruzadas devuelven 0) | Registro de tokens y costo por organización; minimizar lo que se envía a Anthropic |
| Integraciones | Anthropic y Mercado Pago, claves solo en servidor. WhatsApp/Meta no existe. | Revisión de código | Tokens por organización cifrados cuando existan |
| Logs | Sin `console.log` con datos de clientes en `src/`. Registro de actividad por organización, solo lectura. | Simulado (no editable ni borrable) | Retención definida; alertas |
| Procesos internos | Rama + PR, CI (lint, tipos, build, `npm audit`, pruebas de base). Sin deploy ni migraciones a producción sin aprobación. | CI | Proteger `main`; 2FA obligatorio en GitHub, Vercel y Supabase para el equipo |

## 2. Inventario de funciones `security definer`

Sacado de la base con todas las migraciones (`pg_proc.prosecdef`). Todas fijan `search_path` y ninguna la ejecuta `anon`
(`02_funciones_privilegiadas.sql`). El comportamiento de cada una está probado en `01` y `04` (sección 3).

| Función | Quién la ejecuta | Control dentro de la función |
| --- | --- | --- |
| `sesion_aal2`, `es_miembro`, `puede_editar` | authenticated, service_role | Son los controles (`aal2` + membresía / rol dueña o editor). Antes de 0014 `anon` podía ejecutarlas. |
| `crear_cuenta` | authenticated | `aal2`, bloqueo por persona, máx. 5 organizaciones propias, 1 sola prueba gratis |
| `iniciar_suscripcion`, `cancelar_suscripcion` | authenticated | `aal2` + rol dueña de esa organización |
| `guardar_novedades` | authenticated | `aal2` + solo la propia persona |
| Contenido, conocimiento, redes, UGC, resultados, análisis, aprobaciones, cupo de agentes (16 funciones) | authenticated | `puede_editar` de la organización de la fila (no del parámetro cuando reciben un id) |
| `guardar_codigos_recuperacion`, `codigos_recuperacion_restantes` | authenticated | `aal2` + solo los propios |
| `aplicar_estado_pago`, `baja_novedades` | solo service_role | Webhook con firma; enlace firmado |
| `usar_codigo_recuperacion(uuid,text,text)` | solo service_role | Paso 1: límite por persona (solo fallos reales) y por IP (hash), un solo uso, abre recuperación pendiente (ver `docs/RECUPERACION_MFA.md`) |
| `recuperacion_pendiente(uuid)` | solo service_role | Permite reintentar el paso 2 sin otro código |
| `finalizar_recuperacion(uuid)` | solo service_role | Paso 3, idempotente: revoca el resto y registra |

## 3. Matriz de pruebas de seguridad

| Escenario | Prueba | Tipo | Estado |
| --- | --- | --- | --- |
| A lee datos de B (13 tablas + búsqueda) | `01_aislamiento.sql` | Simulado | Pasa |
| A modifica datos de B (todas las funciones con la cuenta de B) | `01` | Simulado | Pasa |
| A ejecuta operaciones privilegiadas de B (suscripción, cupo, webhook) | `01` | Simulado | Pasa |
| Lector intenta cualquier escritura (19 operaciones) | `04_roles_revocacion_y_parametros.sql` | Simulado | Pasa |
| Editor intenta facturación, roles, miembros o plan | `04` | Simulado | Pasa |
| Sin segundo factor (`aal1`): lecturas y funciones | `01` | Simulado | Pasa |
| Miembro revocado con la sesión abierta | `04` | Simulado | Pasa |
| Parámetros manipulados (cuenta propia + fila ajena, referencia de pago ajena) | `04` | Simulado | Pasa |
| Agente consultando fuera de su organización | `01`, `04` | Simulado | Pasa |
| Denegaciones sin efectos (huella de datos, cupos y registro antes/después) | `01`, `04` | Simulado | Pasa |
| Registro no editable ni borrable; decisiones solo por funciones | `01` | Simulado | Pasa |
| Altas simultáneas: 5 organizaciones, 1 prueba | `test-db.sh` | Simulado | Pasa |
| `crear_cuenta` por API con argumentos inválidos (nulo, vacío, 1 o 121 letras, caracteres de control) | `04` | Simulado | Pasa |
| 0014 sobre datos existentes; rollback idéntico al esquema previo | `test-db.sh` + `tests/migracion/` | Simulado | Pasa |
| Toda función `security definer` (incluida una sobrecarga con el mismo nombre) se identifica por firma exacta; una no inventariada hace fallar CI | `02` + `test-db.sh` (crea una sobrecarga y verifica que falle) | Simulado | Pasa |
| Recuperación del segundo factor: un solo uso, revocación, código de otra persona, fuerza bruta, `aal1`/`anon`, historial no falsificable | `03` + `codigos.test.ts` | Simulado / unitario | Pasa |
| Toda tabla con RLS + política `aal2`; toda función con `search_path` y sin `anon` | `01`, `02` | Simulado | Pasa |
| TOTP real, niveles `aal1`/`aal2` explícitos, refresh, PostgREST/RPC reales, A/B, con control positivo y solo errores de autorización como rechazo | `npm run test:staging` | **Supabase real** | **Escrito, nunca ejecutado (no hay staging)**. Su lógica sí se verifica sin red en CI (`--autoprueba`: vectores TOTP de la RFC 6238 y 4 casos trampa que no deben contar como aprobados) |
| Cookies, navegación, cierre de sesión en el navegador | Manual (`docs/STAGING_Y_BACKUPS.md`) | Real | **No ejecutado** |

Las pruebas detectan regresiones: sin 0014 fallan, sin el bloqueo la de concurrencia falla de forma intermitente, y
si `puede_editar` deja de mirar el rol, `04` falla ("lector borra conocimiento"). Verificado a mano.

## 4. Impacto de 0014 sobre cuentas existentes

| Qué cambia | Efecto |
| --- | --- |
| RLS exige `aal2` | Nada visible en la web: el middleware ya obligaba a ingresar con el código. Se cierra el acceso directo a la API con solo la contraseña. Sesiones con código siguen en `aal2`; las que estén en `aal1` dejan de ver datos (como ya pasaba en la web). |
| `creada_por` | Se completa con una dueña de cada organización. |
| `con_prueba` | Se marca la organización más antigua de cada persona: quien ya existe **no** recibe otra prueba gratis. Las pruebas en curso no cambian (`prueba_hasta` no se toca). |
| Máx. 5 organizaciones | Quien tenga más las conserva; solo no puede crear otra. |
| Sin `UPDATE` directo en aprobaciones | Ninguno: la web ya usaba `decidir_aprobacion`. |
| Suscripciones, webhook, baja | Sin cambios (clave de servicio, fuera de RLS). |

Probado en `supabase/tests/migracion/` con datos cargados antes de 0014. Las consultas para medir el impacto real están
en `docs/STAGING_Y_BACKUPS.md`.

## 5. La vuelta atrás no es inocua

`supabase/rollback/0014_revertir.sql` deja el esquema **exactamente** como con 0001–0013 (la prueba compara políticas,
permisos de tablas, columnas y funciones, código de funciones e índices contra una base sin 0014, y falla si algo
difiere). No borra datos de clientes; borra solo `creada_por` y `con_prueba`, que 0014 recalcula si se vuelve a aplicar.

Consecuencias de seguridad al ejecutarlo:

- La base deja de exigir el segundo factor: con solo la contraseña se vuelve a leer por la API.
- Vuelve el `UPDATE` directo sobre aprobaciones (decisiones sin pasar por el registro).
- `es_miembro` y `puede_editar` vuelven a ser ejecutables por `anon`.
- `crear_cuenta` vuelve a permitir organizaciones ilimitadas, cada una con prueba gratis.

Usarlo solo si 0014 impide trabajar, después de un backup, por el menor tiempo posible y con el incidente registrado.

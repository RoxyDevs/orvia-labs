-- Recuperación del segundo factor: códigos de un solo uso, recuperación en dos pasos (recuperable e idempotente),
-- vencimiento, revocación, límites por persona y por IP que no se pueden perpetuar, registro y aislamiento.
-- Corre después de 01 (usa las personas A y B y sus cuentas).
\set ON_ERROR_STOP 1
\set QUIET 1
\o /dev/null

-- En la app el hash es HMAC(secreto del servidor, persona:código) (probado en src/lib/seguridad/codigos.test.ts).
-- La base solo ve 64 hex atados a la persona; acá se imita con sha256 sin depender de extensiones.
create function prueba.hash(u text, c text) returns text language sql immutable as $$
  select encode(sha256(convert_to('secreto-de-prueba|' || u || ':' || c, 'UTF8')), 'hex')
$$;
create function prueba.sin_usar(u uuid) returns bigint language sql security definer set search_path = public as $$
  select count(*) from public.seguridad_codigos where usuario_id = u and usado_en is null
$$;
create function prueba.eventos(u uuid, e text) returns bigint language sql security definer set search_path = public as $$
  select count(*) from public.seguridad_eventos where usuario_id = u and evento = e
$$;
create function prueba.recuperados(u uuid) returns bigint language sql security definer set search_path = public as $$
  select count(*) from public.registro where usuario_id = u and accion = 'segundo_factor_recuperado'
$$;
grant usage on schema prueba to service_role, anon;
grant execute on function prueba.debe_fallar(text, text) to anon;
grant execute on function prueba.hash(text, text), prueba.sin_usar(uuid), prueba.eventos(uuid, text),
  prueba.recuperados(uuid) to authenticated, service_role;

-- ---------- Generar y leer ----------
set role authenticated;
select prueba.sesion('aaaaaaaa-0000-4000-8000-000000000001', 'aal2');
select public.guardar_codigos_recuperacion(array(select prueba.hash(auth.uid()::text, 'CODIGOA' || i) from generate_series(1, 10) i));
do $$ begin
  perform prueba.igual(public.codigos_recuperacion_restantes(), 10, 'A tiene 10 códigos');
  perform prueba.debe_fallar($q$ select * from public.seguridad_codigos $q$, 'leer los hashes desde la app');
  perform prueba.debe_fallar($q$ select * from public.seguridad_recuperaciones $q$, 'leer recuperaciones desde la app');
  perform prueba.debe_fallar($q$ select ip_hash from public.seguridad_eventos $q$, 'leer los hashes de IP desde la app');
  perform prueba.debe_fallar($q$ delete from public.seguridad_codigos $q$, 'borrar códigos desde la app');
  perform prueba.debe_fallar($q$ insert into public.seguridad_eventos (usuario_id, evento) values (auth.uid(), 'recuperacion_ok') $q$, 'falsificar un evento');
  perform prueba.debe_fallar($q$ delete from public.seguridad_eventos $q$, 'borrar eventos de seguridad');
  perform prueba.debe_fallar($q$ update public.seguridad_recuperaciones set estado = 'finalizada' $q$, 'cerrar una recuperación a mano');
  perform prueba.debe_fallar($q$ select public.guardar_codigos_recuperacion(array['abc']) $q$, 'códigos mal formados');
  perform prueba.debe_fallar($q$ select public.guardar_codigos_recuperacion(array(select prueba.hash('x', 'R') from generate_series(1, 10))) $q$, 'códigos repetidos');
  perform prueba.debe_fallar($q$ select public.guardar_codigos_recuperacion(array(select prueba.hash('x', 'N' || i) from generate_series(1, 9) i)) $q$, 'menos de 10 códigos');
  perform prueba.debe_fallar($q$ select public.usar_codigo_recuperacion(auth.uid(), prueba.hash(auth.uid()::text, 'CODIGOA1')) $q$, 'una persona canjea códigos');
  perform prueba.debe_fallar($q$ select public.recuperacion_pendiente(auth.uid()) $q$, 'una persona consulta recuperaciones');
  perform prueba.debe_fallar($q$ select public.finalizar_recuperacion(auth.uid()) $q$, 'una persona finaliza una recuperación');
  perform prueba.igual(public.codigos_recuperacion_restantes(), 10, 'los intentos inválidos no cambiaron los códigos');
end $$;

-- ---------- Sin segundo factor no se generan ni se cuentan códigos (una contraseña robada no los reemplaza) ----------
select prueba.sesion('aaaaaaaa-0000-4000-8000-000000000001', 'aal1');
do $$ begin
  perform prueba.debe_fallar($q$ select public.guardar_codigos_recuperacion(array(select prueba.hash(auth.uid()::text, 'X' || i) from generate_series(1, 10) i)) $q$, 'aal1 reemplaza códigos');
  perform prueba.debe_fallar($q$ select public.codigos_recuperacion_restantes() $q$, 'aal1 cuenta códigos');
  perform prueba.debe_fallar($q$ select public.finalizar_recuperacion(auth.uid()) $q$, 'aal1 finaliza una recuperación');
  perform prueba.igual((select count(*) from public.seguridad_eventos), 0, 'aal1 ve eventos de seguridad');
end $$;
reset role;
set role anon;
do $$ begin
  perform prueba.debe_fallar($q$ select public.usar_codigo_recuperacion('aaaaaaaa-0000-4000-8000-000000000001', 'x') $q$, 'anon canjea códigos');
  perform prueba.debe_fallar($q$ select public.finalizar_recuperacion('aaaaaaaa-0000-4000-8000-000000000001') $q$, 'anon finaliza');
  perform prueba.debe_fallar($q$ select public.codigos_recuperacion_restantes() $q$, 'anon cuenta códigos');
end $$;

-- ---------- Recuperación en dos pasos: iniciar, reintentar sin otro código, finalizar una sola vez ----------
reset role;
set role service_role;
do $$
declare a uuid := 'aaaaaaaa-0000-4000-8000-000000000001'; b uuid := 'bbbbbbbb-0000-4000-8000-000000000002';
begin
  -- Código de A presentado como si fuera de B: inválido (el hash está atado a la persona).
  if public.usar_codigo_recuperacion(b, prueba.hash(a::text, 'CODIGOA1')) <> 'invalido' then raise exception 'FALLO: B usó un código de A'; end if;
  if public.usar_codigo_recuperacion(b, prueba.hash(b::text, 'CODIGOA1')) <> 'invalido' then raise exception 'FALLO: un código de A sirvió para B'; end if;
  if public.usar_codigo_recuperacion(null, prueba.hash(a::text, 'CODIGOA1')) <> 'invalido' then raise exception 'FALLO: persona nula'; end if;
  perform prueba.igual(prueba.sin_usar(a), 10, 'los intentos de B no tocaron los códigos de A');

  -- Paso 1: el código se consume y la recuperación queda pendiente, todavía sin revocar ni registrar.
  if public.usar_codigo_recuperacion(a, prueba.hash(a::text, 'CODIGOA1')) <> 'iniciada' then raise exception 'FALLO: código válido rechazado'; end if;
  if not public.recuperacion_pendiente(a) then raise exception 'FALLO: no quedó pendiente'; end if;
  perform prueba.igual(prueba.sin_usar(a), 9, 'el paso 1 consume solo el código usado');
  perform prueba.igual(prueba.recuperados(a), 0, 'el paso 1 no registra una recuperación que todavía no terminó');
  perform prueba.igual(prueba.eventos(a, 'recuperacion_ok'), 0, 'el paso 1 no marca la recuperación como terminada');

  -- Si borrar los factores falla, se reintenta sin escribir otro código: no se gasta ni se cuenta como fallo.
  if public.usar_codigo_recuperacion(a, prueba.hash(a::text, 'CODIGOA2')) <> 'pendiente' then raise exception 'FALLO: reintento con otro código'; end if;
  if public.usar_codigo_recuperacion(a, prueba.hash(a::text, 'MAL')) <> 'pendiente' then raise exception 'FALLO: reintento con código malo'; end if;
  perform prueba.igual(prueba.sin_usar(a), 9, 'un reintento no gasta otro código');
  perform prueba.igual(prueba.eventos(a, 'recuperacion_fallida'), 0, 'un reintento no cuenta como fallo');

  -- Paso 3: cierra una sola vez, revoca los demás y registra.
  if public.finalizar_recuperacion(a) <> 'finalizada' then raise exception 'FALLO: no finalizó'; end if;
  if public.finalizar_recuperacion(a) <> 'sin_pendiente' then raise exception 'FALLO: finalizar no es idempotente'; end if;
  if public.recuperacion_pendiente(a) then raise exception 'FALLO: sigue pendiente después de finalizar'; end if;
  perform prueba.igual(prueba.sin_usar(a), 0, 'al finalizar se revocan los demás códigos');
  perform prueba.igual(prueba.recuperados(a), 5, 'la recuperación queda una vez en el registro de cada una de las 5 organizaciones de A');
  perform prueba.igual(prueba.eventos(a, 'recuperacion_ok'), 1, 'un solo evento de recuperación');
  perform prueba.igual(prueba.eventos(a, 'codigos_revocados'), 1, 'un solo evento de revocación');
  if public.usar_codigo_recuperacion(a, prueba.hash(a::text, 'CODIGOA1')) <> 'invalido' then raise exception 'FALLO: un código se pudo usar dos veces'; end if;
  if public.usar_codigo_recuperacion(a, prueba.hash(a::text, 'CODIGOA2')) <> 'invalido' then raise exception 'FALLO: un código revocado siguió sirviendo'; end if;
  if public.finalizar_recuperacion(b) <> 'sin_pendiente' then raise exception 'FALLO: se finalizó una recuperación que nunca empezó'; end if;
  perform prueba.igual(prueba.recuperados(b), 0, 'B no tiene recuperaciones registradas');
end $$;

-- ---------- Una recuperación vencida no se puede cerrar; los códigos no usados siguen sirviendo ----------
reset role;
set role authenticated;
select prueba.sesion('aaaaaaaa-0000-4000-8000-000000000001', 'aal2');
select public.guardar_codigos_recuperacion(array(select prueba.hash(auth.uid()::text, 'VENCE' || i) from generate_series(1, 10) i));
reset role;
set role service_role;
select public.usar_codigo_recuperacion('aaaaaaaa-0000-4000-8000-000000000001', prueba.hash('aaaaaaaa-0000-4000-8000-000000000001', 'VENCE1'));
reset role;
update public.seguridad_recuperaciones set vence_en = now() - interval '1 second'
  where usuario_id = 'aaaaaaaa-0000-4000-8000-000000000001' and estado = 'pendiente';
set role service_role;
do $$
declare a uuid := 'aaaaaaaa-0000-4000-8000-000000000001';
begin
  -- Vencida: el servidor ya no la puede retomar sin código.
  if public.recuperacion_pendiente(a) then raise exception 'FALLO: una recuperación vencida sigue pendiente'; end if;
  if public.usar_codigo_recuperacion(a, prueba.hash(a::text, 'VENCE1')) <> 'invalido' then raise exception 'FALLO: el código de una recuperación vencida volvió a servir'; end if;
  if public.finalizar_recuperacion(a) <> 'sin_pendiente' then raise exception 'FALLO: se finalizó una recuperación vencida'; end if;
  perform prueba.igual(prueba.sin_usar(a), 9, 'una recuperación vencida no revoca los demás códigos');
  perform prueba.igual(prueba.recuperados(a), 5, 'una recuperación vencida no se registra como hecha');
  if public.usar_codigo_recuperacion(a, prueba.hash(a::text, 'VENCE2')) <> 'iniciada' then raise exception 'FALLO: después de vencer no se puede volver a empezar'; end if;
end $$;
-- Si vence MIENTRAS se borraban los factores (sin que otro intento la marque vencida), finalizar igual la cierra:
-- la revocación y el registro no se pierden.
reset role;
update public.seguridad_recuperaciones set vence_en = now() - interval '1 second'
  where usuario_id = 'aaaaaaaa-0000-4000-8000-000000000001' and estado = 'pendiente';
set role service_role;
do $$
declare a uuid := 'aaaaaaaa-0000-4000-8000-000000000001';
begin
  if public.finalizar_recuperacion(a) <> 'finalizada' then raise exception 'FALLO: se perdió el cierre de una recuperación que venció al final'; end if;
  perform prueba.igual(prueba.sin_usar(a), 0, 'ese cierre revoca los demás códigos');
  perform prueba.igual(prueba.recuperados(a), 10, 'ese cierre queda registrado');
end $$;

-- ---------- Límite por persona: solo cuentan fallos reales; insistir durante el bloqueo no lo prolonga ----------
reset role;
set role authenticated;
select prueba.sesion('aaaaaaaa-0000-4000-8000-000000000001', 'aal2');
select public.guardar_codigos_recuperacion(array(select prueba.hash(auth.uid()::text, 'NUEVOA' || i) from generate_series(1, 10) i));
reset role;
-- Los fallos anteriores de A (reuso, revocado y vencido) ya quedaron fuera de la ventana.
update public.seguridad_eventos set creado_en = now() - interval '1 day'
  where usuario_id = 'aaaaaaaa-0000-4000-8000-000000000001' and evento = 'recuperacion_fallida';
set role service_role;
do $$
declare a uuid := 'aaaaaaaa-0000-4000-8000-000000000001'; b uuid := 'bbbbbbbb-0000-4000-8000-000000000002';
begin
  for i in 1..5 loop perform public.usar_codigo_recuperacion(a, prueba.hash(a::text, 'MAL' || i)); end loop;
  if public.usar_codigo_recuperacion(a, prueba.hash(a::text, 'NUEVOA3')) <> 'bloqueado' then raise exception 'FALLO: no se bloqueó tras 5 fallos'; end if;
  for i in 1..10 loop perform public.usar_codigo_recuperacion(a, prueba.hash(a::text, 'INSISTE' || i)); end loop;
  perform prueba.igual(prueba.eventos(a, 'recuperacion_fallida'), 8, 'los intentos durante el bloqueo no cuentan como fallos (3 viejos + 5)');
  perform prueba.igual(prueba.eventos(a, 'recuperacion_bloqueada'), 11, 'cada intento bloqueado queda registrado aparte');
  perform prueba.igual(prueba.sin_usar(a), 10, 'el bloqueo no consumió códigos');
  -- B tiene su propio contador.
  if public.usar_codigo_recuperacion(b, 'f' || repeat('0', 63)) <> 'invalido' then raise exception 'FALLO: el bloqueo de A alcanzó a B'; end if;
end $$;
-- Pasan 16 minutos desde los fallos reales (los intentos bloqueados siguen siendo recientes): el bloqueo termina.
reset role;
update public.seguridad_eventos set creado_en = now() - interval '16 minutes'
  where usuario_id = 'aaaaaaaa-0000-4000-8000-000000000001' and evento = 'recuperacion_fallida' and creado_en > now() - interval '1 hour';
set role service_role;
do $$
declare a uuid := 'aaaaaaaa-0000-4000-8000-000000000001';
begin
  if public.usar_codigo_recuperacion(a, prueba.hash(a::text, 'NUEVOA3')) <> 'iniciada' then
    raise exception 'FALLO: el bloqueo se prolongó por intentos hechos durante el bloqueo';
  end if;
  if public.finalizar_recuperacion(a) <> 'finalizada' then raise exception 'FALLO: no finalizó la tercera'; end if;
end $$;

-- ---------- Límite por IP: 20 fallos por hora desde una IP bloquean a cualquier persona desde esa IP ----------
reset role;
insert into public.seguridad_eventos (usuario_id, evento, ip_hash, creado_en)
  select 'aaaaaaaa-0000-4000-8000-000000000001', 'recuperacion_fallida', repeat('a', 64), now() - interval '20 minutes'
  from generate_series(1, 20);
set role authenticated;
select prueba.sesion('bbbbbbbb-0000-4000-8000-000000000002', 'aal2');
select public.guardar_codigos_recuperacion(array(select prueba.hash(auth.uid()::text, 'CODIGOB' || i) from generate_series(1, 10) i));
reset role;
set role service_role;
do $$
declare b uuid := 'bbbbbbbb-0000-4000-8000-000000000002';
begin
  if public.usar_codigo_recuperacion(b, prueba.hash(b::text, 'CODIGOB1'), repeat('a', 64)) <> 'bloqueado' then
    raise exception 'FALLO: una IP con 20 fallos en la hora no quedó bloqueada';
  end if;
  perform prueba.igual(prueba.eventos(b, 'recuperacion_bloqueada_ip'), 1, 'el bloqueo por IP queda registrado');
  perform prueba.igual(prueba.sin_usar(b), 10, 'el bloqueo por IP no consumió códigos');
  if public.usar_codigo_recuperacion(b, prueba.hash(b::text, 'CODIGOB1'), repeat('b', 64)) <> 'iniciada' then
    raise exception 'FALLO: el bloqueo de una IP alcanzó a otra IP';
  end if;
  if public.finalizar_recuperacion(b) <> 'finalizada' then raise exception 'FALLO: B no finalizó'; end if;
  -- Un valor que no es un hash se ignora: nunca se guarda una IP en claro.
  if public.usar_codigo_recuperacion(b, prueba.hash(b::text, 'X'), '1.2.3.4') <> 'invalido' then raise exception 'FALLO: ip inválida'; end if;
end $$;
reset role;
do $$ begin
  if exists (select 1 from public.seguridad_eventos where ip_hash is not null and ip_hash !~ '^[0-9a-f]{64}$') then
    raise exception 'FALLO: se guardó una IP en claro';
  end if;
  perform prueba.debe_fallar($q$ insert into public.seguridad_eventos (usuario_id, evento, ip_hash) values ('aaaaaaaa-0000-4000-8000-000000000001', 'recuperacion_fallida', '1.2.3.4') $q$, 'guardar una IP en claro');
end $$;

-- ---------- Cada persona ve solo sus eventos de seguridad ----------
set role authenticated;
select prueba.sesion('bbbbbbbb-0000-4000-8000-000000000002', 'aal2');
do $$ begin
  perform prueba.igual((select count(*) from public.seguridad_eventos where usuario_id <> auth.uid()), 0, 'B ve eventos de A');
end $$;
select prueba.sesion('aaaaaaaa-0000-4000-8000-000000000001', 'aal2');
do $$ begin
  perform prueba.igual((select count(*) from public.seguridad_eventos where evento = 'recuperacion_ok'), 3, 'A ve sus avisos de recuperación');
end $$;
reset role;

\o
\echo 'OK: recuperación del segundo factor (dos pasos recuperables e idempotentes, vencimiento, revocación, límites por persona e IP sin perpetuarse, registro)'

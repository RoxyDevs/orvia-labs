-- Recuperación del segundo factor: códigos de un solo uso, revocación, límite de intentos, registro y aislamiento.
-- Corre después de 01 (usa las personas A y B y sus cuentas).
\set ON_ERROR_STOP 1
\set QUIET 1
\o /dev/null

-- En la app el hash es HMAC(secreto del servidor, persona:código) (probado en src/lib/seguridad/codigos.test.ts).
-- La base solo ve 64 hex atados a la persona; acá se imita con sha256 sin depender de extensiones.
create function prueba.hash(u text, c text) returns text language sql immutable as $$
  select encode(sha256(convert_to('secreto-de-prueba|' || u || ':' || c, 'UTF8')), 'hex')
$$;
grant usage on schema prueba to service_role, anon;
grant execute on function prueba.debe_fallar(text, text) to anon;
grant execute on function prueba.hash(text, text) to authenticated, service_role;

-- ---------- Generar y leer ----------
set role authenticated;
select prueba.sesion('aaaaaaaa-0000-4000-8000-000000000001', 'aal2');
select public.guardar_codigos_recuperacion(array(select prueba.hash(auth.uid()::text, 'CODIGOA' || i) from generate_series(1, 10) i));
do $$ begin
  perform prueba.igual(public.codigos_recuperacion_restantes(), 10, 'A tiene 10 códigos');
  perform prueba.debe_fallar($q$ select * from public.seguridad_codigos $q$, 'leer los hashes desde la app');
  perform prueba.debe_fallar($q$ delete from public.seguridad_codigos $q$, 'borrar códigos desde la app');
  perform prueba.debe_fallar($q$ insert into public.seguridad_eventos (usuario_id, evento) values (auth.uid(), 'recuperacion_ok') $q$, 'falsificar un evento');
  perform prueba.debe_fallar($q$ delete from public.seguridad_eventos $q$, 'borrar eventos de seguridad');
  perform prueba.debe_fallar($q$ select public.guardar_codigos_recuperacion(array['abc']) $q$, 'códigos mal formados');
  perform prueba.debe_fallar($q$ select public.guardar_codigos_recuperacion(array(select prueba.hash('x', 'R') from generate_series(1, 10))) $q$, 'códigos repetidos');
  perform prueba.debe_fallar($q$ select public.guardar_codigos_recuperacion(array(select prueba.hash('x', 'N' || i) from generate_series(1, 9) i)) $q$, 'menos de 10 códigos');
  perform prueba.debe_fallar($q$ select public.usar_codigo_recuperacion(auth.uid(), prueba.hash(auth.uid()::text, 'CODIGOA1')) $q$, 'una persona usa la función de servicio');
  perform prueba.igual(public.codigos_recuperacion_restantes(), 10, 'los intentos inválidos no cambiaron los códigos');
end $$;

-- ---------- Sin segundo factor no se generan ni se cuentan códigos (una contraseña robada no los reemplaza) ----------
select prueba.sesion('aaaaaaaa-0000-4000-8000-000000000001', 'aal1');
do $$ begin
  perform prueba.debe_fallar($q$ select public.guardar_codigos_recuperacion(array(select prueba.hash(auth.uid()::text, 'X' || i) from generate_series(1, 10) i)) $q$, 'aal1 reemplaza códigos');
  perform prueba.debe_fallar($q$ select public.codigos_recuperacion_restantes() $q$, 'aal1 cuenta códigos');
  perform prueba.igual((select count(*) from public.seguridad_eventos), 0, 'aal1 ve eventos de seguridad');
end $$;
-- Sin sesión (anon) tampoco.
reset role;
set role anon;
do $$ begin
  perform prueba.debe_fallar($q$ select public.usar_codigo_recuperacion('aaaaaaaa-0000-4000-8000-000000000001', 'x') $q$, 'anon canjea códigos');
  perform prueba.debe_fallar($q$ select public.codigos_recuperacion_restantes() $q$, 'anon cuenta códigos');
end $$;

-- ---------- Canje (solo servidor): un solo uso, revoca los demás, atado a la persona ----------
reset role;
set role service_role;
do $$
declare a uuid := 'aaaaaaaa-0000-4000-8000-000000000001'; b uuid := 'bbbbbbbb-0000-4000-8000-000000000002';
begin
  -- El código de A presentado como si fuera de B: inválido (el hash está atado a la persona).
  if public.usar_codigo_recuperacion(b, prueba.hash(a::text, 'CODIGOA1')) <> 'invalido' then raise exception 'FALLO: B usó un código de A'; end if;
  if public.usar_codigo_recuperacion(b, prueba.hash(b::text, 'CODIGOA1')) <> 'invalido' then raise exception 'FALLO: un código de A sirvió para B'; end if;
  if public.usar_codigo_recuperacion(null, prueba.hash(a::text, 'CODIGOA1')) <> 'invalido' then raise exception 'FALLO: persona nula'; end if;
  if (select count(*) from public.seguridad_codigos where usuario_id = a and usado_en is null) <> 10 then
    raise exception 'FALLO: los intentos de B tocaron los códigos de A';
  end if;
  if public.usar_codigo_recuperacion(a, prueba.hash(a::text, 'CODIGOA1')) <> 'ok' then raise exception 'FALLO: código válido rechazado'; end if;
  if public.usar_codigo_recuperacion(a, prueba.hash(a::text, 'CODIGOA1')) <> 'invalido' then raise exception 'FALLO: un código se pudo usar dos veces'; end if;
  if public.usar_codigo_recuperacion(a, prueba.hash(a::text, 'CODIGOA2')) <> 'invalido' then raise exception 'FALLO: después de una recuperación los demás códigos siguen sirviendo'; end if;
  if (select count(*) from public.seguridad_codigos where usuario_id = a and usado_en is null) <> 0 then
    raise exception 'FALLO: quedaron códigos sin revocar';
  end if;
end $$;

-- ---------- Códigos nuevos y límite de intentos ----------
reset role;
set role authenticated;
select prueba.sesion('aaaaaaaa-0000-4000-8000-000000000001', 'aal2');
select public.guardar_codigos_recuperacion(array(select prueba.hash(auth.uid()::text, 'NUEVOA' || i) from generate_series(1, 10) i));
reset role;
set role service_role;
do $$
declare a uuid := 'aaaaaaaa-0000-4000-8000-000000000001';
begin
  -- Ya hay 2 fallos de A (reuso y código revocado); 3 más llegan al límite de 5 y el siguiente, aunque sea válido,
  -- queda bloqueado sin gastar códigos.
  for i in 1..3 loop perform public.usar_codigo_recuperacion(a, prueba.hash(a::text, 'MAL' || i)); end loop;
  if public.usar_codigo_recuperacion(a, prueba.hash(a::text, 'NUEVOA3')) <> 'bloqueado' then raise exception 'FALLO: no se bloqueó tras 5 fallos'; end if;
  if (select count(*) from public.seguridad_codigos where usuario_id = a and usado_en is null) <> 10 then
    raise exception 'FALLO: el bloqueo consumió códigos';
  end if;
  -- B tiene su propio contador: los fallos de A no lo bloquean.
  if public.usar_codigo_recuperacion('bbbbbbbb-0000-4000-8000-000000000002', 'f' || repeat('0', 63)) <> 'invalido' then
    raise exception 'FALLO: el bloqueo de A alcanzó a B';
  end if;
end $$;

-- ---------- Registro y eventos ----------
reset role;
do $$
declare a uuid := 'aaaaaaaa-0000-4000-8000-000000000001';
begin
  perform prueba.igual((select count(*) from public.registro where accion = 'segundo_factor_recuperado' and usuario_id = a), 5,
    'la recuperación queda en el registro de cada una de las 5 organizaciones de A');
  perform prueba.igual((select count(*) from public.seguridad_eventos where usuario_id = a and evento = 'recuperacion_ok'), 1, 'evento de recuperación');
  perform prueba.igual((select count(*) from public.seguridad_eventos where usuario_id = a and evento = 'codigos_revocados'), 1, 'evento de revocación');
  perform prueba.igual((select count(*) from public.seguridad_eventos where usuario_id = a and evento = 'recuperacion_fallida'), 5, 'cada intento fallido queda registrado');
  perform prueba.igual((select count(*) from public.seguridad_eventos where usuario_id = a and evento = 'recuperacion_bloqueada'), 1, 'el bloqueo queda registrado');
  perform prueba.igual((select count(*) from public.seguridad_eventos where usuario_id = a and evento = 'codigos_generados'), 2, 'cada generación queda registrada');
end $$;

-- Cada persona ve solo sus eventos de seguridad (el aviso del panel no muestra los de otra persona).
set role authenticated;
select prueba.sesion('bbbbbbbb-0000-4000-8000-000000000002', 'aal2');
do $$ begin
  perform prueba.igual((select count(*) from public.seguridad_eventos where usuario_id <> auth.uid()), 0, 'B ve eventos de A');
  perform prueba.igual(public.codigos_recuperacion_restantes(), 0, 'B no tiene códigos de A');
end $$;
select prueba.sesion('aaaaaaaa-0000-4000-8000-000000000001', 'aal2');
do $$ begin
  perform prueba.igual((select count(*) from public.seguridad_eventos where evento = 'recuperacion_ok'), 1, 'A ve su aviso de recuperación');
end $$;
reset role;

\o
\echo 'OK: recuperación del segundo factor (un solo uso, revocación, atado a la persona, límite de intentos, sin atajo con aal1, registro)'

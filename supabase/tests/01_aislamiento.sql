-- Pruebas de aislamiento entre cuentas, segundo factor y registro de actividad.
-- Se ejecutan con scripts/test-db.sh sobre una base vacía con todas las migraciones aplicadas.
-- Cada fallo corta la ejecución con un mensaje que empieza con "FALLO".
\set ON_ERROR_STOP 1
\set QUIET 1
\o /dev/null

insert into auth.users values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'a@prueba.test'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'b@prueba.test');

-- Ayudas: cambiar de "sesión" y verificar que algo falle.
create schema prueba;
grant usage on schema prueba to authenticated;
create function prueba.sesion(p_usuario text, p_aal text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_usuario, 'aal', p_aal, 'role', 'authenticated')::text, false);
$$;
create function prueba.debe_fallar(p_sql text, p_que text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    return;
  end;
  raise exception 'FALLO: debía rechazarse: %', p_que;
end $$;
create function prueba.igual(p_obtenido bigint, p_esperado bigint, p_que text) returns void language plpgsql as $$
begin
  if p_obtenido is distinct from p_esperado then
    raise exception 'FALLO: % (esperado %, obtenido %)', p_que, p_esperado, p_obtenido;
  end if;
end $$;
grant execute on all functions in schema prueba to authenticated;

set role authenticated;

-- ---------- A crea su cuenta y datos (con segundo factor) ----------
select prueba.sesion('aaaaaaaa-0000-4000-8000-000000000001', 'aal2');
select set_config('prueba.cuenta_a', public.crear_cuenta('Negocio A')::text, false);
select set_config('prueba.doc_a', public.agregar_conocimiento(current_setting('prueba.cuenta_a')::uuid, 'Precios A', 'Lista de precios privada de A')::text, false);
select set_config('prueba.apr_a', public.proponer_aprobacion(current_setting('prueba.cuenta_a')::uuid, 'instagram', 'Post A', 'Contenido privado A')::text, false);
select public.guardar_perfil(current_setting('prueba.cuenta_a')::uuid, 'Descripción de A', '', '', '');
select public.guardar_proyecto_ugc(current_setting('prueba.cuenta_a')::uuid, null, 'Marca A', 'contactada', current_date, 100, 'USD', '');
select public.guardar_red(current_setting('prueba.cuenta_a')::uuid, 'instagram', 1::smallint, 'a_ig', '', 10, null, null, null);
select public.guardar_novedades(true, 'prueba');

do $$ begin
  perform prueba.igual((select count(*) from public.aprobaciones), 1, 'A ve su aprobación');
  perform prueba.igual((select count(*) from public.conocimiento), 1, 'A ve su conocimiento');
  perform prueba.debe_fallar($q$ update public.registro set accion = 'borrado' $q$, 'la dueña edita el registro');
  perform prueba.debe_fallar($q$ delete from public.registro $q$, 'la dueña borra el registro');
end $$;

-- ---------- Varias organizaciones por persona, pero una sola prueba gratis ----------
select set_config('prueba.cuenta_a2', public.crear_cuenta('Segundo negocio de A')::text, false);
do $$
declare a2 uuid := current_setting('prueba.cuenta_a2')::uuid;
begin
  perform prueba.igual((select count(*) from public.cuentas where id = current_setting('prueba.cuenta_a')::uuid and prueba_hasta > now()), 1, 'la primera cuenta tiene prueba');
  perform prueba.igual((select count(*) from public.cuentas where id = a2 and prueba_hasta > now()), 0, 'la segunda cuenta no tiene prueba');
  perform prueba.igual((select count(*) from public.cuentas), 2, 'A ve sus dos cuentas');
  perform public.crear_cuenta('Tercero de A');
  perform public.crear_cuenta('Cuarto de A');
  perform public.crear_cuenta('Quinto de A');
  perform prueba.debe_fallar($q$ select public.crear_cuenta('Sexto de A') $q$, 'más de 5 cuentas propias');
  perform prueba.igual((select count(*) from public.cuentas where prueba_hasta > now()), 1, 'una sola prueba entre las 5 cuentas');
end $$;

-- ---------- Sin segundo factor (aal1): no ve ni toca nada, ni siquiera lo propio ----------
select prueba.sesion('aaaaaaaa-0000-4000-8000-000000000001', 'aal1');
do $$
declare c uuid := current_setting('prueba.cuenta_a')::uuid;
begin
  perform prueba.igual((select count(*) from public.cuentas), 0, 'aal1: cuentas');
  perform prueba.igual((select count(*) from public.miembros), 0, 'aal1: miembros');
  perform prueba.igual((select count(*) from public.aprobaciones), 0, 'aal1: aprobaciones');
  perform prueba.igual((select count(*) from public.registro), 0, 'aal1: registro');
  perform prueba.igual((select count(*) from public.perfiles), 0, 'aal1: perfiles');
  perform prueba.igual((select count(*) from public.conocimiento), 0, 'aal1: conocimiento');
  perform prueba.igual((select count(*) from public.proyectos_ugc), 0, 'aal1: proyectos_ugc');
  perform prueba.igual((select count(*) from public.redes_sociales), 0, 'aal1: redes_sociales');
  perform prueba.igual((select count(*) from public.novedades_preferencias), 0, 'aal1: novedades');
  perform prueba.igual((select count(*) from public.buscar_conocimiento(c, 'precios', 5)), 0, 'aal1: buscar_conocimiento');
  perform prueba.debe_fallar(format($q$ select public.decidir_aprobacion(%L, 'aprobada') $q$, current_setting('prueba.apr_a')), 'aal1: decidir');
  perform prueba.debe_fallar(format($q$ select public.agregar_conocimiento(%L, 'x', 'texto de prueba largo') $q$, c), 'aal1: agregar conocimiento');
  perform prueba.debe_fallar(format($q$ select public.guardar_perfil(%L, 'x', '', '', '') $q$, c), 'aal1: guardar perfil');
  perform prueba.debe_fallar(format($q$ select public.iniciar_suscripcion(%L, 'pack-pyme', 'mensual', 'ref-aal1') $q$, c), 'aal1: iniciar suscripción');
  perform prueba.debe_fallar(format($q$ select public.cancelar_suscripcion(%L) $q$, c), 'aal1: cancelar suscripción');
  perform prueba.debe_fallar(format($q$ select public.reservar_generacion(%L, 'contenido', 5) $q$, c), 'aal1: reservar generación');
  perform prueba.debe_fallar($q$ select public.guardar_novedades(false) $q$, 'aal1: guardar novedades');
  perform prueba.debe_fallar($q$ select public.crear_cuenta('Cuenta aal1') $q$, 'aal1: crear cuenta');
end $$;

-- ---------- B (con segundo factor) contra la cuenta de A ----------
-- Foto de la cuenta de A antes de los intentos de B: después se verifica que no cambió nada.
reset role;
select set_config('prueba.huella_a', (
  select md5(string_agg(x, '|' order by x)) from (
    select 'r:' || id || accion || detalle::text as x from public.registro where cuenta_id = current_setting('prueba.cuenta_a')::uuid
    union all select 'u:' || id from public.uso_agentes where cuenta_id = current_setting('prueba.cuenta_a')::uuid
    union all select 'a:' || id || estado || coalesce(decidida_por::text, '') from public.aprobaciones where cuenta_id = current_setting('prueba.cuenta_a')::uuid
    union all select 'k:' || id || titulo || contenido from public.conocimiento where cuenta_id = current_setting('prueba.cuenta_a')::uuid
    union all select 'p:' || descripcion from public.perfiles where cuenta_id = current_setting('prueba.cuenta_a')::uuid
    union all select 'g:' || id || marca || estado from public.proyectos_ugc where cuenta_id = current_setting('prueba.cuenta_a')::uuid
    union all select 'n:' || red || puesto || usuario from public.redes_sociales where cuenta_id = current_setting('prueba.cuenta_a')::uuid
    union all select 's:' || estado from public.suscripciones where cuenta_id = current_setting('prueba.cuenta_a')::uuid
    union all select 'm:' || usuario_id || rol from public.miembros where cuenta_id = current_setting('prueba.cuenta_a')::uuid
    union all select 'c:' || nombre || plan from public.cuentas where id = current_setting('prueba.cuenta_a')::uuid
  ) t), false);
set role authenticated;
select prueba.sesion('bbbbbbbb-0000-4000-8000-000000000002', 'aal2');
select set_config('prueba.cuenta_b', public.crear_cuenta('Negocio B')::text, false);
do $$
declare
  a uuid := current_setting('prueba.cuenta_a')::uuid;
  b uuid := current_setting('prueba.cuenta_b')::uuid;
  apr text := current_setting('prueba.apr_a');
  doc text := current_setting('prueba.doc_a');
begin
  -- Lecturas: solo lo propio.
  perform prueba.igual((select count(*) from public.cuentas where id = a), 0, 'B lee la cuenta de A');
  perform prueba.igual((select count(*) from public.miembros where cuenta_id = a), 0, 'B lee miembros de A');
  perform prueba.igual((select count(*) from public.aprobaciones where cuenta_id = a), 0, 'B lee aprobaciones de A');
  perform prueba.igual((select count(*) from public.registro where cuenta_id = a), 0, 'B lee el registro de A');
  perform prueba.igual((select count(*) from public.perfiles where cuenta_id = a), 0, 'B lee el perfil de A');
  perform prueba.igual((select count(*) from public.conocimiento where cuenta_id = a), 0, 'B lee el conocimiento de A');
  perform prueba.igual((select count(*) from public.proyectos_ugc where cuenta_id = a), 0, 'B lee los proyectos UGC de A');
  perform prueba.igual((select count(*) from public.redes_sociales where cuenta_id = a), 0, 'B lee las redes de A');
  perform prueba.igual((select count(*) from public.redes_historial where cuenta_id = a), 0, 'B lee el historial de redes de A');
  perform prueba.igual((select count(*) from public.novedades_preferencias), 0, 'B lee preferencias de otra persona');
  perform prueba.igual((select count(*) from public.buscar_conocimiento(a, 'precios', 5)), 0, 'B busca en el conocimiento de A');
  perform prueba.igual((select count(*) from public.cuentas), 1, 'B ve solo su cuenta');

  -- Escrituras por funciones sobre A: todas rechazadas.
  perform prueba.debe_fallar(format($q$ select public.decidir_aprobacion(%L, 'aprobada') $q$, apr), 'B decide en A');
  perform prueba.debe_fallar(format($q$ select public.reabrir_aprobacion(%L) $q$, apr), 'B reabre en A');
  perform prueba.debe_fallar(format($q$ select public.borrar_conocimiento(%L) $q$, doc), 'B borra conocimiento de A');
  perform prueba.debe_fallar(format($q$ select public.agregar_conocimiento(%L, 'x', 'inyectado por B') $q$, a), 'B agrega conocimiento en A');
  perform prueba.debe_fallar(format($q$ select public.proponer_aprobacion(%L, 'otro', 'x', 'inyectado') $q$, a), 'B propone en A');
  perform prueba.debe_fallar(format($q$ select public.proponer_respuesta(%L, 'x', 'inyectado', false) $q$, a), 'B propone respuesta en A');
  perform prueba.debe_fallar(format($q$ select public.guardar_perfil(%L, 'cambiado por B', '', '', '') $q$, a), 'B cambia el perfil de A');
  perform prueba.debe_fallar(format($q$ select public.guardar_red(%L, 'tiktok', 1::smallint, 'b', '', 1, null, null, null) $q$, a), 'B guarda red en A');
  perform prueba.debe_fallar(format($q$ select public.quitar_red(%L, 'instagram', 1::smallint) $q$, a), 'B quita red de A');
  perform prueba.debe_fallar(format($q$ select public.guardar_proyecto_ugc(%L, null, 'x', 'contactada', current_date, 1, 'USD', '') $q$, a), 'B crea proyecto UGC en A');
  perform prueba.debe_fallar(format($q$ select public.guardar_analisis(%L, '{}'::jsonb) $q$, a), 'B guarda análisis en A');
  perform prueba.debe_fallar(format($q$ select public.iniciar_suscripcion(%L, 'pack-pyme', 'mensual', 'ref-b') $q$, a), 'B inicia suscripción de A');
  perform prueba.debe_fallar(format($q$ select public.cancelar_suscripcion(%L) $q$, a), 'B cancela suscripción de A');
  perform prueba.debe_fallar(format($q$ select public.reservar_generacion(%L, 'contenido', 5) $q$, a), 'B gasta el cupo de A');

  -- Escrituras directas: sin permiso.
  perform prueba.debe_fallar(format($q$ insert into public.miembros values (%L, auth.uid(), 'dueno') $q$, a), 'B se suma como dueño de A');
  perform prueba.debe_fallar($q$ update public.cuentas set plan = 'creadora' $q$, 'B se regala el plan creadora');
  perform prueba.debe_fallar(format($q$ insert into public.suscripciones (cuenta_id, plan_id, estado) values (%L, 'pack-pyme', 'activa') $q$, b), 'B se activa una suscripción');
  perform prueba.debe_fallar($q$ select public.aplicar_estado_pago('x', 'activa', null) $q$, 'B llama al aviso de pago');
  perform prueba.debe_fallar($q$ select public.baja_novedades(auth.uid()) $q$, 'B llama a la baja de servicio');
  perform prueba.debe_fallar($q$ insert into public.registro (cuenta_id, accion) values (current_setting('prueba.cuenta_b')::uuid, 'falso') $q$, 'B escribe el registro a mano');
end $$;

-- ---------- Registro: las decisiones no se pueden hacer por fuera de las funciones ----------
select set_config('prueba.apr_b', public.proponer_aprobacion(current_setting('prueba.cuenta_b')::uuid, 'instagram', 'Post B', 'B')::text, false);
do $$
declare apr uuid := current_setting('prueba.apr_b')::uuid;
begin
  perform prueba.debe_fallar(format($q$ update public.aprobaciones set estado = 'aprobada' where id = %L $q$, apr), 'UPDATE directo de una aprobación propia');
  perform public.decidir_aprobacion(apr, 'aprobada');
  perform prueba.igual((select count(*) from public.registro where accion = 'aprobacion_aprobada' and detalle ->> 'aprobacion_id' = apr::text), 1, 'la decisión queda en el registro');
end $$;

-- ---------- Los datos de A siguen intactos: ningún intento rechazado dejó efectos ----------
reset role;
do $$
declare a uuid := current_setting('prueba.cuenta_a')::uuid;
begin
  if current_setting('prueba.huella_a') is distinct from (
    select md5(string_agg(x, '|' order by x)) from (
      select 'r:' || id || accion || detalle::text as x from public.registro where cuenta_id = a
      union all select 'u:' || id from public.uso_agentes where cuenta_id = a
      union all select 'a:' || id || estado || coalesce(decidida_por::text, '') from public.aprobaciones where cuenta_id = a
      union all select 'k:' || id || titulo || contenido from public.conocimiento where cuenta_id = a
      union all select 'p:' || descripcion from public.perfiles where cuenta_id = a
      union all select 'g:' || id || marca || estado from public.proyectos_ugc where cuenta_id = a
      union all select 'n:' || red || puesto || usuario from public.redes_sociales where cuenta_id = a
      union all select 's:' || estado from public.suscripciones where cuenta_id = a
      union all select 'm:' || usuario_id || rol from public.miembros where cuenta_id = a
      union all select 'c:' || nombre || plan from public.cuentas where id = a
    ) t) then
    raise exception 'FALLO: los intentos rechazados de B cambiaron algo en la cuenta de A (registro, cupos o datos)';
  end if;
  -- La base garantiza una sola prueba por persona aunque dos altas lleguen a la vez.
  perform prueba.debe_fallar(format($q$ insert into public.cuentas (nombre, creada_por, con_prueba) values ('Carrera', %L, true) $q$,
    'aaaaaaaa-0000-4000-8000-000000000001'), 'segunda prueba gratis para la misma persona (índice único)');
  perform prueba.igual((select count(*) from public.aprobaciones where cuenta_id = a and estado = 'pendiente'), 1, 'aprobación de A intacta');
  perform prueba.igual((select count(*) from public.conocimiento where cuenta_id = a), 1, 'conocimiento de A intacto');
  perform prueba.igual((select count(*) from public.perfiles where cuenta_id = a and descripcion = 'Descripción de A'), 1, 'perfil de A intacto');
  perform prueba.igual((select count(*) from public.miembros where cuenta_id = a), 1, 'miembros de A intactos');
  perform prueba.igual((select count(*) from public.redes_sociales where cuenta_id = a), 1, 'redes de A intactas');
end $$;

-- ---------- Toda tabla de public tiene RLS y la política de segundo factor ----------
do $$
declare t text;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind = 'r' loop
    if not (select relrowsecurity from pg_class where oid = ('public.' || quote_ident(t))::regclass) then
      raise exception 'FALLO: la tabla % no tiene RLS', t;
    end if;
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t
                   and policyname = 'requiere_segundo_factor' and permissive = 'RESTRICTIVE') then
      raise exception 'FALLO: la tabla % no tiene la política requiere_segundo_factor', t;
    end if;
  end loop;
end $$;

\o
\echo 'OK: aislamiento, segundo factor y registro verificados'

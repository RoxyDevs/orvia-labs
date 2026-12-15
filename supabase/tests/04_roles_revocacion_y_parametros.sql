-- Autorización por comportamiento: roles dentro de una misma organización, miembros revocados
-- con la sesión todavía abierta, y funciones privilegiadas con parámetros manipulados.
-- Usa las ayudas del esquema "prueba" creadas en 01_aislamiento.sql.
\set ON_ERROR_STOP 1
\set QUIET 1
\o /dev/null

insert into auth.users values
  ('d0d0d0d0-0000-4000-8000-000000000001', 'duena@prueba.test'),
  ('e0e0e0e0-0000-4000-8000-000000000002', 'editor@prueba.test'),
  ('10101010-0000-4000-8000-000000000003', 'lector@prueba.test'),
  ('f0f0f0f0-0000-4000-8000-000000000004', 'ajena@prueba.test');

create function prueba.huella(c uuid) returns text language sql security definer set search_path = public as $$
  select md5(coalesce(string_agg(x, '|' order by x), '')) from (
    select 'r:' || id || accion || detalle::text as x from public.registro where cuenta_id = c
    union all select 'u:' || id || agente from public.uso_agentes where cuenta_id = c
    union all select 'a:' || id || estado || titulo || contenido || coalesce(decidida_por::text, '') from public.aprobaciones where cuenta_id = c
    union all select 'k:' || id || titulo || contenido from public.conocimiento where cuenta_id = c
    union all select 'p:' || descripcion from public.perfiles where cuenta_id = c
    union all select 'g:' || id || marca || estado || seguimiento_hecho from public.proyectos_ugc where cuenta_id = c
    union all select 'n:' || red || puesto || usuario from public.redes_sociales where cuenta_id = c
    union all select 'h:' || red || dia || seguidores from public.redes_historial where cuenta_id = c
    union all select 'x:' || id from public.analisis_redes where cuenta_id = c
    union all select 'o:' || id || titulo from public.resultados_publicaciones where cuenta_id = c
    union all select 's:' || estado || plan_id || coalesce(referencia, '') from public.suscripciones where cuenta_id = c
    union all select 'm:' || usuario_id || rol from public.miembros where cuenta_id = c
    union all select 'c:' || nombre || plan || prueba_hasta from public.cuentas where id = c
  ) t
$$;
grant execute on function prueba.huella(uuid) to authenticated;

set role authenticated;

-- ---------- La dueña crea su organización con datos de todos los tipos ----------
select prueba.sesion('d0d0d0d0-0000-4000-8000-000000000001', 'aal2');
select set_config('p4.org', public.crear_cuenta('Organización con equipo')::text, false);
select set_config('p4.doc', public.agregar_conocimiento(current_setting('p4.org')::uuid, 'Doc', 'Documento interno del equipo')::text, false);
select set_config('p4.apr', public.proponer_aprobacion(current_setting('p4.org')::uuid, 'instagram', 'Post', 'Borrador')::text, false);
select public.guardar_proyecto_ugc(current_setting('p4.org')::uuid, null, 'Marca', 'contactada', current_date, 50, 'USD', '');
select public.registrar_resultado(current_setting('p4.org')::uuid, 'instagram', 'Reel', current_date, null, 100, 10, 1, 0, 0, '');
select public.guardar_red(current_setting('p4.org')::uuid, 'instagram', 1::smallint, 'org_ig', '', 10, null, null, null);
select public.iniciar_suscripcion(current_setting('p4.org')::uuid, 'pack-pyme', 'mensual', 'ref-org-duena');

reset role;
select set_config('p4.ugc', (select id::text from public.proyectos_ugc where cuenta_id = current_setting('p4.org')::uuid), false);
select set_config('p4.res', (select id::text from public.resultados_publicaciones where cuenta_id = current_setting('p4.org')::uuid), false);
insert into public.miembros (cuenta_id, usuario_id, rol) values
  (current_setting('p4.org')::uuid, 'e0e0e0e0-0000-4000-8000-000000000002', 'editor'),
  (current_setting('p4.org')::uuid, '10101010-0000-4000-8000-000000000003', 'lector');
select set_config('p4.huella', prueba.huella(current_setting('p4.org')::uuid), false);

-- ---------- Lector: ve, pero no puede escribir nada ----------
set role authenticated;
select prueba.sesion('10101010-0000-4000-8000-000000000003', 'aal2');
do $$
declare
  o uuid := current_setting('p4.org')::uuid;
  apr text := current_setting('p4.apr'); doc text := current_setting('p4.doc');
  ugc text := current_setting('p4.ugc'); res text := current_setting('p4.res');
begin
  perform prueba.igual((select count(*) from public.conocimiento where cuenta_id = o), 1, 'el lector ve el conocimiento');
  perform prueba.debe_fallar(format($q$ select public.agregar_conocimiento(%L, 'x', 'escrito por lector') $q$, o), 'lector agrega conocimiento');
  perform prueba.debe_fallar(format($q$ select public.borrar_conocimiento(%L) $q$, doc), 'lector borra conocimiento');
  perform prueba.debe_fallar(format($q$ select public.proponer_aprobacion(%L, 'x', 'x', 'x') $q$, o), 'lector propone');
  perform prueba.debe_fallar(format($q$ select public.proponer_respuesta(%L, 'x', 'x', false) $q$, o), 'lector propone respuesta');
  perform prueba.debe_fallar(format($q$ select public.decidir_aprobacion(%L, 'aprobada') $q$, apr), 'lector decide');
  perform prueba.debe_fallar(format($q$ select public.reabrir_aprobacion(%L) $q$, apr), 'lector reabre');
  perform prueba.debe_fallar(format($q$ select public.guardar_perfil(%L, 'x', '', '', '') $q$, o), 'lector cambia el perfil');
  perform prueba.debe_fallar(format($q$ select public.guardar_red(%L, 'tiktok', 1::smallint, 'x', '', 1, null, null, null) $q$, o), 'lector guarda red');
  perform prueba.debe_fallar(format($q$ select public.quitar_red(%L, 'instagram', 1::smallint) $q$, o), 'lector quita red');
  perform prueba.debe_fallar(format($q$ select public.guardar_proyecto_ugc(%L, %L, 'x', 'contactada', current_date, 1, 'USD', '') $q$, o, ugc), 'lector edita UGC');
  perform prueba.debe_fallar(format($q$ select public.marcar_seguimiento_ugc(%L) $q$, ugc), 'lector marca seguimiento');
  perform prueba.debe_fallar(format($q$ select public.borrar_proyecto_ugc(%L) $q$, ugc), 'lector borra UGC');
  perform prueba.debe_fallar(format($q$ select public.registrar_resultado(%L, 'instagram', 'x', current_date, null, 1, 1, 1, 1, 1, '') $q$, o), 'lector registra resultado');
  perform prueba.debe_fallar(format($q$ select public.borrar_resultado(%L) $q$, res), 'lector borra resultado');
  perform prueba.debe_fallar(format($q$ select public.guardar_analisis(%L, '{}'::jsonb) $q$, o), 'lector guarda análisis');
  perform prueba.debe_fallar(format($q$ select public.reservar_generacion(%L, 'contenido', 5) $q$, o), 'lector gasta cupo de agentes');
  perform prueba.debe_fallar(format($q$ select public.iniciar_suscripcion(%L, 'pack-pyme', 'mensual', 'ref-lector') $q$, o), 'lector inicia suscripción');
  perform prueba.debe_fallar(format($q$ select public.cancelar_suscripcion(%L) $q$, o), 'lector cancela suscripción');
  perform prueba.debe_fallar(format($q$ update public.miembros set rol = 'dueno' where cuenta_id = %L $q$, o), 'lector se asciende a dueño');
end $$;

-- ---------- Editor: trabaja con el contenido, pero no toca facturación ni permisos ----------
select prueba.sesion('e0e0e0e0-0000-4000-8000-000000000002', 'aal2');
do $$
declare o uuid := current_setting('p4.org')::uuid;
begin
  perform prueba.debe_fallar(format($q$ select public.iniciar_suscripcion(%L, 'pack-pyme', 'anual', 'ref-editor') $q$, o), 'editor inicia suscripción');
  perform prueba.debe_fallar(format($q$ select public.cancelar_suscripcion(%L) $q$, o), 'editor cancela suscripción');
  perform prueba.debe_fallar(format($q$ update public.miembros set rol = 'dueno' where cuenta_id = %L $q$, o), 'editor se asciende a dueño');
  perform prueba.debe_fallar(format($q$ insert into public.miembros values (%L, 'f0f0f0f0-0000-4000-8000-000000000004', 'editor') $q$, o), 'editor invita a alguien por fuera');
  perform prueba.debe_fallar(format($q$ delete from public.miembros where cuenta_id = %L $q$, o), 'editor saca miembros');
  perform prueba.debe_fallar(format($q$ update public.cuentas set plan = 'creadora' where id = %L $q$, o), 'editor cambia el plan');
end $$;

-- Ningún intento rechazado del lector ni del editor dejó rastro.
reset role;
do $$ begin
  if prueba.huella(current_setting('p4.org')::uuid) is distinct from current_setting('p4.huella') then
    raise exception 'FALLO: intentos rechazados de lector/editor cambiaron datos, cupos o registro';
  end if;
end $$;

-- El editor sí puede hacer su trabajo (control positivo: la prueba no pasa porque todo falle).
set role authenticated;
select prueba.sesion('e0e0e0e0-0000-4000-8000-000000000002', 'aal2');
select public.agregar_conocimiento(current_setting('p4.org')::uuid, 'Del editor', 'Documento cargado por el editor');

-- ---------- Revocación: la sesión del editor sigue abierta, pero ya no es miembro ----------
reset role;
delete from public.miembros where usuario_id = 'e0e0e0e0-0000-4000-8000-000000000002';
select set_config('p4.huella', prueba.huella(current_setting('p4.org')::uuid), false);
set role authenticated;
select prueba.sesion('e0e0e0e0-0000-4000-8000-000000000002', 'aal2');
do $$
declare o uuid := current_setting('p4.org')::uuid;
begin
  perform prueba.igual((select count(*) from public.cuentas where id = o), 0, 'revocado: ve la organización');
  perform prueba.igual((select count(*) from public.conocimiento where cuenta_id = o), 0, 'revocado: ve conocimiento');
  perform prueba.igual((select count(*) from public.aprobaciones where cuenta_id = o), 0, 'revocado: ve aprobaciones');
  perform prueba.igual((select count(*) from public.buscar_conocimiento(o, 'documento', 5)), 0, 'revocado: busca conocimiento');
  perform prueba.debe_fallar(format($q$ select public.agregar_conocimiento(%L, 'x', 'después de la baja') $q$, o), 'revocado: escribe');
  perform prueba.debe_fallar(format($q$ select public.reservar_generacion(%L, 'contenido', 5) $q$, o), 'revocado: gasta cupo');
  perform prueba.debe_fallar(format($q$ select public.decidir_aprobacion(%L, 'aprobada') $q$, current_setting('p4.apr')), 'revocado: decide');
end $$;

-- ---------- Otra organización con parámetros manipulados ----------
select prueba.sesion('f0f0f0f0-0000-4000-8000-000000000004', 'aal2');
select set_config('p4.ajena', public.crear_cuenta('Organización ajena')::text, false);
do $$
declare
  o uuid := current_setting('p4.org')::uuid; x uuid := current_setting('p4.ajena')::uuid;
  ugc text := current_setting('p4.ugc'); res text := current_setting('p4.res');
begin
  -- crear_cuenta llamada directo por la API con argumentos inválidos: rechazada y sin crear nada.
  perform prueba.debe_fallar($q$ select public.crear_cuenta(null) $q$, 'crear_cuenta con nombre nulo');
  perform prueba.debe_fallar($q$ select public.crear_cuenta('   ') $q$, 'crear_cuenta con nombre vacío');
  perform prueba.debe_fallar($q$ select public.crear_cuenta('x') $q$, 'crear_cuenta con nombre de 1 letra');
  perform prueba.debe_fallar($q$ select public.crear_cuenta(repeat('a', 121)) $q$, 'crear_cuenta con nombre de 121 letras');
  perform prueba.debe_fallar($q$ select public.crear_cuenta('Nombre' || chr(0) || 'raro') $q$, 'crear_cuenta con byte nulo');
  perform prueba.debe_fallar($q$ select public.crear_cuenta(E'Nombre\nsalto') $q$, 'crear_cuenta con caracteres de control');
  perform prueba.igual((select count(*) from public.cuentas), 1, 'los intentos inválidos no crearon organizaciones');
  perform prueba.igual((select count(*) from public.registro), 1, 'los intentos inválidos no dejaron registro');
  perform prueba.igual((select count(*) from public.cuentas where nombre = 'Organización ajena'), 1, 'el nombre válido se guarda recortado');

  -- Cuenta propia + id de una fila ajena: la función no debe tocar la fila de la otra organización.
  perform prueba.debe_fallar(format($q$ select public.guardar_proyecto_ugc(%L, %L, 'secuestrado', 'cerrada', current_date, 1, 'USD', '') $q$, x, ugc), 'cuenta propia + proyecto UGC ajeno');
  perform prueba.debe_fallar(format($q$ select public.marcar_seguimiento_ugc(%L) $q$, ugc), 'seguimiento de UGC ajeno');
  perform prueba.debe_fallar(format($q$ select public.borrar_proyecto_ugc(%L) $q$, ugc), 'borrar UGC ajeno');
  perform prueba.debe_fallar(format($q$ select public.borrar_resultado(%L) $q$, res), 'borrar resultado ajeno');
  perform prueba.debe_fallar(format($q$ select public.registrar_resultado(%L, 'instagram', 'x', current_date, null, 1, 1, 1, 1, 1, '') $q$, o), 'registrar resultado en otra organización');
  -- Referencia de pago de otra organización: no se puede apropiar del cobro ajeno.
  perform prueba.debe_fallar(format($q$ select public.iniciar_suscripcion(%L, 'pack-pyme', 'mensual', 'ref-org-duena') $q$, x), 'usar la referencia de pago de otra organización');
  -- Un agente que corre para la organización ajena solo ve lo suyo.
  perform prueba.igual((select count(*) from public.buscar_conocimiento(o, 'documento', 5)), 0, 'agente: búsqueda en otra organización');
  perform prueba.igual((select count(*) from public.conocimiento), 0, 'agente: conocimiento visible fuera de su organización');
  if public.es_miembro(o) or public.puede_editar(o) then
    raise exception 'FALLO: es_miembro/puede_editar responden true para otra organización';
  end if;
end $$;

reset role;
do $$ begin
  if prueba.huella(current_setting('p4.org')::uuid) is distinct from current_setting('p4.huella') then
    raise exception 'FALLO: un miembro revocado o una organización ajena cambió datos, cupos o registro';
  end if;
end $$;

\o
\echo 'OK: roles (lector/editor/dueña), miembros revocados y parámetros manipulados'

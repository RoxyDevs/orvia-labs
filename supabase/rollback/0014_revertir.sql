-- Vuelta atrás COMPLETA de 0014: deja la base exactamente como con 0001-0013 (políticas, permisos y funciones).
-- Ejecutar en el SQL Editor SOLO si 0014 impide trabajar, después de un backup, y registrar el incidente.
--
-- ATENCIÓN, consecuencias de seguridad (esto no es inocuo):
--  * La base deja de exigir el segundo factor: con solo la contraseña se puede volver a leer por la API.
--  * Vuelve el UPDATE directo sobre aprobaciones (decisiones que no pasan por el registro).
--  * es_miembro / puede_editar vuelven a ser ejecutables por anon.
--  * crear_cuenta vuelve a permitir organizaciones ilimitadas, cada una con prueba gratis.
--  * Se borran las columnas creada_por y con_prueba (datos derivados: 0014 las vuelve a calcular si se reaplica).
-- La prueba de scripts/test-db.sh compara el resultado contra una base con 0001-0013 y falla si algo difiere.
begin;

-- 1) Políticas de segundo factor.
do $$
declare t text;
begin
  foreach t in array array[
    'cuentas', 'miembros', 'aprobaciones', 'registro', 'perfiles', 'uso_agentes', 'conocimiento',
    'suscripciones', 'novedades_preferencias', 'redes_sociales', 'redes_historial', 'analisis_redes',
    'resultados_publicaciones', 'proyectos_ugc'
  ] loop
    execute format('drop policy if exists requiere_segundo_factor on public.%I', t);
  end loop;
end $$;

-- 2) Decisiones directas sobre aprobaciones (estado previo de 0001).
create policy aprob_decidir on public.aprobaciones for update to authenticated
  using (public.puede_editar(cuenta_id)) with check (public.puede_editar(cuenta_id));
grant update (estado, decidida_por, decidida_en) on public.aprobaciones to authenticated;

-- 3) Funciones con su definición y permisos previos.
create or replace function public.es_miembro(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.miembros m where m.cuenta_id = c and m.usuario_id = auth.uid());
$$;
create or replace function public.puede_editar(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.miembros m
    where m.cuenta_id = c and m.usuario_id = auth.uid() and m.rol in ('dueno', 'editor'));
$$;
revoke all on function public.es_miembro(uuid), public.puede_editar(uuid) from authenticated, service_role;
grant execute on function public.es_miembro(uuid), public.puede_editar(uuid) to public;

create or replace function public.crear_cuenta(p_nombre text) returns uuid
language plpgsql security definer set search_path = public as $$
declare nueva uuid;
begin
  if auth.uid() is null then raise exception 'No autenticado'; end if;
  insert into public.cuentas (nombre) values (trim(p_nombre)) returning id into nueva;
  insert into public.miembros (cuenta_id, usuario_id, rol) values (nueva, auth.uid(), 'dueno');
  insert into public.registro (cuenta_id, usuario_id, accion) values (nueva, auth.uid(), 'cuenta_creada');
  return nueva;
end $$;

create or replace function public.iniciar_suscripcion(p_cuenta uuid, p_plan text, p_ciclo text, p_ref text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.miembros where cuenta_id = p_cuenta and usuario_id = auth.uid() and rol = 'dueno') then
    raise exception 'Sin permiso';
  end if;
  if exists (select 1 from public.suscripciones where cuenta_id = p_cuenta and estado = 'activa') then
    raise exception 'Ya hay una suscripción activa';
  end if;
  insert into public.suscripciones (cuenta_id, plan_id, ciclo, estado, referencia)
    values (p_cuenta, left(p_plan, 40), p_ciclo, 'pendiente', left(p_ref, 120))
  on conflict (cuenta_id) do update
    set plan_id = excluded.plan_id, ciclo = excluded.ciclo, estado = 'pendiente',
        referencia = excluded.referencia, proximo_cobro = null, actualizada_en = now();
  insert into public.registro (cuenta_id, usuario_id, accion, detalle)
    values (p_cuenta, auth.uid(), 'suscripcion_iniciada', jsonb_build_object('plan', p_plan));
end $$;

create or replace function public.cancelar_suscripcion(p_cuenta uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.miembros where cuenta_id = p_cuenta and usuario_id = auth.uid() and rol = 'dueno') then
    raise exception 'Sin permiso';
  end if;
  update public.suscripciones set estado = 'cancelada', actualizada_en = now() where cuenta_id = p_cuenta;
  insert into public.registro (cuenta_id, usuario_id, accion) values (p_cuenta, auth.uid(), 'suscripcion_cancelada');
end $$;

create or replace function public.guardar_novedades(p_acepta boolean, p_origen text default 'panel')
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sin sesión'; end if;
  insert into public.novedades_preferencias (usuario_id, acepta, aceptado_en, baja_en, origen)
    values (auth.uid(), p_acepta, case when p_acepta then now() end, case when not p_acepta then now() end, left(p_origen, 40))
  on conflict (usuario_id) do update
    set acepta = excluded.acepta,
        aceptado_en = case when excluded.acepta then now() else public.novedades_preferencias.aceptado_en end,
        baja_en = case when excluded.acepta then null else now() end,
        origen = excluded.origen,
        actualizado_en = now();
end $$;

drop function public.sesion_aal2();

-- 4) Columnas e índice de la prueba única.
drop index if exists public.cuentas_una_prueba_por_persona;
alter table public.cuentas drop column if exists con_prueba, drop column if exists creada_por;

commit;

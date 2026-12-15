-- Fase 0 de seguridad. Ejecutar una vez en el SQL Editor de Supabase (después de 0013).
--
-- 1) El segundo factor se exige también en la base, no solo en la web.
--    Antes: con correo y contraseña (sesión "aal1") alguien podía pedir un token a Supabase con la clave pública
--    y leer o escribir los datos de su cuenta por la API REST, sin pasar por el middleware que pide el código.
--    Ahora: toda tabla y toda función de usuario exigen una sesión verificada con segundo factor ("aal2").
-- 2) El registro de actividad ya no se puede saltear: se quita el UPDATE directo sobre `aprobaciones`
--    (las decisiones pasan solo por `decidir_aprobacion` / `reabrir_aprobacion`, que anotan quién y cuándo).
-- 3) Prueba gratis una sola vez por persona: una persona puede crear varias organizaciones (agencias, consultores,
--    varios negocios), pero solo la primera trae los 3 días gratis. Antes cada llamada a `crear_cuenta` daba otra prueba.
--    Lo garantiza un índice único (no solo un IF), así que dos pedidos simultáneos tampoco obtienen dos pruebas.
--
-- No cambia datos. Las funciones que usa solo el servidor con la clave de servicio (aviso de pago, baja de correos)
-- no dependen de la sesión de una persona y siguen igual.

-- ---------- 1) Segundo factor ----------

-- true solo si el token de la sesión dice que la persona verificó el segundo factor.
create function public.sesion_aal2() returns boolean
language sql stable set search_path = public as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2';
$$;
revoke all on function public.sesion_aal2() from public, anon;
grant execute on function public.sesion_aal2() to authenticated, service_role;

-- Las funciones de permiso se usan dentro de las políticas: las ejecuta la persona con sesión, nunca anon.
revoke all on function public.es_miembro(uuid), public.puede_editar(uuid) from public, anon;
grant execute on function public.es_miembro(uuid), public.puede_editar(uuid) to authenticated, service_role;

-- Las dos funciones de permiso que usan todas las políticas y funciones: ahora además piden aal2.
create or replace function public.es_miembro(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.sesion_aal2()
     and exists (select 1 from public.miembros m where m.cuenta_id = c and m.usuario_id = auth.uid());
$$;

create or replace function public.puede_editar(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.sesion_aal2()
     and exists (select 1 from public.miembros m
       where m.cuenta_id = c and m.usuario_id = auth.uid() and m.rol in ('dueno', 'editor'));
$$;

-- Política restrictiva en cada tabla: se suma (AND) a las existentes. Aunque una política futura se escriba mal,
-- una sesión sin segundo factor no ve ni toca nada.
do $$
declare t text;
begin
  foreach t in array array[
    'cuentas', 'miembros', 'aprobaciones', 'registro', 'perfiles', 'uso_agentes', 'conocimiento',
    'suscripciones', 'novedades_preferencias', 'redes_sociales', 'redes_historial', 'analisis_redes',
    'resultados_publicaciones', 'proyectos_ugc'
  ] loop
    execute format(
      'create policy requiere_segundo_factor on public.%I as restrictive for all to authenticated
         using (public.sesion_aal2()) with check (public.sesion_aal2())', t);
  end loop;
end $$;

-- Funciones que verificaban permisos sin pasar por es_miembro/puede_editar.

-- Quién creó cada cuenta y si se llevó la prueba gratis. Una sola prueba por persona, garantizada por la base.
alter table public.cuentas
  add column creada_por uuid references auth.users(id) on delete set null,
  add column con_prueba boolean not null default false;
update public.cuentas c set creada_por = m.usuario_id
  from public.miembros m
  where m.cuenta_id = c.id and m.rol = 'dueno' and c.creada_por is null;
-- Toda cuenta anterior a esta migración ya tuvo su prueba de 3 días: se marca la más antigua de cada persona
-- para que nadie que ya existe reciba una prueba gratis extra al crear su próxima organización.
update public.cuentas c set con_prueba = true
  where c.creada_por is not null
    and c.id = (select c2.id from public.cuentas c2 where c2.creada_por = c.creada_por order by c2.creada_en, c2.id limit 1);
create unique index cuentas_una_prueba_por_persona on public.cuentas (creada_por) where con_prueba;

create or replace function public.crear_cuenta(p_nombre text) returns uuid
language plpgsql security definer set search_path = public as $$
declare nueva uuid; propias int; con_prueba_nueva boolean; v_nombre text := btrim(p_nombre);
begin
  if auth.uid() is null or not public.sesion_aal2() then raise exception 'Sin permiso'; end if;
  -- La función se puede llamar directo por la API: valida sus argumentos aunque la web ya lo haga.
  if v_nombre is null or char_length(v_nombre) not between 2 and 120 or v_nombre ~ '[[:cntrl:]]' then
    raise exception 'Nombre inválido';
  end if;
  -- Serializa las altas de una misma persona: dos pedidos simultáneos no ven el mismo conteo.
  perform pg_advisory_xact_lock(hashtextextended('crear_cuenta:' || auth.uid()::text, 0));
  select count(*) into propias from public.miembros where usuario_id = auth.uid() and rol = 'dueno';
  if propias >= 5 then raise exception 'Límite de cuentas'; end if;
  -- Solo la primera organización de la persona trae prueba gratis; las demás empiezan vencidas y necesitan plan.
  con_prueba_nueva := propias = 0 and not exists (
    select 1 from public.cuentas where creada_por = auth.uid() and con_prueba);
  insert into public.cuentas (nombre, creada_por, con_prueba, prueba_hasta)
    values (v_nombre, auth.uid(), con_prueba_nueva,
            case when con_prueba_nueva then now() + interval '3 days' else now() end)
    returning id into nueva;
  insert into public.miembros (cuenta_id, usuario_id, rol) values (nueva, auth.uid(), 'dueno');
  insert into public.registro (cuenta_id, usuario_id, accion, detalle)
    values (nueva, auth.uid(), 'cuenta_creada', jsonb_build_object('con_prueba', con_prueba_nueva));
  return nueva;
end $$;

create or replace function public.iniciar_suscripcion(p_cuenta uuid, p_plan text, p_ciclo text, p_ref text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.sesion_aal2() or not exists (
    select 1 from public.miembros where cuenta_id = p_cuenta and usuario_id = auth.uid() and rol = 'dueno'
  ) then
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
  if not public.sesion_aal2() or not exists (
    select 1 from public.miembros where cuenta_id = p_cuenta and usuario_id = auth.uid() and rol = 'dueno'
  ) then
    raise exception 'Sin permiso';
  end if;
  update public.suscripciones set estado = 'cancelada', actualizada_en = now() where cuenta_id = p_cuenta;
  insert into public.registro (cuenta_id, usuario_id, accion) values (p_cuenta, auth.uid(), 'suscripcion_cancelada');
end $$;

create or replace function public.guardar_novedades(p_acepta boolean, p_origen text default 'panel')
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.sesion_aal2() then raise exception 'Sin sesión'; end if;
  insert into public.novedades_preferencias (usuario_id, acepta, aceptado_en, baja_en, origen)
    values (auth.uid(), p_acepta, case when p_acepta then now() end, case when not p_acepta then now() end, left(p_origen, 40))
  on conflict (usuario_id) do update
    set acepta = excluded.acepta,
        aceptado_en = case when excluded.acepta then now() else public.novedades_preferencias.aceptado_en end,
        baja_en = case when excluded.acepta then null else now() end,
        origen = excluded.origen,
        actualizado_en = now();
end $$;

-- ---------- 2) Registro que no se puede saltear ----------

drop policy aprob_decidir on public.aprobaciones;
revoke update on public.aprobaciones from authenticated;

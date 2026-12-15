-- Recuperación del segundo factor con códigos de un solo uso. Ejecutar después de 0014 (mismo plan de staging).
--
-- Cómo funciona:
--  * Con la sesión completa (aal2), la persona genera 10 códigos. El servidor los muestra UNA vez y la base guarda solo
--    HMAC-SHA256(secreto del servidor, persona + código): sin el secreto, una copia de la base no sirve para probar
--    códigos. Generar códigos nuevos invalida los anteriores.
--  * Si pierde el celular, ingresa con correo y contraseña (aal1) y escribe un código. El servidor lo valida con
--    `usar_codigo_recuperacion` (solo clave de servicio): máximo 5 intentos fallidos cada 15 minutos por persona.
--  * Si el código es válido, se revocan TODOS sus códigos restantes (tiene que generar nuevos), el servidor borra sus
--    factores TOTP, cierra sus otras sesiones y la lleva a registrar un factor nuevo. Nunca se le da acceso a los datos sin segundo factor: no hay atajo que saltee aal2.
--  * Cada intento, bloqueo y recuperación queda registrado (por persona y en el registro de cada cuenta suya).

create table public.seguridad_codigos (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  hash text not null check (hash ~ '^[0-9a-f]{64}$'),
  usado_en timestamptz,
  creado_en timestamptz not null default now()
);
create index on public.seguridad_codigos (usuario_id) where usado_en is null;

create table public.seguridad_eventos (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  evento text not null check (evento in ('codigos_generados', 'recuperacion_ok', 'recuperacion_fallida', 'recuperacion_bloqueada', 'codigos_revocados')),
  creado_en timestamptz not null default now()
);
create index on public.seguridad_eventos (usuario_id, creado_en desc);

alter table public.seguridad_codigos enable row level security;
alter table public.seguridad_eventos enable row level security;
-- Los hashes no se leen nunca desde la app (sin política de lectura). Los eventos propios, sí.
create policy eventos_leer on public.seguridad_eventos for select to authenticated using (usuario_id = auth.uid());
create policy requiere_segundo_factor on public.seguridad_codigos as restrictive for all to authenticated
  using (public.sesion_aal2()) with check (public.sesion_aal2());
create policy requiere_segundo_factor on public.seguridad_eventos as restrictive for all to authenticated
  using (public.sesion_aal2()) with check (public.sesion_aal2());

revoke all on public.seguridad_codigos, public.seguridad_eventos from anon, authenticated;
grant select on public.seguridad_eventos to authenticated;

-- Reemplaza los códigos de la persona (con sesión completa). Recibe 10 hashes; nunca los códigos en claro.
create function public.guardar_codigos_recuperacion(p_hashes text[])
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.sesion_aal2() then raise exception 'Sin permiso'; end if;
  if coalesce(array_length(p_hashes, 1), 0) <> 10
     or exists (select 1 from unnest(p_hashes) h where h !~ '^[0-9a-f]{64}$')
     or (select count(distinct h) from unnest(p_hashes) h) <> 10 then
    raise exception 'Códigos inválidos';
  end if;
  delete from public.seguridad_codigos where usuario_id = auth.uid();
  insert into public.seguridad_codigos (usuario_id, hash) select auth.uid(), h from unnest(p_hashes) h;
  insert into public.seguridad_eventos (usuario_id, evento) values (auth.uid(), 'codigos_generados');
end $$;

-- Cuántos códigos sin usar le quedan a la persona (con sesión completa).
create function public.codigos_recuperacion_restantes()
returns int language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.sesion_aal2() then raise exception 'Sin permiso'; end if;
  return (select count(*) from public.seguridad_codigos where usuario_id = auth.uid() and usado_en is null);
end $$;

-- Valida y consume un código. SOLO la clave de servicio: la llama el servidor después de comprobar la sesión aal1.
-- Devuelve 'ok', 'invalido' o 'bloqueado'.
create function public.usar_codigo_recuperacion(p_usuario uuid, p_hash text)
returns text language plpgsql security definer set search_path = public as $$
declare fallidos int; v_id bigint;
begin
  if p_usuario is null then return 'invalido'; end if;
  perform pg_advisory_xact_lock(hashtextextended('recuperacion:' || p_usuario::text, 0));
  select count(*) into fallidos from public.seguridad_eventos
    where usuario_id = p_usuario and evento in ('recuperacion_fallida', 'recuperacion_bloqueada')
      and creado_en > now() - interval '15 minutes';
  if fallidos >= 5 then
    insert into public.seguridad_eventos (usuario_id, evento) values (p_usuario, 'recuperacion_bloqueada');
    return 'bloqueado';
  end if;
  select id into v_id from public.seguridad_codigos
    where usuario_id = p_usuario and usado_en is null and hash = p_hash
    for update;
  if v_id is null then
    insert into public.seguridad_eventos (usuario_id, evento) values (p_usuario, 'recuperacion_fallida');
    return 'invalido';
  end if;
  update public.seguridad_codigos set usado_en = now() where id = v_id;
  -- Revocación: los demás códigos dejan de servir. Después de registrar el factor nuevo, la persona genera otros.
  delete from public.seguridad_codigos where usuario_id = p_usuario and usado_en is null;
  insert into public.seguridad_eventos (usuario_id, evento) values (p_usuario, 'recuperacion_ok'), (p_usuario, 'codigos_revocados');
  insert into public.registro (cuenta_id, usuario_id, accion)
    select cuenta_id, p_usuario, 'segundo_factor_recuperado' from public.miembros where usuario_id = p_usuario;
  return 'ok';
end $$;

revoke all on function public.guardar_codigos_recuperacion(text[]), public.codigos_recuperacion_restantes(),
  public.usar_codigo_recuperacion(uuid, text) from public, anon, authenticated;
grant execute on function public.guardar_codigos_recuperacion(text[]), public.codigos_recuperacion_restantes() to authenticated;
grant execute on function public.usar_codigo_recuperacion(uuid, text) to service_role;

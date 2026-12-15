-- Recuperación del segundo factor con códigos de un solo uso. Ejecutar después de 0014 (mismo plan de staging).
--
-- Cómo funciona:
--  * Con la sesión completa (aal2), la persona genera 10 códigos. El servidor los muestra UNA vez y la base guarda solo
--    HMAC-SHA256(secreto del servidor, persona + código): sin el secreto, una copia de la base no sirve para probar
--    códigos. Generar códigos nuevos invalida los anteriores.
--  * Si pierde el celular, ingresa con correo y contraseña (aal1) y escribe un código. La recuperación tiene dos pasos,
--    para que una falla de Supabase Auth en el medio no deje la cuenta trabada:
--      1) `usar_codigo_recuperacion` valida y consume el código y abre una recuperación PENDIENTE por 30 minutos.
--      2) El servidor borra los factores TOTP y cierra las otras sesiones (API de Auth). Si eso falla, la persona
--         reintenta SIN escribir otro código mientras la recuperación siga pendiente.
--      3) `finalizar_recuperacion` cierra la recuperación, revoca los códigos restantes y deja el registro.
--    Si la recuperación vence sin terminar, el código usado no vuelve a servir, pero los otros siguen vigentes.
--  * Límites: 5 fallos reales cada 15 minutos por persona y 20 por hora por IP (guardada como hash, nunca en claro).
--    Los intentos hechos durante un bloqueo quedan registrados pero NO lo prolongan.
--  * Nunca se da acceso a los datos sin segundo factor: después de recuperar, la persona sigue en aal1 hasta registrar
--    un factor nuevo. Todas las funciones de canje son solo de la clave de servicio.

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
  evento text not null check (evento in (
    'codigos_generados', 'recuperacion_iniciada', 'recuperacion_ok', 'recuperacion_fallida',
    'recuperacion_bloqueada', 'recuperacion_bloqueada_ip', 'codigos_revocados')),
  ip_hash text check (ip_hash ~ '^[0-9a-f]{64}$'),
  creado_en timestamptz not null default now()
);
create index on public.seguridad_eventos (usuario_id, creado_en desc);
create index on public.seguridad_eventos (ip_hash, creado_en desc) where ip_hash is not null;

create table public.seguridad_recuperaciones (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'finalizada', 'vencida')),
  iniciada_en timestamptz not null default now(),
  vence_en timestamptz not null default now() + interval '30 minutes',
  finalizada_en timestamptz
);
-- Una sola recuperación pendiente por persona.
create unique index seguridad_recuperaciones_una_pendiente on public.seguridad_recuperaciones (usuario_id)
  where estado = 'pendiente';

alter table public.seguridad_codigos enable row level security;
alter table public.seguridad_eventos enable row level security;
alter table public.seguridad_recuperaciones enable row level security;
-- Los hashes y las recuperaciones no se leen desde la app (sin política de lectura). Los eventos propios, sí.
create policy eventos_leer on public.seguridad_eventos for select to authenticated using (usuario_id = auth.uid());
create policy requiere_segundo_factor on public.seguridad_codigos as restrictive for all to authenticated
  using (public.sesion_aal2()) with check (public.sesion_aal2());
create policy requiere_segundo_factor on public.seguridad_eventos as restrictive for all to authenticated
  using (public.sesion_aal2()) with check (public.sesion_aal2());
create policy requiere_segundo_factor on public.seguridad_recuperaciones as restrictive for all to authenticated
  using (public.sesion_aal2()) with check (public.sesion_aal2());

revoke all on public.seguridad_codigos, public.seguridad_eventos, public.seguridad_recuperaciones from anon, authenticated;
grant select (id, usuario_id, evento, creado_en) on public.seguridad_eventos to authenticated;

-- Reemplaza los códigos de la persona (con sesión completa). Recibe 10 hashes; nunca los códigos en claro.
create function public.guardar_codigos_recuperacion(p_hashes text[])
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.sesion_aal2() then raise exception 'Sin permiso'; end if;
  if coalesce(array_length(p_hashes, 1), 0) <> 10
     or exists (select 1 from unnest(p_hashes) h where h is null or h !~ '^[0-9a-f]{64}$')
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

-- Paso 1. Valida y consume un código y abre una recuperación pendiente. SOLO la clave de servicio.
-- p_ip: HMAC de la IP calculado por el servidor (o null si no se conoce).
-- Devuelve 'iniciada', 'pendiente' (ya había una: no consume nada), 'invalido' o 'bloqueado'.
create function public.usar_codigo_recuperacion(p_usuario uuid, p_hash text, p_ip text default null)
returns text language plpgsql security definer set search_path = public as $$
declare v_id bigint; v_ip text := case when p_ip ~ '^[0-9a-f]{64}$' then p_ip end;
begin
  if p_usuario is null then return 'invalido'; end if;
  perform pg_advisory_xact_lock(hashtextextended('recuperacion:' || p_usuario::text, 0));

  update public.seguridad_recuperaciones set estado = 'vencida'
    where usuario_id = p_usuario and estado = 'pendiente' and vence_en <= now();
  if exists (select 1 from public.seguridad_recuperaciones where usuario_id = p_usuario and estado = 'pendiente') then
    return 'pendiente';
  end if;

  -- Límite por IP (todas las personas): 20 fallos reales por hora.
  if v_ip is not null and (select count(*) from public.seguridad_eventos
      where ip_hash = v_ip and evento = 'recuperacion_fallida' and creado_en > now() - interval '1 hour') >= 20 then
    insert into public.seguridad_eventos (usuario_id, evento, ip_hash) values (p_usuario, 'recuperacion_bloqueada_ip', v_ip);
    return 'bloqueado';
  end if;
  -- Límite por persona: 5 fallos REALES en 15 minutos. Los intentos durante el bloqueo no lo extienden.
  if (select count(*) from public.seguridad_eventos
      where usuario_id = p_usuario and evento = 'recuperacion_fallida' and creado_en > now() - interval '15 minutes') >= 5 then
    insert into public.seguridad_eventos (usuario_id, evento, ip_hash) values (p_usuario, 'recuperacion_bloqueada', v_ip);
    return 'bloqueado';
  end if;

  select id into v_id from public.seguridad_codigos
    where usuario_id = p_usuario and usado_en is null and hash = p_hash
    for update;
  if v_id is null then
    insert into public.seguridad_eventos (usuario_id, evento, ip_hash) values (p_usuario, 'recuperacion_fallida', v_ip);
    return 'invalido';
  end if;
  update public.seguridad_codigos set usado_en = now() where id = v_id;
  insert into public.seguridad_recuperaciones (usuario_id) values (p_usuario);
  insert into public.seguridad_eventos (usuario_id, evento, ip_hash) values (p_usuario, 'recuperacion_iniciada', v_ip);
  return 'iniciada';
end $$;

-- ¿Hay una recuperación pendiente y vigente? SOLO la clave de servicio (permite reintentar el paso 2 sin otro código).
create function public.recuperacion_pendiente(p_usuario uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.seguridad_recuperaciones
    where usuario_id = p_usuario and estado = 'pendiente' and vence_en > now());
$$;

-- Paso 3. Cierra la recuperación después de borrar los factores. SOLO la clave de servicio. Idempotente:
-- devuelve 'finalizada' la primera vez y 'sin_pendiente' si no hay nada que cerrar (por ejemplo, un doble envío que
-- ya la cerró). Cierra también una pendiente que venció mientras se borraban los factores, para que la revocación y
-- el registro no se pierdan; el vencimiento solo impide RETOMARLA (recuperacion_pendiente) o abrir otra sin código.
create function public.finalizar_recuperacion(p_usuario uuid)
returns text language plpgsql security definer set search_path = public as $$
declare v_id bigint;
begin
  if p_usuario is null then return 'sin_pendiente'; end if;
  perform pg_advisory_xact_lock(hashtextextended('recuperacion:' || p_usuario::text, 0));
  update public.seguridad_recuperaciones set estado = 'finalizada', finalizada_en = now()
    where usuario_id = p_usuario and estado = 'pendiente'
    returning id into v_id;
  if v_id is null then return 'sin_pendiente'; end if;
  -- Revocación: los demás códigos dejan de servir. Después de registrar el factor nuevo, la persona genera otros.
  delete from public.seguridad_codigos where usuario_id = p_usuario and usado_en is null;
  insert into public.seguridad_eventos (usuario_id, evento) values (p_usuario, 'recuperacion_ok'), (p_usuario, 'codigos_revocados');
  insert into public.registro (cuenta_id, usuario_id, accion)
    select cuenta_id, p_usuario, 'segundo_factor_recuperado' from public.miembros where usuario_id = p_usuario;
  return 'finalizada';
end $$;

revoke all on function public.guardar_codigos_recuperacion(text[]), public.codigos_recuperacion_restantes(),
  public.usar_codigo_recuperacion(uuid, text, text), public.recuperacion_pendiente(uuid),
  public.finalizar_recuperacion(uuid) from public, anon, authenticated;
grant execute on function public.guardar_codigos_recuperacion(text[]), public.codigos_recuperacion_restantes() to authenticated;
grant execute on function public.usar_codigo_recuperacion(uuid, text, text), public.recuperacion_pendiente(uuid),
  public.finalizar_recuperacion(uuid) to service_role;

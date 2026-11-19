-- Perfil del negocio + agente de Contenido.
-- Ejecutar una vez en el SQL Editor de Supabase (después de 0001).
-- El agente corre con la sesión de la propia persona: no hace falta ninguna clave de servicio.

create table public.perfiles (
  cuenta_id uuid primary key references public.cuentas(id) on delete cascade,
  descripcion text not null default '' check (char_length(descripcion) <= 1000),
  publico text not null default '' check (char_length(publico) <= 500),
  tono text not null default '' check (char_length(tono) <= 300),
  evitar text not null default '' check (char_length(evitar) <= 500),
  actualizado_en timestamptz not null default now()
);

-- Cada generación del agente queda registrada: sirve para limitar el uso diario y para auditar.
create table public.uso_agentes (
  id bigint generated always as identity primary key,
  cuenta_id uuid not null references public.cuentas(id) on delete cascade,
  usuario_id uuid references auth.users(id),
  agente text not null,
  creado_en timestamptz not null default now()
);
create index on public.uso_agentes (cuenta_id, agente, creado_en desc);

alter table public.perfiles enable row level security;
alter table public.uso_agentes enable row level security;
create policy perfiles_leer on public.perfiles for select to authenticated using (public.es_miembro(cuenta_id));
create policy uso_leer on public.uso_agentes for select to authenticated using (public.es_miembro(cuenta_id));
-- Sin políticas de escritura: todo se escribe con las funciones de abajo.

create function public.guardar_perfil(p_cuenta uuid, p_descripcion text, p_publico text, p_tono text, p_evitar text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.puede_editar(p_cuenta) then raise exception 'Sin permiso'; end if;
  insert into public.perfiles (cuenta_id, descripcion, publico, tono, evitar)
    values (p_cuenta, trim(p_descripcion), trim(p_publico), trim(p_tono), trim(p_evitar))
  on conflict (cuenta_id) do update set descripcion = excluded.descripcion, publico = excluded.publico,
    tono = excluded.tono, evitar = excluded.evitar, actualizado_en = now();
  insert into public.registro (cuenta_id, usuario_id, accion) values (p_cuenta, auth.uid(), 'perfil_guardado');
end $$;

-- Reserva un cupo diario de generación (máximo p_limite por cuenta y por agente en 24 h).
-- Devuelve false si ya se usó el cupo. Se llama ANTES de gastar en el modelo.
create function public.reservar_generacion(p_cuenta uuid, p_agente text, p_limite int default 5)
returns boolean language plpgsql security definer set search_path = public as $$
declare usados int;
begin
  if not public.puede_editar(p_cuenta) then raise exception 'Sin permiso'; end if;
  select count(*) into usados from public.uso_agentes
    where cuenta_id = p_cuenta and agente = p_agente and creado_en > now() - interval '24 hours';
  if usados >= p_limite then return false; end if;
  insert into public.uso_agentes (cuenta_id, usuario_id, agente) values (p_cuenta, auth.uid(), p_agente);
  return true;
end $$;

-- El agente propone una tarjeta: siempre queda "pendiente", nunca se publica sola.
create function public.proponer_aprobacion(p_cuenta uuid, p_canal text, p_titulo text, p_contenido text)
returns uuid language plpgsql security definer set search_path = public as $$
declare nueva uuid;
begin
  if not public.puede_editar(p_cuenta) then raise exception 'Sin permiso'; end if;
  insert into public.aprobaciones (cuenta_id, canal, titulo, contenido)
    values (p_cuenta, p_canal, left(trim(p_titulo), 200), left(trim(p_contenido), 5000)) returning id into nueva;
  insert into public.registro (cuenta_id, usuario_id, accion, detalle)
    values (p_cuenta, auth.uid(), 'agente_contenido_propuso', jsonb_build_object('aprobacion_id', nueva));
  return nueva;
end $$;

revoke all on function public.guardar_perfil(uuid, text, text, text, text),
  public.reservar_generacion(uuid, text, int),
  public.proponer_aprobacion(uuid, text, text, text) from public, anon;
grant execute on function public.guardar_perfil(uuid, text, text, text, text),
  public.reservar_generacion(uuid, text, int),
  public.proponer_aprobacion(uuid, text, text, text) to authenticated;

revoke all on public.perfiles, public.uso_agentes from anon, authenticated;
grant select on public.perfiles, public.uso_agentes to authenticated;

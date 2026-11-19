-- Orvia: cuentas (clientes), miembros y aprobaciones, con seguridad por fila (RLS).
-- Regla: ningún dato de negocio se lee ni escribe sin pertenecer a la cuenta.
-- Los permisos salen de la tabla `miembros`, NUNCA de metadatos que el usuario pueda editar.

create table public.cuentas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 120),
  plan text not null default 'prueba',
  creada_en timestamptz not null default now()
);

create type public.rol_miembro as enum ('dueno', 'editor', 'lector');

create table public.miembros (
  cuenta_id uuid not null references public.cuentas(id) on delete cascade,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  rol public.rol_miembro not null default 'lector',
  creado_en timestamptz not null default now(),
  primary key (cuenta_id, usuario_id)
);
create index on public.miembros (usuario_id);

create type public.estado_aprobacion as enum ('pendiente', 'aprobada', 'cambios', 'rechazada');

create table public.aprobaciones (
  id uuid primary key default gen_random_uuid(),
  cuenta_id uuid not null references public.cuentas(id) on delete cascade,
  canal text not null check (canal in ('whatsapp', 'instagram', 'tiktok', 'linkedin', 'otro')),
  titulo text not null check (char_length(titulo) <= 200),
  contenido text not null check (char_length(contenido) <= 5000),
  estado public.estado_aprobacion not null default 'pendiente',
  decidida_por uuid references auth.users(id),
  decidida_en timestamptz,
  creada_en timestamptz not null default now()
);
create index on public.aprobaciones (cuenta_id, estado);

-- Registro de actividad: solo se agrega, nunca se edita ni se borra desde la app.
create table public.registro (
  id bigint generated always as identity primary key,
  cuenta_id uuid not null references public.cuentas(id) on delete cascade,
  usuario_id uuid references auth.users(id),
  accion text not null,
  detalle jsonb not null default '{}'::jsonb,
  creado_en timestamptz not null default now()
);
create index on public.registro (cuenta_id, creado_en desc);

-- Funciones de ayuda. security definer + search_path fijo para evitar recursión y suplantación.
create function public.es_miembro(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.miembros m where m.cuenta_id = c and m.usuario_id = auth.uid());
$$;

create function public.puede_editar(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.miembros m
    where m.cuenta_id = c and m.usuario_id = auth.uid() and m.rol in ('dueno', 'editor'));
$$;

alter table public.cuentas enable row level security;
alter table public.miembros enable row level security;
alter table public.aprobaciones enable row level security;
alter table public.registro enable row level security;

create policy cuentas_leer on public.cuentas for select to authenticated using (public.es_miembro(id));
create policy miembros_leer on public.miembros for select to authenticated using (public.es_miembro(cuenta_id));
create policy aprob_leer on public.aprobaciones for select to authenticated using (public.es_miembro(cuenta_id));
create policy aprob_decidir on public.aprobaciones for update to authenticated
  using (public.puede_editar(cuenta_id)) with check (public.puede_editar(cuenta_id));
create policy registro_leer on public.registro for select to authenticated using (public.es_miembro(cuenta_id));
-- Sin políticas de insert/delete en cuentas, miembros, aprobaciones ni registro:
-- las altas se hacen con las funciones de abajo (o con la clave de servicio, solo en el servidor).

-- Alta de cuenta: el usuario crea la suya y queda como dueño. Un solo paso, atómico.
create function public.crear_cuenta(p_nombre text) returns uuid
language plpgsql security definer set search_path = public as $$
declare nueva uuid;
begin
  if auth.uid() is null then raise exception 'No autenticado'; end if;
  insert into public.cuentas (nombre) values (trim(p_nombre)) returning id into nueva;
  insert into public.miembros (cuenta_id, usuario_id, rol) values (nueva, auth.uid(), 'dueno');
  insert into public.registro (cuenta_id, usuario_id, accion) values (nueva, auth.uid(), 'cuenta_creada');
  return nueva;
end $$;

-- Decidir una aprobación y dejar rastro en el registro, en una sola transacción.
create function public.decidir_aprobacion(p_id uuid, p_estado public.estado_aprobacion) returns void
language plpgsql security definer set search_path = public as $$
declare c uuid;
begin
  if p_estado = 'pendiente' then raise exception 'Estado inválido'; end if;
  select cuenta_id into c from public.aprobaciones where id = p_id;
  if c is null or not public.puede_editar(c) then raise exception 'Sin permiso'; end if;
  update public.aprobaciones set estado = p_estado, decidida_por = auth.uid(), decidida_en = now()
    where id = p_id and estado = 'pendiente';
  insert into public.registro (cuenta_id, usuario_id, accion, detalle)
    values (c, auth.uid(), 'aprobacion_' || p_estado::text, jsonb_build_object('aprobacion_id', p_id));
end $$;

revoke all on function public.crear_cuenta(text), public.decidir_aprobacion(uuid, public.estado_aprobacion) from public, anon;
grant execute on function public.crear_cuenta(text), public.decidir_aprobacion(uuid, public.estado_aprobacion) to authenticated;

-- Permisos explícitos (el proyecto se crea con "Grant API access to new tables automatically" desactivado).
-- Solo usuarios autenticados, y solo lo que la app necesita. La RLS filtra las filas.
revoke all on all tables in schema public from anon, authenticated;
grant select on public.cuentas, public.miembros, public.aprobaciones, public.registro to authenticated;
grant update (estado, decidida_por, decidida_en) on public.aprobaciones to authenticated;

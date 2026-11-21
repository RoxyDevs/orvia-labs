-- Redes sociales de cada cuenta: usuario, enlace y métricas que la persona carga a mano.
-- Ejecutar una vez en el SQL Editor de Supabase (después de 0008).
-- No se conecta a ninguna red ni guarda contraseñas. Las métricas son declaradas, no verificadas.

create table public.redes_sociales (
  id uuid primary key default gen_random_uuid(),
  cuenta_id uuid not null references public.cuentas(id) on delete cascade,
  red text not null check (red in ('instagram','facebook','whatsapp','x','tiktok','youtube','linkedin','threads','pinterest','telegram')),
  usuario text not null check (char_length(usuario) between 1 and 100),
  enlace text not null default '' check (enlace = '' or (enlace ~ '^https://' and char_length(enlace) <= 300)),
  seguidores integer check (seguidores between 0 and 2000000000),
  alcance integer check (alcance between 0 and 2000000000),
  interacciones integer check (interacciones between 0 and 2000000000),
  publicaciones integer check (publicaciones between 0 and 100000),
  actualizado_en timestamptz not null default now(),
  unique (cuenta_id, red)
);

-- Una foto por red y por día, para ver cómo evoluciona.
create table public.redes_historial (
  cuenta_id uuid not null references public.cuentas(id) on delete cascade,
  red text not null,
  dia date not null default current_date,
  seguidores integer, alcance integer, interacciones integer, publicaciones integer,
  primary key (cuenta_id, red, dia)
);

alter table public.redes_sociales enable row level security;
alter table public.redes_historial enable row level security;
create policy redes_leer on public.redes_sociales for select to authenticated using (public.es_miembro(cuenta_id));
create policy redes_hist_leer on public.redes_historial for select to authenticated using (public.es_miembro(cuenta_id));

create function public.guardar_red(
  p_cuenta uuid, p_red text, p_usuario text, p_enlace text,
  p_seguidores integer, p_alcance integer, p_interacciones integer, p_publicaciones integer
) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.puede_editar(p_cuenta) then raise exception 'Sin permiso'; end if;
  insert into public.redes_sociales (cuenta_id, red, usuario, enlace, seguidores, alcance, interacciones, publicaciones)
    values (p_cuenta, p_red, trim(p_usuario), trim(p_enlace), p_seguidores, p_alcance, p_interacciones, p_publicaciones)
  on conflict (cuenta_id, red) do update set
    usuario = excluded.usuario, enlace = excluded.enlace, seguidores = excluded.seguidores,
    alcance = excluded.alcance, interacciones = excluded.interacciones,
    publicaciones = excluded.publicaciones, actualizado_en = now();
  if p_seguidores is not null or p_alcance is not null or p_interacciones is not null or p_publicaciones is not null then
    insert into public.redes_historial (cuenta_id, red, seguidores, alcance, interacciones, publicaciones)
      values (p_cuenta, p_red, p_seguidores, p_alcance, p_interacciones, p_publicaciones)
    on conflict (cuenta_id, red, dia) do update set
      seguidores = excluded.seguidores, alcance = excluded.alcance,
      interacciones = excluded.interacciones, publicaciones = excluded.publicaciones;
  end if;
  insert into public.registro (cuenta_id, usuario_id, accion, detalle)
    values (p_cuenta, auth.uid(), 'red_guardada', jsonb_build_object('red', p_red));
end $$;

create function public.quitar_red(p_cuenta uuid, p_red text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.puede_editar(p_cuenta) then raise exception 'Sin permiso'; end if;
  delete from public.redes_sociales where cuenta_id = p_cuenta and red = p_red;
  insert into public.registro (cuenta_id, usuario_id, accion, detalle)
    values (p_cuenta, auth.uid(), 'red_quitada', jsonb_build_object('red', p_red));
end $$;

revoke all on function public.guardar_red(uuid, text, text, text, integer, integer, integer, integer),
  public.quitar_red(uuid, text) from public, anon;
grant execute on function public.guardar_red(uuid, text, text, text, integer, integer, integer, integer),
  public.quitar_red(uuid, text) to authenticated;

revoke all on public.redes_sociales, public.redes_historial from anon, authenticated;
grant select on public.redes_sociales, public.redes_historial to authenticated;

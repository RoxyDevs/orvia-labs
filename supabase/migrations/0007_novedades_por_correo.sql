-- Consentimiento para novedades por correo. Ejecutar una vez en el SQL Editor de Supabase (después de 0006).
--
-- Regla: solo recibe novedades quien las aceptó (acepta = true). Todo el que no tildó la casilla, o se registró
-- antes de que existiera, queda sin fila o con acepta = false. Los avisos del servicio (prueba, cobros) no dependen de esto.
-- La baja desde el enlace del correo no tiene sesión: la hace el servidor con la clave de servicio, tras validar una firma.

create table public.novedades_preferencias (
  usuario_id uuid primary key references auth.users(id) on delete cascade,
  acepta boolean not null default false,
  aceptado_en timestamptz,
  baja_en timestamptz,
  origen text not null default 'panel' check (char_length(origen) <= 40),
  actualizado_en timestamptz not null default now()
);

alter table public.novedades_preferencias enable row level security;
create policy novedades_leer on public.novedades_preferencias for select to authenticated
  using (usuario_id = auth.uid());

-- La persona cambia su propia preferencia. Conserva cuándo aceptó y cuándo se dio de baja.
create function public.guardar_novedades(p_acepta boolean, p_origen text default 'panel')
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

-- Baja desde el enlace del correo: solo la clave de servicio, después de validar la firma del enlace.
create function public.baja_novedades(p_usuario uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.novedades_preferencias (usuario_id, acepta, baja_en, origen)
    values (p_usuario, false, now(), 'enlace')
  on conflict (usuario_id) do update set acepta = false, baja_en = now(), actualizado_en = now();
end $$;

revoke all on function public.guardar_novedades(boolean, text), public.baja_novedades(uuid) from public, anon, authenticated;
grant execute on function public.guardar_novedades(boolean, text) to authenticated;
grant execute on function public.baja_novedades(uuid) to service_role;

revoke all on public.novedades_preferencias from anon, authenticated;
grant select on public.novedades_preferencias to authenticated;

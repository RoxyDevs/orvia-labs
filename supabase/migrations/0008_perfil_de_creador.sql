-- Perfil de creador (influencers y creadores UGC). Ejecutar una vez en el SQL Editor de Supabase (después de 0007).
-- Se suma al perfil del negocio: no cambia nada de lo existente. Todos los campos nuevos son opcionales.

alter table public.perfiles
  add column tipo text not null default 'negocio' check (tipo in ('negocio', 'influencer', 'ugc')),
  add column nicho text not null default '' check (char_length(nicho) <= 120),
  add column plataformas text[] not null default '{}'
    check (plataformas <@ array['instagram', 'tiktok', 'youtube', 'linkedin', 'facebook', 'x', 'otra']::text[]),
  add column objetivo text not null default '' check (objetivo in ('', 'crecer', 'vender', 'marcas', 'comunidad')),
  add column cara text not null default '' check (cara in ('', 'si', 'no', 'a_veces'));

-- Reemplaza la función de guardado con una que incluye los campos nuevos (mismos controles de permiso).
drop function public.guardar_perfil(uuid, text, text, text, text);

create function public.guardar_perfil(
  p_cuenta uuid, p_descripcion text, p_publico text, p_tono text, p_evitar text,
  p_tipo text default 'negocio', p_nicho text default '', p_plataformas text[] default '{}',
  p_objetivo text default '', p_cara text default ''
) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.puede_editar(p_cuenta) then raise exception 'Sin permiso'; end if;
  insert into public.perfiles (cuenta_id, descripcion, publico, tono, evitar, tipo, nicho, plataformas, objetivo, cara)
    values (p_cuenta, trim(p_descripcion), trim(p_publico), trim(p_tono), trim(p_evitar),
            p_tipo, trim(p_nicho), coalesce(p_plataformas, '{}'), p_objetivo, p_cara)
  on conflict (cuenta_id) do update set
    descripcion = excluded.descripcion, publico = excluded.publico, tono = excluded.tono, evitar = excluded.evitar,
    tipo = excluded.tipo, nicho = excluded.nicho, plataformas = excluded.plataformas,
    objetivo = excluded.objetivo, cara = excluded.cara, actualizado_en = now();
  insert into public.registro (cuenta_id, usuario_id, accion) values (p_cuenta, auth.uid(), 'perfil_guardado');
end $$;

revoke all on function public.guardar_perfil(uuid, text, text, text, text, text, text, text[], text, text) from public, anon, authenticated;
grant execute on function public.guardar_perfil(uuid, text, text, text, text, text, text, text[], text, text) to authenticated;

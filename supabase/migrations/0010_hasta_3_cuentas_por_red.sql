-- Hasta 3 cuentas por red social en cada cuenta de Orvia.
-- Ejecutar una vez en el SQL Editor de Supabase (después de 0009).

alter table public.redes_sociales
  add column puesto smallint not null default 1 check (puesto between 1 and 3);
alter table public.redes_sociales drop constraint redes_sociales_cuenta_id_red_key;
alter table public.redes_sociales add constraint redes_sociales_cuenta_red_puesto_key unique (cuenta_id, red, puesto);

alter table public.redes_historial add column puesto smallint not null default 1;
alter table public.redes_historial drop constraint redes_historial_pkey;
alter table public.redes_historial add primary key (cuenta_id, red, puesto, dia);

drop function public.guardar_red(uuid, text, text, text, integer, integer, integer, integer);
drop function public.quitar_red(uuid, text);

create function public.guardar_red(
  p_cuenta uuid, p_red text, p_puesto smallint, p_usuario text, p_enlace text,
  p_seguidores integer, p_alcance integer, p_interacciones integer, p_publicaciones integer
) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.puede_editar(p_cuenta) then raise exception 'Sin permiso'; end if;
  if p_puesto not between 1 and 3 then raise exception 'Puesto inválido'; end if;
  insert into public.redes_sociales (cuenta_id, red, puesto, usuario, enlace, seguidores, alcance, interacciones, publicaciones)
    values (p_cuenta, p_red, p_puesto, trim(p_usuario), trim(p_enlace), p_seguidores, p_alcance, p_interacciones, p_publicaciones)
  on conflict (cuenta_id, red, puesto) do update set
    usuario = excluded.usuario, enlace = excluded.enlace, seguidores = excluded.seguidores,
    alcance = excluded.alcance, interacciones = excluded.interacciones,
    publicaciones = excluded.publicaciones, actualizado_en = now();
  if p_seguidores is not null or p_alcance is not null or p_interacciones is not null or p_publicaciones is not null then
    insert into public.redes_historial (cuenta_id, red, puesto, seguidores, alcance, interacciones, publicaciones)
      values (p_cuenta, p_red, p_puesto, p_seguidores, p_alcance, p_interacciones, p_publicaciones)
    on conflict (cuenta_id, red, puesto, dia) do update set
      seguidores = excluded.seguidores, alcance = excluded.alcance,
      interacciones = excluded.interacciones, publicaciones = excluded.publicaciones;
  end if;
  insert into public.registro (cuenta_id, usuario_id, accion, detalle)
    values (p_cuenta, auth.uid(), 'red_guardada', jsonb_build_object('red', p_red, 'puesto', p_puesto));
end $$;

create function public.quitar_red(p_cuenta uuid, p_red text, p_puesto smallint)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.puede_editar(p_cuenta) then raise exception 'Sin permiso'; end if;
  delete from public.redes_sociales where cuenta_id = p_cuenta and red = p_red and puesto = p_puesto;
  insert into public.registro (cuenta_id, usuario_id, accion, detalle)
    values (p_cuenta, auth.uid(), 'red_quitada', jsonb_build_object('red', p_red, 'puesto', p_puesto));
end $$;

revoke all on function public.guardar_red(uuid, text, smallint, text, text, integer, integer, integer, integer),
  public.quitar_red(uuid, text, smallint) from public, anon;
grant execute on function public.guardar_red(uuid, text, smallint, text, text, integer, integer, integer, integer),
  public.quitar_red(uuid, text, smallint) to authenticated;

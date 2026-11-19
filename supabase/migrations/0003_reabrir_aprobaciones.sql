-- Reabrir una decisión: la tarjeta vuelve a "pendiente" y queda anotado en el registro.
-- No se borra ni se edita nada del historial: se agrega un movimiento nuevo.
-- Ejecutar una vez en el SQL Editor de Supabase (después de 0002).

create function public.reabrir_aprobacion(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c uuid; antes public.estado_aprobacion;
begin
  select cuenta_id, estado into c, antes from public.aprobaciones where id = p_id;
  if c is null or not public.puede_editar(c) then raise exception 'Sin permiso'; end if;
  if antes = 'pendiente' then return; end if;
  update public.aprobaciones set estado = 'pendiente', decidida_por = null, decidida_en = null
    where id = p_id and estado <> 'pendiente';
  insert into public.registro (cuenta_id, usuario_id, accion, detalle)
    values (c, auth.uid(), 'aprobacion_reabierta', jsonb_build_object('aprobacion_id', p_id, 'estado_anterior', antes::text));
end $$;

revoke all on function public.reabrir_aprobacion(uuid) from public, anon;
grant execute on function public.reabrir_aprobacion(uuid) to authenticated;

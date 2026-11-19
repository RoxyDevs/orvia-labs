-- Agente de Recepción: propone una respuesta a la consulta de un cliente.
-- Ejecutar una vez en el SQL Editor de Supabase (después de 0004).
-- Igual que el agente de Contenido: la propuesta siempre queda "pendiente" y nunca se envía sola.

create function public.proponer_respuesta(p_cuenta uuid, p_titulo text, p_contenido text, p_derivar boolean)
returns uuid language plpgsql security definer set search_path = public as $$
declare nueva uuid;
begin
  if not public.puede_editar(p_cuenta) then raise exception 'Sin permiso'; end if;
  insert into public.aprobaciones (cuenta_id, canal, titulo, contenido)
    values (p_cuenta, 'whatsapp', left(trim(p_titulo), 200), left(trim(p_contenido), 5000)) returning id into nueva;
  insert into public.registro (cuenta_id, usuario_id, accion, detalle)
    values (p_cuenta, auth.uid(), 'agente_recepcion_propuso',
            jsonb_build_object('aprobacion_id', nueva, 'derivada', p_derivar));
  return nueva;
end $$;

revoke all on function public.proponer_respuesta(uuid, text, text, boolean) from public, anon;
grant execute on function public.proponer_respuesta(uuid, text, text, boolean) to authenticated;

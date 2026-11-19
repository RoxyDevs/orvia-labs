-- Planes y cobro: prueba gratis de 3 días por cuenta + suscripción mensual.
-- Ejecutar una vez en el SQL Editor de Supabase (después de 0005).
--
-- Cómo funciona:
--  * Cada cuenta nueva tiene 3 días de prueba gratis desde que se crea (sin tarjeta).
--  * Después hace falta una suscripción activa para usar a los agentes. Las cuentas con plan
--    'creadora' (cortesía) no vencen.
--  * La suscripción la crea la persona dueña desde el panel; el estado real (activa, pausada,
--    cancelada) lo escribe SOLO el aviso de pago del proveedor, con la clave de servicio.

alter table public.cuentas add column prueba_hasta timestamptz;
update public.cuentas set prueba_hasta = creada_en + interval '3 days' where prueba_hasta is null;
alter table public.cuentas alter column prueba_hasta set default (now() + interval '3 days');
alter table public.cuentas alter column prueba_hasta set not null;

create table public.suscripciones (
  cuenta_id uuid primary key references public.cuentas(id) on delete cascade,
  proveedor text not null default 'mercadopago',
  plan_id text not null,
  ciclo text not null default 'mensual' check (ciclo in ('mensual', 'anual')),
  estado text not null check (estado in ('pendiente', 'activa', 'pausada', 'cancelada')),
  referencia text,
  proximo_cobro timestamptz,
  actualizada_en timestamptz not null default now()
);
create unique index suscripciones_referencia_idx on public.suscripciones (referencia) where referencia is not null;

alter table public.suscripciones enable row level security;
create policy suscripciones_leer on public.suscripciones for select to authenticated
  using (public.es_miembro(cuenta_id));

-- La persona dueña inicia el pago: queda "pendiente" hasta que el proveedor confirme.
create function public.iniciar_suscripcion(p_cuenta uuid, p_plan text, p_ciclo text, p_ref text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.miembros where cuenta_id = p_cuenta and usuario_id = auth.uid() and rol = 'dueno') then
    raise exception 'Sin permiso';
  end if;
  if exists (select 1 from public.suscripciones where cuenta_id = p_cuenta and estado = 'activa') then
    raise exception 'Ya hay una suscripción activa';
  end if;
  insert into public.suscripciones (cuenta_id, plan_id, ciclo, estado, referencia)
    values (p_cuenta, left(p_plan, 40), p_ciclo, 'pendiente', left(p_ref, 120))
  on conflict (cuenta_id) do update
    set plan_id = excluded.plan_id, ciclo = excluded.ciclo, estado = 'pendiente',
        referencia = excluded.referencia, proximo_cobro = null, actualizada_en = now();
  insert into public.registro (cuenta_id, usuario_id, accion, detalle)
    values (p_cuenta, auth.uid(), 'suscripcion_iniciada', jsonb_build_object('plan', p_plan));
end $$;

-- La persona dueña cancela (después de que el proveedor confirmó la baja).
create function public.cancelar_suscripcion(p_cuenta uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.miembros where cuenta_id = p_cuenta and usuario_id = auth.uid() and rol = 'dueno') then
    raise exception 'Sin permiso';
  end if;
  update public.suscripciones set estado = 'cancelada', actualizada_en = now() where cuenta_id = p_cuenta;
  insert into public.registro (cuenta_id, usuario_id, accion) values (p_cuenta, auth.uid(), 'suscripcion_cancelada');
end $$;

-- Solo el aviso de pago (clave de servicio) puede cambiar el estado real.
create function public.aplicar_estado_pago(p_ref text, p_estado text, p_proximo timestamptz)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_cuenta uuid;
begin
  if p_estado not in ('pendiente', 'activa', 'pausada', 'cancelada') then raise exception 'Estado inválido'; end if;
  update public.suscripciones
    set estado = p_estado, proximo_cobro = p_proximo, actualizada_en = now()
    where referencia = p_ref
    returning cuenta_id into v_cuenta;
  if v_cuenta is not null then
    insert into public.registro (cuenta_id, usuario_id, accion, detalle)
      values (v_cuenta, null, 'suscripcion_' || p_estado, '{}'::jsonb);
  end if;
  return v_cuenta;
end $$;

revoke all on function public.iniciar_suscripcion(uuid, text, text, text),
  public.cancelar_suscripcion(uuid),
  public.aplicar_estado_pago(text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.iniciar_suscripcion(uuid, text, text, text),
  public.cancelar_suscripcion(uuid) to authenticated;
grant execute on function public.aplicar_estado_pago(text, text, timestamptz) to service_role;

revoke all on public.suscripciones from anon, authenticated;
grant select on public.suscripciones to authenticated;

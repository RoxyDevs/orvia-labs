-- Tablero de marcas para creadores UGC: de la primera conversación hasta el cobro.
-- Ejecutar una vez en el SQL Editor de Supabase (después de 0012).
-- Los montos se guardan en la moneda que elige la persona y nunca se convierten.

create table public.proyectos_ugc (
  id uuid primary key default gen_random_uuid(),
  cuenta_id uuid not null references public.cuentas(id) on delete cascade,
  marca text not null check (char_length(marca) between 1 and 100),
  estado text not null default 'contactada'
    check (estado in ('contactada','respondio','brief','en_curso','entregado','cobrado','descartada')),
  contacto_en date not null default current_date check (contacto_en <= current_date + 1),
  seguimiento_hecho boolean not null default false,
  monto numeric(12,2) check (monto between 0 and 999999999),
  moneda text not null default 'USD' check (moneda in ('USD','ARS','EUR','BRL')),
  nota text not null default '' check (char_length(nota) <= 500),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index on public.proyectos_ugc (cuenta_id, actualizado_en desc);

alter table public.proyectos_ugc enable row level security;
create policy ugc_leer on public.proyectos_ugc for select to authenticated using (public.es_miembro(cuenta_id));

-- p_id null = crear; con id = editar (solo dentro de la cuenta indicada).
create function public.guardar_proyecto_ugc(
  p_cuenta uuid, p_id uuid, p_marca text, p_estado text, p_contacto date,
  p_monto numeric, p_moneda text, p_nota text
) returns void language plpgsql security definer set search_path = public as $$
declare total int;
begin
  if not public.puede_editar(p_cuenta) then raise exception 'Sin permiso'; end if;
  if p_id is null then
    select count(*) into total from public.proyectos_ugc where cuenta_id = p_cuenta;
    if total >= 200 then raise exception 'Límite de proyectos'; end if;
    insert into public.proyectos_ugc (cuenta_id, marca, estado, contacto_en, monto, moneda, nota)
      values (p_cuenta, trim(p_marca), p_estado, p_contacto, p_monto, p_moneda, trim(p_nota));
  else
    update public.proyectos_ugc set marca = trim(p_marca), estado = p_estado, contacto_en = p_contacto,
      monto = p_monto, moneda = p_moneda, nota = trim(p_nota), actualizado_en = now()
      where id = p_id and cuenta_id = p_cuenta;
    if not found then raise exception 'No existe'; end if;
  end if;
  insert into public.registro (cuenta_id, usuario_id, accion) values (p_cuenta, auth.uid(), 'proyecto_ugc_guardado');
end $$;

create function public.marcar_seguimiento_ugc(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_cuenta uuid;
begin
  select cuenta_id into v_cuenta from public.proyectos_ugc where id = p_id;
  if v_cuenta is null or not public.puede_editar(v_cuenta) then raise exception 'Sin permiso'; end if;
  update public.proyectos_ugc set seguimiento_hecho = true, actualizado_en = now() where id = p_id;
end $$;

create function public.borrar_proyecto_ugc(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_cuenta uuid;
begin
  select cuenta_id into v_cuenta from public.proyectos_ugc where id = p_id;
  if v_cuenta is null or not public.puede_editar(v_cuenta) then raise exception 'Sin permiso'; end if;
  delete from public.proyectos_ugc where id = p_id;
  insert into public.registro (cuenta_id, usuario_id, accion) values (v_cuenta, auth.uid(), 'proyecto_ugc_borrado');
end $$;

revoke all on function public.guardar_proyecto_ugc(uuid, uuid, text, text, date, numeric, text, text),
  public.marcar_seguimiento_ugc(uuid), public.borrar_proyecto_ugc(uuid) from public, anon;
grant execute on function public.guardar_proyecto_ugc(uuid, uuid, text, text, date, numeric, text, text),
  public.marcar_seguimiento_ugc(uuid), public.borrar_proyecto_ugc(uuid) to authenticated;
revoke all on public.proyectos_ugc from anon, authenticated;
grant select on public.proyectos_ugc to authenticated;

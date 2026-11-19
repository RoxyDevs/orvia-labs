-- Base de conocimiento: documentos que cada cuenta carga para que sus agentes respondan con
-- información propia (precios, horarios, políticas, preguntas frecuentes).
-- Ejecutar una vez en el SQL Editor de Supabase (después de 0003).
-- La búsqueda usa texto completo en español de PostgreSQL. Más adelante se le suma pgvector
-- (búsqueda por significado) sin cambiar esta tabla.

create table public.conocimiento (
  id uuid primary key default gen_random_uuid(),
  cuenta_id uuid not null references public.cuentas(id) on delete cascade,
  titulo text not null check (char_length(titulo) between 2 and 150),
  contenido text not null check (char_length(contenido) between 10 and 20000),
  creado_por uuid references auth.users(id),
  creado_en timestamptz not null default now(),
  busqueda tsvector generated always as (
    setweight(to_tsvector('spanish', titulo), 'A') || setweight(to_tsvector('spanish', contenido), 'B')
  ) stored
);
create index on public.conocimiento (cuenta_id, creado_en desc);
create index conocimiento_busqueda_idx on public.conocimiento using gin (busqueda);

alter table public.conocimiento enable row level security;
create policy conocimiento_leer on public.conocimiento for select to authenticated
  using (public.es_miembro(cuenta_id));
-- Sin políticas de escritura: se escribe solo con las funciones de abajo.

create function public.agregar_conocimiento(p_cuenta uuid, p_titulo text, p_contenido text)
returns uuid language plpgsql security definer set search_path = public as $$
declare nuevo uuid; total int;
begin
  if not public.puede_editar(p_cuenta) then raise exception 'Sin permiso'; end if;
  select count(*) into total from public.conocimiento where cuenta_id = p_cuenta;
  if total >= 50 then raise exception 'Límite de documentos'; end if;
  insert into public.conocimiento (cuenta_id, titulo, contenido, creado_por)
    values (p_cuenta, trim(p_titulo), trim(p_contenido), auth.uid()) returning id into nuevo;
  insert into public.registro (cuenta_id, usuario_id, accion, detalle)
    values (p_cuenta, auth.uid(), 'conocimiento_agregado', jsonb_build_object('documento_id', nuevo));
  return nuevo;
end $$;

create function public.borrar_conocimiento(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_cuenta uuid;
begin
  select cuenta_id into v_cuenta from public.conocimiento where id = p_id;
  if v_cuenta is null or not public.puede_editar(v_cuenta) then raise exception 'Sin permiso'; end if;
  delete from public.conocimiento where id = p_id;
  insert into public.registro (cuenta_id, usuario_id, accion, detalle)
    values (v_cuenta, auth.uid(), 'conocimiento_borrado', jsonb_build_object('documento_id', p_id));
end $$;

-- Búsqueda para los agentes: solo dentro de la cuenta indicada y solo si la persona es miembro.
-- Corre con los permisos de quien llama (security invoker), así que la RLS sigue aplicando.
create function public.buscar_conocimiento(p_cuenta uuid, p_consulta text, p_limite int default 5)
returns table (id uuid, titulo text, contenido text, relevancia real)
language sql stable security invoker set search_path = public as $$
  select c.id, c.titulo, c.contenido, ts_rank(c.busqueda, q) as relevancia
  from public.conocimiento c, websearch_to_tsquery('spanish', left(p_consulta, 300)) q
  where c.cuenta_id = p_cuenta and c.busqueda @@ q
  order by relevancia desc
  limit least(greatest(p_limite, 1), 10)
$$;

revoke all on function public.agregar_conocimiento(uuid, text, text),
  public.borrar_conocimiento(uuid),
  public.buscar_conocimiento(uuid, text, int) from public, anon;
grant execute on function public.agregar_conocimiento(uuid, text, text),
  public.borrar_conocimiento(uuid),
  public.buscar_conocimiento(uuid, text, int) to authenticated;

revoke all on public.conocimiento from anon, authenticated;
grant select on public.conocimiento to authenticated;

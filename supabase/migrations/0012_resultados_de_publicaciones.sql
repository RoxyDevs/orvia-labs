-- Resultados de cada publicación, cargados a mano por la persona.
-- Ejecutar una vez en el SQL Editor de Supabase (después de 0011).
-- Sirven para que los agentes aprendan qué funciona. Son datos declarados, no verificados.

create table public.resultados_publicaciones (
  id uuid primary key default gen_random_uuid(),
  cuenta_id uuid not null references public.cuentas(id) on delete cascade,
  red text not null check (red in ('instagram','facebook','whatsapp','x','tiktok','youtube','linkedin','threads','pinterest','telegram')),
  titulo text not null check (char_length(titulo) between 1 and 150),
  fecha date not null check (fecha <= current_date + 1),
  apertura smallint check (apertura between 1 and 3),
  vistas integer check (vistas between 0 and 2000000000),
  me_gusta integer check (me_gusta between 0 and 2000000000),
  comentarios integer check (comentarios between 0 and 2000000000),
  compartidos integer check (compartidos between 0 and 2000000000),
  guardados integer check (guardados between 0 and 2000000000),
  nota text not null default '' check (char_length(nota) <= 300),
  creado_en timestamptz not null default now()
);
create index on public.resultados_publicaciones (cuenta_id, fecha desc);

alter table public.resultados_publicaciones enable row level security;
create policy resultados_leer on public.resultados_publicaciones for select to authenticated using (public.es_miembro(cuenta_id));

create function public.registrar_resultado(
  p_cuenta uuid, p_red text, p_titulo text, p_fecha date, p_apertura smallint,
  p_vistas integer, p_me_gusta integer, p_comentarios integer, p_compartidos integer, p_guardados integer, p_nota text
) returns void language plpgsql security definer set search_path = public as $$
declare total int;
begin
  if not public.puede_editar(p_cuenta) then raise exception 'Sin permiso'; end if;
  select count(*) into total from public.resultados_publicaciones where cuenta_id = p_cuenta;
  if total >= 300 then raise exception 'Límite de resultados'; end if;
  insert into public.resultados_publicaciones
    (cuenta_id, red, titulo, fecha, apertura, vistas, me_gusta, comentarios, compartidos, guardados, nota)
    values (p_cuenta, p_red, trim(p_titulo), p_fecha, p_apertura, p_vistas, p_me_gusta, p_comentarios, p_compartidos, p_guardados, trim(p_nota));
  insert into public.registro (cuenta_id, usuario_id, accion, detalle)
    values (p_cuenta, auth.uid(), 'resultado_registrado', jsonb_build_object('red', p_red));
end $$;

create function public.borrar_resultado(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_cuenta uuid;
begin
  select cuenta_id into v_cuenta from public.resultados_publicaciones where id = p_id;
  if v_cuenta is null or not public.puede_editar(v_cuenta) then raise exception 'Sin permiso'; end if;
  delete from public.resultados_publicaciones where id = p_id;
  insert into public.registro (cuenta_id, usuario_id, accion) values (v_cuenta, auth.uid(), 'resultado_borrado');
end $$;

revoke all on function public.registrar_resultado(uuid, text, text, date, smallint, integer, integer, integer, integer, integer, text),
  public.borrar_resultado(uuid) from public, anon;
grant execute on function public.registrar_resultado(uuid, text, text, date, smallint, integer, integer, integer, integer, integer, text),
  public.borrar_resultado(uuid) to authenticated;
revoke all on public.resultados_publicaciones from anon, authenticated;
grant select on public.resultados_publicaciones to authenticated;

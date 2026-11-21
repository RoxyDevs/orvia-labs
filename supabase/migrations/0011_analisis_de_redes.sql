-- Análisis de redes: guarda los informes que genera el agente a partir de los números cargados.
-- Ejecutar una vez en el SQL Editor de Supabase (después de 0010).

create table public.analisis_redes (
  id uuid primary key default gen_random_uuid(),
  cuenta_id uuid not null references public.cuentas(id) on delete cascade,
  resultado jsonb not null check (pg_column_size(resultado) <= 12000),
  creado_en timestamptz not null default now()
);
create index on public.analisis_redes (cuenta_id, creado_en desc);

alter table public.analisis_redes enable row level security;
create policy analisis_leer on public.analisis_redes for select to authenticated using (public.es_miembro(cuenta_id));

-- Guarda el informe y conserva solo los 10 más recientes de la cuenta.
create function public.guardar_analisis(p_cuenta uuid, p_resultado jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.puede_editar(p_cuenta) then raise exception 'Sin permiso'; end if;
  insert into public.analisis_redes (cuenta_id, resultado) values (p_cuenta, p_resultado);
  delete from public.analisis_redes where cuenta_id = p_cuenta and id not in (
    select id from public.analisis_redes where cuenta_id = p_cuenta order by creado_en desc limit 10);
  insert into public.registro (cuenta_id, usuario_id, accion)
    values (p_cuenta, auth.uid(), 'agente_analisis_genero');
end $$;

revoke all on function public.guardar_analisis(uuid, jsonb) from public, anon;
grant execute on function public.guardar_analisis(uuid, jsonb) to authenticated;
revoke all on public.analisis_redes from anon, authenticated;
grant select on public.analisis_redes to authenticated;

-- Impacto de 0014 sobre datos existentes: no se pierde nada, nadie recibe una prueba gratis extra,
-- y con segundo factor todo sigue visible como antes.
\set ON_ERROR_STOP 1
\set QUIET 1
\o /dev/null
do $$
begin
  if (select count(*) from public.cuentas) <> 3 or (select count(*) from public.miembros) <> 4
     or (select count(*) from public.conocimiento) <> 1 then
    raise exception 'FALLO: 0014 cambió la cantidad de cuentas, miembros o datos existentes';
  end if;
  if (select count(*) from public.cuentas where creada_por is null) <> 0 then
    raise exception 'FALLO: quedaron cuentas sin creada_por';
  end if;
  if (select count(*) from public.cuentas where con_prueba) <> 2 then
    raise exception 'FALLO: se esperaba una cuenta marcada con prueba por persona existente';
  end if;
end $$;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"a1000000-0000-4000-8000-000000000001","aal":"aal2","role":"authenticated"}', false);
do $$
declare nueva uuid;
begin
  if (select count(*) from public.cuentas) <> 3 then raise exception 'FALLO: con aal2 la persona 1 no ve sus 3 cuentas'; end if;
  nueva := public.crear_cuenta('Nueva después de 0014');
  if (select prueba_hasta > now() from public.cuentas where id = nueva) then
    raise exception 'FALLO: una persona existente recibió una prueba gratis extra';
  end if;
end $$;
select set_config('request.jwt.claims', '{"sub":"a1000000-0000-4000-8000-000000000001","aal":"aal1","role":"authenticated"}', false);
do $$ begin
  if (select count(*) from public.cuentas) <> 0 then raise exception 'FALLO: con aal1 se ven cuentas'; end if;
end $$;
reset role;
\o
\echo 'OK: 0014 sobre datos existentes (sin pérdidas, sin pruebas extra, aal2 ve todo, aal1 nada)'

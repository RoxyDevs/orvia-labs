-- Después de la vuelta atrás: los datos siguen y el segundo factor deja de exigirse en la base.
-- (Esto es una pérdida de seguridad esperada y documentada: el control vuelve a depender solo de la web.)
\set ON_ERROR_STOP 1
\set QUIET 1
\o /dev/null
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"a1000000-0000-4000-8000-000000000001","aal":"aal1","role":"authenticated"}', false);
do $$ begin
  if (select count(*) from public.cuentas) <> 4 then raise exception 'FALLO: después del rollback no se ven las 4 cuentas'; end if;
end $$;
reset role;
\o
\echo 'OK: rollback de 0014 conserva los datos de clientes (y quita los controles de 0014, como está documentado)'

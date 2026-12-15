-- Inventario de funciones SECURITY DEFINER de public (corren con permisos del dueño, saltean RLS).
-- Toda función nueva de ese tipo entra automáticamente en esta prueba.
\set ON_ERROR_STOP 1
\set QUIET 1

do $$
declare f record; firma text;
  -- Solo las usa el servidor con la clave de servicio (avisos de terceros, sin sesión de persona).
  solo_servicio text[] := array['aplicar_estado_pago', 'baja_novedades'];
begin
  for f in
    select p.oid, p.proname, p.prosrc, p.proconfig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prosecdef
  loop
    firma := f.oid::regprocedure::text;

    -- 1) search_path fijo: evita que alguien suplante tablas o funciones con su propio esquema.
    if f.proconfig is null or not exists (select 1 from unnest(f.proconfig) c where c like 'search_path=%') then
      raise exception 'FALLO: % no fija search_path', firma;
    end if;

    -- 2) Nadie sin sesión puede ejecutarla.
    if has_function_privilege('anon', f.oid, 'EXECUTE') then
      raise exception 'FALLO: anon puede ejecutar %', firma;
    end if;

    if f.proname = any (solo_servicio) then
      -- 3) Las funciones de servicio no las puede llamar una persona con sesión.
      if has_function_privilege('authenticated', f.oid, 'EXECUTE') then
        raise exception 'FALLO: % es solo de servicio y authenticated puede ejecutarla', firma;
      end if;
    elsif has_function_privilege('authenticated', f.oid, 'EXECUTE') then
      -- 4) Las que llama una persona verifican segundo factor y pertenencia (directo o vía es_miembro / puede_editar).
      if f.prosrc !~ '(sesion_aal2|es_miembro|puede_editar)\(' then
        raise exception 'FALLO: % no verifica segundo factor ni pertenencia a la cuenta', firma;
      end if;
    end if;
  end loop;
end $$;

\echo 'OK: funciones SECURITY DEFINER con search_path fijo, sin anon, con controles de sesión'

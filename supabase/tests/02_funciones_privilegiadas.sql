-- Inventario de funciones SECURITY DEFINER de public (corren con permisos del dueño, saltean RLS).
-- Cada función se identifica por su FIRMA COMPLETA (regprocedure), no por su nombre: una sobrecarga nueva
-- con el mismo nombre y otros argumentos es otra función y hace fallar esta prueba hasta inventariarla.
\set ON_ERROR_STOP 1
\set QUIET 1

create temporary table inventario (firma text primary key, clase text not null check (clase in ('persona', 'servicio')));
-- persona: la llama alguien con sesión; su comportamiento está probado en 01_aislamiento.sql,
--          03_recuperacion_segundo_factor.sql y 04_roles_revocacion_y_parametros.sql (A contra B, lector, editor, revocado, aal1, parámetros manipulados).
-- servicio: solo el servidor con la clave de servicio (avisos de terceros, sin sesión de persona).
-- Para agregar una función: escribir primero sus escenarios de comportamiento y después sumarla acá.
insert into inventario values
  ('public.es_miembro(uuid)', 'persona'),
  ('public.puede_editar(uuid)', 'persona'),
  ('public.crear_cuenta(text)', 'persona'),
  ('public.iniciar_suscripcion(uuid,text,text,text)', 'persona'),
  ('public.cancelar_suscripcion(uuid)', 'persona'),
  ('public.guardar_novedades(boolean,text)', 'persona'),
  ('public.agregar_conocimiento(uuid,text,text)', 'persona'),
  ('public.borrar_conocimiento(uuid)', 'persona'),
  ('public.guardar_perfil(uuid,text,text,text,text,text,text,text[],text,text)', 'persona'),
  ('public.guardar_red(uuid,text,smallint,text,text,integer,integer,integer,integer)', 'persona'),
  ('public.quitar_red(uuid,text,smallint)', 'persona'),
  ('public.guardar_analisis(uuid,jsonb)', 'persona'),
  ('public.guardar_proyecto_ugc(uuid,uuid,text,text,date,numeric,text,text)', 'persona'),
  ('public.borrar_proyecto_ugc(uuid)', 'persona'),
  ('public.marcar_seguimiento_ugc(uuid)', 'persona'),
  ('public.registrar_resultado(uuid,text,text,date,smallint,integer,integer,integer,integer,integer,text)', 'persona'),
  ('public.borrar_resultado(uuid)', 'persona'),
  ('public.reservar_generacion(uuid,text,integer)', 'persona'),
  ('public.proponer_aprobacion(uuid,text,text,text)', 'persona'),
  ('public.proponer_respuesta(uuid,text,text,boolean)', 'persona'),
  ('public.decidir_aprobacion(uuid,public.estado_aprobacion)', 'persona'),
  ('public.reabrir_aprobacion(uuid)', 'persona'),
  ('public.guardar_codigos_recuperacion(text[])', 'persona'),
  ('public.codigos_recuperacion_restantes()', 'persona'),
  ('public.aplicar_estado_pago(text,text,timestamp with time zone)', 'servicio'),
  ('public.usar_codigo_recuperacion(uuid,text,text)', 'servicio'),
  ('public.recuperacion_pendiente(uuid)', 'servicio'),
  ('public.finalizar_recuperacion(uuid)', 'servicio'),
  ('public.baja_novedades(uuid)', 'servicio');

do $$
declare f record; i record; firma text; oid_inv regprocedure;
begin
  -- 0) Cada firma del inventario existe exactamente (una lista vieja o mal escrita también es un fallo).
  for i in select * from inventario loop
    oid_inv := to_regprocedure(i.firma);
    if oid_inv is null then
      raise exception 'FALLO: el inventario nombra % pero esa firma no existe', i.firma;
    end if;
    if not (select prosecdef from pg_proc where oid = oid_inv) then
      raise exception 'FALLO: % figura en el inventario pero no es security definer', i.firma;
    end if;
  end loop;

  for f in
    select p.oid, p.proconfig, inv.clase
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    left join inventario inv on to_regprocedure(inv.firma) = p.oid
    where n.nspname = 'public' and p.prosecdef
  loop
    firma := format('public.%s', f.oid::regprocedure::text);

    -- 1) Toda función privilegiada, incluida cualquier sobrecarga, está inventariada por su firma exacta.
    if f.clase is null then
      raise exception 'FALLO: % es security definer y no está en el inventario por firma (¿sobrecarga nueva?). Escribir sus pruebas de comportamiento y agregarla.', firma;
    end if;

    -- 2) search_path fijo: evita que alguien suplante tablas o funciones con su propio esquema.
    if f.proconfig is null or not exists (select 1 from unnest(f.proconfig) c where c like 'search_path=%') then
      raise exception 'FALLO: % no fija search_path', firma;
    end if;

    -- 3) Nadie sin sesión puede ejecutarla.
    if has_function_privilege('anon', f.oid, 'EXECUTE') then
      raise exception 'FALLO: anon puede ejecutar %', firma;
    end if;

    -- 4) Permisos según su clase.
    if f.clase = 'servicio' then
      if has_function_privilege('authenticated', f.oid, 'EXECUTE') then
        raise exception 'FALLO: % es solo de servicio y authenticated puede ejecutarla', firma;
      end if;
      if not has_function_privilege('service_role', f.oid, 'EXECUTE') then
        raise exception 'FALLO: % es de servicio y service_role no puede ejecutarla', firma;
      end if;
    else
      if not has_function_privilege('authenticated', f.oid, 'EXECUTE') then
        raise exception 'FALLO: % figura como de persona pero authenticated no puede ejecutarla', firma;
      end if;
      -- Control adicional (no reemplaza las pruebas de comportamiento): el código usa los controles de sesión.
      if (select prosrc from pg_proc where oid = f.oid) !~ '(sesion_aal2|es_miembro|puede_editar)\(' then
        raise exception 'FALLO: % no verifica segundo factor ni pertenencia a la cuenta', firma;
      end if;
    end if;
  end loop;
end $$;

drop table inventario;
\echo 'OK: funciones SECURITY DEFINER inventariadas por firma exacta, con search_path fijo, sin anon y con permisos según su clase'

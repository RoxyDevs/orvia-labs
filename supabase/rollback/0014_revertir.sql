-- Vuelta atrás de 0014, SOLO si después de aplicarla el panel deja de funcionar. Ejecutar en el SQL Editor.
-- Devuelve el control del segundo factor solo a la web (la situación anterior). No borra datos:
-- las columnas creada_por y con_prueba quedan, y crear_cuenta conserva la regla de una prueba por persona.
do $$
declare t text;
begin
  foreach t in array array[
    'cuentas', 'miembros', 'aprobaciones', 'registro', 'perfiles', 'uso_agentes', 'conocimiento',
    'suscripciones', 'novedades_preferencias', 'redes_sociales', 'redes_historial', 'analisis_redes',
    'resultados_publicaciones', 'proyectos_ugc'
  ] loop
    execute format('drop policy if exists requiere_segundo_factor on public.%I', t);
  end loop;
end $$;

create or replace function public.sesion_aal2() returns boolean
language sql stable set search_path = public as $$ select true; $$;

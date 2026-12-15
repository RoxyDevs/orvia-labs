-- Datos "de producción" simulados, cargados con las migraciones 0001-0013 aplicadas (antes de 0014).
\set ON_ERROR_STOP 1
\set QUIET 1
insert into auth.users values
  ('a1000000-0000-4000-8000-000000000001', 'vieja1@prueba.test'),
  ('a2000000-0000-4000-8000-000000000002', 'vieja2@prueba.test');
-- Persona 1: dos cuentas viejas (ya usó la prueba). Persona 2: una cuenta compartida con la persona 1 como editora.
insert into public.cuentas (id, nombre, creada_en) values
  ('c1000000-0000-4000-8000-000000000001', 'Vieja 1A', now() - interval '60 days'),
  ('c1000000-0000-4000-8000-000000000002', 'Vieja 1B', now() - interval '30 days'),
  ('c2000000-0000-4000-8000-000000000001', 'Vieja 2', now() - interval '10 days');
insert into public.miembros (cuenta_id, usuario_id, rol) values
  ('c1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'dueno'),
  ('c1000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001', 'dueno'),
  ('c2000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000002', 'dueno'),
  ('c2000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'editor');
insert into public.conocimiento (cuenta_id, titulo, contenido) values
  ('c1000000-0000-4000-8000-000000000001', 'Dato viejo', 'Dato de un cliente existente');

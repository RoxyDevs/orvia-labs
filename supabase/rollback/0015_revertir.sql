-- Revierte 0015 (códigos de recuperación del segundo factor).
-- Solo si 0015 se aplicó y hay que volver atrás. Antes: backup.
-- Efecto: se pierden los códigos generados y el historial de eventos de recuperación
-- (el registro de cada cuenta conserva las entradas 'segundo_factor_recuperado').
begin;
drop function if exists public.usar_codigo_recuperacion(uuid, text);
drop function if exists public.codigos_recuperacion_restantes();
drop function if exists public.guardar_codigos_recuperacion(text[]);
drop table if exists public.seguridad_eventos;
drop table if exists public.seguridad_codigos;
commit;

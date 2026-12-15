-- Revierte 0015 (códigos de recuperación del segundo factor). Deja el esquema como con 0001-0014.
-- Solo si 0015 se aplicó y hay que volver atrás. Antes: backup.
-- Efecto: se pierden los códigos, las recuperaciones y el historial de eventos de recuperación
-- (el registro de cada organización conserva las entradas 'segundo_factor_recuperado').
-- Consecuencia de seguridad: la recuperación vuelve a ser manual; no abre accesos sin segundo factor.
begin;
drop function if exists public.finalizar_recuperacion(uuid);
drop function if exists public.recuperacion_pendiente(uuid);
drop function if exists public.usar_codigo_recuperacion(uuid, text, text);
drop function if exists public.codigos_recuperacion_restantes();
drop function if exists public.guardar_codigos_recuperacion(text[]);
drop table if exists public.seguridad_recuperaciones;
drop table if exists public.seguridad_eventos;
drop table if exists public.seguridad_codigos;
commit;

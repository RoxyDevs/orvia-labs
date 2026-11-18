-- Cuenta "Creadora": todos los servicios, sin límites, con datos de ejemplo para probar el panel.
-- Cómo usarlo:
--   1) Creá tu usuario desde /ingresar (correo + contraseña) y confirmá el correo.
--   2) Cambiá el correo de abajo por el tuyo y ejecutá este script en el SQL Editor de Supabase.
-- Solo se ejecuta desde el SQL Editor (rol de administrador): los usuarios del panel NO pueden cambiar su plan.

do $$
declare
  correo constant text := 'TU_CORREO@EJEMPLO.COM';  -- <-- cambiar
  uid uuid;
  cid uuid;
begin
  select id into uid from auth.users where lower(email) = lower(correo);
  if uid is null then raise exception 'No existe un usuario con ese correo. Creá la cuenta en /ingresar primero.'; end if;

  select cuenta_id into cid from public.miembros where usuario_id = uid and rol = 'dueno' limit 1;
  if cid is null then
    insert into public.cuentas (nombre, plan) values ('Orvia · Cuenta Creadora', 'creadora') returning id into cid;
    insert into public.miembros (cuenta_id, usuario_id, rol) values (cid, uid, 'dueno');
  else
    update public.cuentas set plan = 'creadora' where id = cid;
  end if;

  delete from public.aprobaciones where cuenta_id = cid and titulo like '[Demo]%';
  insert into public.aprobaciones (cuenta_id, canal, titulo, contenido) values
    (cid, 'whatsapp',  '[Demo] Respuesta sobre precios', E'Hola Marta, el plan Pack Pyme cuesta USD 149 por mes e incluye WhatsApp, contenido y automatización. ¿Querés que te prepare una prueba gratis de 3 días?'),
    (cid, 'instagram', '[Demo] Post de lanzamiento',      E'Llegó Black November: puesta en marcha sin costo para los primeros 10 clientes. Escribinos y armamos tu equipo de IA.'),
    (cid, 'tiktok',    '[Demo] Guion de video 30 s',      E'Gancho: "Tu negocio responde solo a las 3 de la mañana". Escena 1: chat de WhatsApp. Escena 2: panel de aprobación. Cierre: prueba gratis.'),
    (cid, 'linkedin',  '[Demo] Artículo corto',           E'Cómo una pyme de Rosario pasó de contestar mensajes a mano a un equipo de agentes supervisado por personas.');
  insert into public.registro (cuenta_id, usuario_id, accion) values (cid, uid, 'cuenta_creadora_activada');
end $$;

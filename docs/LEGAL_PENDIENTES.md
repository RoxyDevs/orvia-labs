# Legal: qué está hecho y qué falta antes de cobrar a clientes reales

Estos documentos no reemplazan a un abogado. Los textos de `/terminos` y `/privacidad` son un borrador sólido, no una revisión profesional.

## Lo que ya tiene el sitio
- Términos del servicio: cuenta, agentes de IA y supervisión humana, responsabilidad sobre el contenido, plataformas de terceros, propiedad intelectual, prueba y pagos, baja y arrepentimiento, suspensión, límites de responsabilidad, ley aplicable.
- Política de privacidad: responsable, datos, proveedores, derechos (Ley 25.326), rol cuando el cliente carga datos de sus propios clientes, IA, transferencias al exterior, conservación.

## Pendientes que dependen de vos o de un profesional
1. **Decidir quién responde.** Hoy el servicio lo presta Roxana como persona, y eso significa responsabilidad personal. Qué entidad lo presta (vos como persona, una sociedad nueva como una SAS, o Axis Tech S.R.L.) cambia quién responde ante un reclamo. Consultalo con un abogado y con tu contador, también por el monotributo social.
2. **Datos del proveedor visibles en el sitio** (razón social o nombre, domicilio, CUIT) cuando exista la inscripción. Se cargan en `src/config/brand.ts` (`legalName`, `cuit`) y aparecen solos en los términos.
3. **Botón de baja y botón de arrepentimiento.** La Disposición 954/2025 exige que se vean desde el primer acceso, sin registro previo, y que se confirme el pedido en 24 horas con un código. Hoy el sitio solo ofrece la baja desde el panel y por contacto: falta construirlos (requiere enviar correos).
4. **Canal de atención con horario** publicado (teléfono o canal alternativo). Cargar `NEXT_PUBLIC_CONTACT_EMAIL`.
5. **Revisión de cláusulas por un abogado**, en especial: tope de responsabilidad, indemnidad, tribunal de Rosario para empresas, y cuándo un microemprendedor cuenta como consumidor (si compra para su propia actividad, puede no serlo, pero hay zonas grises).
6. **Registro de la base de datos** ante la AAIP, si corresponde a tu caso; que lo confirme el profesional.
7. **Contratos con proveedores:** revisar las condiciones de datos de los proveedores de IA, mensajería y alojamiento y mantener actualizada la lista.
8. **Sector público:** hoy excluido en los términos hasta que haya revisión legal.
9. **Seguro de responsabilidad civil o cibernético:** evaluar con un corredor.

## Normas consultadas (noviembre de 2026)
- Disposición 377/2026 (en vigor desde el 11 de marzo de 2026): actualiza el listado de cláusulas abusivas en contratos de consumo. Entre las categorías: modificación unilateral, limitación de responsabilidad, límites a los derechos del consumidor y uso de datos fuera de la Ley 25.326.
- Disposición 954/2025: botón de arrepentimiento y botón de baja; reemplaza las Resoluciones 424/2020 y 316/2018.
- Ley 25.326 de Protección de los Datos Personales: sigue vigente; hay proyectos de reforma en debate.

Fuentes: [Allende & Brea](https://allende.com/privacidad-y-ciberseguridad/nuevo-listado-de-clausulas-abusivas-en-contratos-de-consumo-03-18-2026/), [Beccar Varela](https://beccarvarela.com/novedades/disposicion-n-954-2025-actualizacion-integral-de-la-normativa-sobre-contratacion-a-distancia-derecho-de-arrepentimiento-y-baja-de-servicios/), [Diario Judicial](https://www.diariojudicial.com/news-103126-proteccion-de-datos-personales-sigue-siendo-suficiente-la-ley-25326-en-2026). Son notas de estudios y medios, no el texto oficial: confirmar en el Boletín Oficial.

# Login redesign — Fase 5: responsive y accesibilidad

- Escritorio usa split screen de dos columnas; tablet estrecha mantiene prioridad al formulario y reduce el panel de marca.
- Móvil usa composición vertical y reduce los elementos ambientales.
- Labels siguen asociados a los campos, el control de visibilidad conserva nombre accesible, errores usan `role="alert"` y el envío deshabilita el botón mientras está pendiente.
- El selector existente conserva claro/oscuro/sistema y la preferencia persistida.
- Revisión manual en varios viewports, lector de pantalla, contraste medido y teclado en navegador: pendiente; no hay navegador de QA disponible en esta sesión.

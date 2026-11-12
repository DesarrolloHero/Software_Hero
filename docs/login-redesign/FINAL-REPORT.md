# Agencia Hero Studio — Rediseño de acceso

Se implementó una experiencia de acceso split screen con panel de marca tecnológico, formulario en claro/oscuro/sistema, campos accesibles, estado de carga, errores, y MFA presentado dentro de la misma identidad.

Se conservó la Server Action, validación, sesión, redirecciones y flujo MFA. El formulario ya no imprime credenciales demo precargadas. No se añadió recuperación ficticia.

## Mascota

Se integró la versión transparente del PNG proporcionada por el usuario en `public/images/agencia-hero-mascot-v2.png`. El archivo no se editó ni regeneró; CSS ajusta su tamaño y posición para el panel y pantallas pequeñas.

## Validación

- PASS — 29 suites y 119 pruebas, lint, TypeScript, Prettier y build Webpack con 33 rutas.
- La revisión visual manual en navegador sigue pendiente por ausencia de una herramienta de navegador en esta sesión.

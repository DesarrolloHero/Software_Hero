# Manual de usuario — HERO CONTROL

## Acceso local

Ejecuta `npm.cmd run dev` y abre `http://localhost:3000`.

Identidades disponibles únicamente para desarrollo:

| Correo                      | Contraseña     | Alcance                            |
| --------------------------- | -------------- | ---------------------------------- |
| `owner@agenciahero.test`    | `Owner123!`    | Todas las vistas demo              |
| `operator@agenciahero.test` | `Operator123!` | Consulta, edición demo e historial |
| `viewer@agenciahero.test`   | `Viewer123!`   | Consulta de dashboard e inventario |

## Navegación

- `/dashboard`: resumen de fundaciones y accesos disponibles.
- `/assets`: inventario demo de dominios, hosting, servidores y aplicaciones.
- `/deployments`: historial demo; no ejecuta despliegues.
- `/audit`: eventos demo de auditoría.
- `/users`: usuarios demo; requiere propietario.
- `/alerts`: alertas preliminares; no envía notificaciones.
- `/reports`: resumen demo; no exporta información.
- `/backups`: estado preliminar; no crea ni restaura respaldos.

Cerrar sesión invalida la cookie local y bloquea las rutas protegidas.

## Alcance actual

Los registros son fixtures de demostración. No contienen activos, credenciales ni datos institucionales reales. Antes de producción se deben conectar un proveedor de identidad aprobado, base de datos, RLS, auditoría persistente, MFA y gestor de secretos.

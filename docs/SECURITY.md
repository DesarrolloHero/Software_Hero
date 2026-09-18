# Seguridad — HERO CONTROL

## Principios

- Propiedad institucional de código, infraestructura, dominios, base de datos y documentación.
- Mínimo privilegio y autorización en servidor.
- MFA obligatorio antes de producción.
- Secretos fuera del repositorio y fuera de logs.
- Auditoría de acciones administrativas y peligrosas.
- Ninguna restricción de interfaz sustituye la autorización del backend o RLS.

## Controles obligatorios

- Supabase Auth o proveedor equivalente para identidad.
- RBAC con matriz de permisos revisada antes de implementar módulos.
- RLS de PostgreSQL donde corresponda, además de verificaciones en servidor.
- Gestor externo para credenciales de infraestructura.
- `.env.example` sin valores reales y archivos `.env*` excluidos del repositorio.
- Auditoría de inicio de sesión, cambios de permisos, lecturas de referencias sensibles, modificaciones y acciones destructivas.
- Prohibición de ejecutar cambios de DNS, reinicios o despliegues desde el MVP sin controles aprobados.

## Pendientes de seguridad

- Confirmar proveedor de secretos.
- Definir roles y permisos.
- Definir retención e integridad del log de auditoría.
- Definir política de backups y recuperación.
- Confirmar SSO, MFA y dominios de correo corporativo.

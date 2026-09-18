# Checklist de producción

La publicación requiere completar y aprobar cada punto. Una compilación correcta por sí sola no autoriza el despliegue.

## Gobierno y propiedad

- [ ] Repositorio, dominio, Vercel, base de datos y secretos pertenecen a Agencia Hero.
- [ ] Responsables y procedimiento de acceso están documentados.
- [ ] Variables de entorno se cargan en el proveedor, nunca en Git.

## Identidad y autorización

- [ ] Sustituir identidades demo por proveedor aprobado.
- [ ] Activar MFA y, si aplica, SSO corporativo.
- [ ] Persistir membresías y roles en base de datos.
- [ ] Configurar y probar RLS junto con verificaciones de servidor.
- [ ] Rotar `AUTH_SECRET` y eliminar el secreto local de desarrollo.

## Datos y operación

- [ ] Cargar inventario real validado por sus propietarios.
- [ ] Definir retención e integridad de auditoría.
- [ ] Definir alertas, RPO/RTO, backups y procedimiento de recuperación.
- [ ] Confirmar que DNS, reinicios y despliegues automáticos permanecen deshabilitados o tienen controles aprobados.

## Verificación final

- [ ] `npm ci` funciona desde un checkout limpio.
- [ ] `npm run lint` pasa.
- [ ] `npm run build` pasa.
- [ ] Se prueban los flujos críticos con cada rol.
- [ ] Se revisan logs sin secretos ni contraseñas.
- [ ] Agencia Hero confirma explícitamente la publicación.

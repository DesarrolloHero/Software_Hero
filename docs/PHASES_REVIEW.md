# Revisión local de fases

La aplicación se mantiene local hasta recibir confirmación explícita para publicar. Ninguna vista demo debe interpretarse como conexión con infraestructura real.

## Recorrido

1. Ejecutar `npm.cmd run dev`.
2. Iniciar sesión en `http://localhost:3000` con cualquiera de las tres identidades demo.
3. Revisar `/dashboard` y `/assets`.
4. Revisar `/deployments` y `/audit` con `owner` u `operator`.
5. Revisar `/users` y `/backups` con `owner`.
6. Revisar `/alerts` y `/reports` con `owner` u `operator`.
7. Confirmar que un `viewer` recibe `/forbidden` al abrir `/admin`, `/users` o `/backups` directamente.
8. Cerrar sesión y confirmar que todas las rutas protegidas redirigen al acceso.

## Límites pendientes

- Las identidades son locales y de demostración.
- Los activos, despliegues, eventos y alertas son fixtures en código.
- No se modifican DNS, servidores, hosting ni aplicaciones.
- No se envían notificaciones ni se generan exportaciones reales.
- No se ejecutan respaldos ni restauraciones.
- Faltan aprobación de stack, proveedor de Auth, base de datos, RLS, MFA, secretos y criterios de producción.

No se debe hacer `git push`, desplegar en Vercel ni conectar proveedores hasta que Agencia Hero revise este recorrido y lo confirme expresamente.

# Prueba manual de Fase 1

## Alcance

Esta implementación permite verificar localmente autenticación, sesiones y autorización por rol. Las identidades son demos en código y no deben usarse en staging ni producción. Antes de desplegar, se debe sustituir el adaptador local por Supabase Auth o el proveedor aprobado y mover los roles a persistencia con RLS.

## Inicio

```powershell
npm run dev
```

Abrir `http://localhost:3000`.

## Identidades demo

| Correo                      | Contraseña     | Rol          |
| --------------------------- | -------------- | ------------ |
| `owner@agenciahero.test`    | `Owner123!`    | Propietario  |
| `operator@agenciahero.test` | `Operator123!` | Operador     |
| `viewer@agenciahero.test`   | `Viewer123!`   | Solo lectura |

## Casos esperados

1. Iniciar sesión con cada identidad y confirmar que la sesión se mantiene al recargar.
2. Abrir `/phase-one-check` y comprobar el estado de cada permiso.
3. Como propietario, `/admin`, `/operations` y `/audit` deben permitir el acceso.
4. Como operador, `/operations` y `/audit` deben permitir el acceso; `/admin` debe redirigir a `/forbidden`.
5. Como viewer, las tres rutas anteriores deben redirigir a `/forbidden`.
6. Cerrar sesión y abrir directamente `/dashboard`; debe redirigir al formulario de acceso.
7. Probar una contraseña incorrecta; debe aparecer un error sin revelar si el correo existe.

La protección se comprueba dos veces: `proxy.ts` bloquea navegación sin cookie y `requireUser`/`requirePermission` valida la sesión y el permiso en servidor.

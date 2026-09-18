# Estado del proyecto — HERO CONTROL

Fecha de corte: 2026-09-17

## Estado general

- Fase actual: Fase 3 — Operación demo.
- Estado: módulos core y vistas operativas demo implementados para revisión local; persistencia, proveedores e integraciones reales siguen pendientes.
- Desarrolladores: Nicolás Corredor y Santiago Pineda.
- Código existente: fundación Next.js con sesión local de desarrollo, RBAC, dashboard, inventario, historial, auditoría y vistas operativas demo protegidas; todavía no hay base de datos ni integraciones.
- Validación disponible: `npm run lint` y `npm run build` pasan.

## Checklist maestro

### Fase 0 — Definición

- [ ] Requisitos funcionales y alcance por módulo.
- [ ] Inventario de activos actuales.
- [ ] Stack tecnológico revisado y aprobado formalmente.
- [ ] Modelo de datos y diagrama de entidades.
- [ ] Sistema de diseño y lineamientos de marca.

### Fase 1 — Fundaciones

- [ ] Repositorio institucional y reglas de GitHub; flujo local de ramas, commits y Pull Requests documentado en `docs/CONTRIBUTING.md`.
- [ ] Entornos de desarrollo, staging y producción.
- [ ] Base de datos y migraciones iniciales.
- [x] Autenticación, roles y permisos en modo local de validación.
- [ ] Sustituir autenticación local por proveedor aprobado y persistencia/RLS.
- [ ] Layout, navegación y componentes compartidos.

### Fase 2 — Módulos core

- [x] Dashboard central con métricas demo.
- [x] Inventario de activos en modo consulta demo.
- [x] Dominios, hosting, servidores y aplicaciones como tipos del inventario demo.
- [x] Despliegues e historial en modo registro demo.
- [x] Seguridad y auditoría en modo consulta demo.

### Fase 3 — Operación

- [x] Usuarios internos en modo demo.
- [x] Alertas y notificaciones en modo consulta preliminar.
- [x] Reportes en modo demo sin exportación.
- [x] Respaldos y recuperación como control preliminar sin proveedor.

### Fase 4 — Cierre

- [ ] Pruebas de flujos críticos.
- [x] CI de lint y build preparado; no incluye despliegue automático.
- [ ] Producción.
- [x] Manual de usuario y checklist de producción.
- [ ] Entrega institucional de accesos y propiedad.

## Bloqueos

- No se ha confirmado si la organización de GitHub, Vercel, Supabase y el proveedor de secretos ya pertenece a Agencia Hero.
- No se ha entregado inventario de dominios, hostings, servidores o aplicaciones.
- No se ha entregado manual de marca.
- Monorepo frente a aplicación única sigue pendiente de aprobación formal.

## Siguiente tarea única

Revisar manualmente todas las vistas demo y aprobar proveedor, base de datos, identidad, RLS, alertas, respaldos y criterios de aceptación antes de convertirlas en módulos persistentes o publicar.

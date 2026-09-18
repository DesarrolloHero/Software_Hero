# Estado del proyecto — HERO CONTROL

Fecha de corte: 2026-09-17

## Estado general

- Fase actual: Fase 2 — Módulos core.
- Estado: dashboard central e inventario de activos demo implementados; persistencia definitiva y datos institucionales siguen pendientes.
- Desarrolladores: Nicolás Corredor y Santiago Pineda.
- Código existente: fundación Next.js con sesión local de desarrollo, RBAC, dashboard e inventario demo protegidos; todavía no hay base de datos ni integraciones.
- Validación disponible: `npm run lint` y `npm run build` pasan.

## Checklist maestro

### Fase 0 — Definición

- [ ] Requisitos funcionales y alcance por módulo.
- [ ] Inventario de activos actuales.
- [ ] Stack tecnológico revisado y aprobado formalmente.
- [ ] Modelo de datos y diagrama de entidades.
- [ ] Sistema de diseño y lineamientos de marca.

### Fase 1 — Fundaciones

- [ ] Repositorio institucional, estructura y flujo de ramas.
- [ ] Entornos de desarrollo, staging y producción.
- [ ] Base de datos y migraciones iniciales.
- [x] Autenticación, roles y permisos en modo local de validación.
- [ ] Sustituir autenticación local por proveedor aprobado y persistencia/RLS.
- [ ] Layout, navegación y componentes compartidos.

### Fase 2 — Módulos core

- [x] Dashboard central con métricas demo.
- [x] Inventario de activos en modo consulta demo.
- [ ] Dominios.
- [ ] Hosting y servidores.
- [ ] Aplicaciones.
- [ ] Despliegues e historial.
- [ ] Seguridad y auditoría.

### Fase 3 — Operación

- [ ] Usuarios internos.
- [ ] Alertas y notificaciones.
- [ ] Reportes y exportación.
- [ ] Respaldos y recuperación.

### Fase 4 — Cierre

- [ ] Pruebas de flujos críticos.
- [ ] CI/CD.
- [ ] Producción.
- [ ] Documentación técnica y manual de usuario.
- [ ] Entrega institucional de accesos y propiedad.

## Bloqueos

- No se ha confirmado si la organización de GitHub, Vercel, Supabase y el proveedor de secretos ya pertenece a Agencia Hero.
- No se ha entregado inventario de dominios, hostings, servidores o aplicaciones.
- No se ha entregado manual de marca.
- Monorepo frente a aplicación única sigue pendiente de aprobación formal.

## Siguiente tarea única

Aprobar la estructura del repositorio y el stack provisional después de revisar `docs/ARCHITECTURE.md`.

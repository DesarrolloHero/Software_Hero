# Registro de decisiones — HERO CONTROL

## D-001 — Stack provisional

- Estado: pendiente de aprobación formal.
- Propuesta: Next.js, React, TypeScript estricto, PostgreSQL, Supabase Auth, Tailwind CSS, Zod, Drizzle, Vitest y Playwright.
- Motivo: cubre interfaz, backend, persistencia, validación y pruebas dentro del stack solicitado.
- Riesgo: introducir demasiadas herramientas antes de confirmar el plazo y las capacidades operativas.

## D-002 — Estructura del repositorio

- Estado: pendiente de aprobación.
- Opción A: monorepo con pnpm Workspaces y Turborepo, preparado para múltiples aplicaciones.
- Opción B: aplicación única Next.js con separación interna por dominios.
- Recomendación provisional: monorepo mínimo solo si se confirma que habrá más de una aplicación mantenida por el mismo repositorio durante el MVP; de lo contrario, aplicación única reduce riesgo y tiempo.

## D-003 — Autorización

- Estado: matriz inicial implementada para validación local; aprobación definitiva y persistencia siguen pendientes.
- Supabase Auth para identidad, middleware para protección de navegación, comprobaciones en servidor y RLS como defensa en profundidad.
- Matriz local: `owner` administra usuarios, activos, auditoría y acciones destructivas; `operator` consulta y edita activos y consulta auditoría; `viewer` solo consulta el dashboard y los activos.
- La identidad local de desarrollo no debe desplegarse a staging o producción.

## D-004 — Secretos

- Estado: aprobado como principio, proveedor pendiente.
- PostgreSQL almacenará referencias y metadatos, nunca contraseñas, tokens ni claves privadas en texto plano.

# Contribuir a HERO CONTROL

## Rama principal

`main` debe permanecer estable y protegida en GitHub. No se debe trabajar directamente sobre ella.

## Ramas de trabajo

Crear una rama desde `main` para cada tarea:

```bash
git switch main
git pull --ff-only origin main
git switch -c feature/nombre-corto
```

Convenciones:

- `feature/descripcion`: funcionalidad nueva.
- `fix/descripcion`: corrección de un defecto.
- `docs/descripcion`: documentación.
- `chore/descripcion`: mantenimiento o configuración.
- `test/descripcion`: pruebas.

Usar nombres cortos, en minúsculas y separados por guiones.

## Commits

Usar Conventional Commits:

```text
<tipo>(<alcance>): <descripción en imperativo>
```

Tipos permitidos:

- `feat`: funcionalidad.
- `fix`: corrección.
- `docs`: documentación.
- `test`: pruebas.
- `refactor`: cambio interno sin cambio funcional.
- `chore`: mantenimiento o configuración.
- `security`: corrección o endurecimiento de seguridad.

Ejemplos:

```text
feat(auth): add protected dashboard route
fix(inventory): reject invalid asset status
docs(architecture): record database decision
```

No incluir contraseñas, tokens, claves privadas, datos reales de infraestructura ni información sensible en commits, mensajes o Pull Requests.

## Pull Requests

Cada cambio debe entrar mediante Pull Request hacia `main`.

El Pull Request debe incluir:

- Objetivo y alcance del cambio.
- Decisiones relevantes y riesgos conocidos.
- Pruebas ejecutadas y resultado.
- Capturas para cambios visuales.
- Migraciones, variables de entorno o pasos operativos requeridos.
- Confirmación de que no contiene secretos.

Antes de solicitar revisión:

```bash
npm ci
npm run lint
npm run build
git status
```

La revisión debe comprobar autorización en servidor, validación de datos, auditoría de acciones sensibles, compatibilidad con migraciones y ausencia de credenciales. Los cambios que afecten autenticación, permisos, secretos, base de datos o producción requieren revisión explícita del responsable técnico.

## Integración

- Mantener los Pull Requests pequeños y enfocados.
- Resolver conflictos actualizando la rama de trabajo desde `main`; no reescribir `main`.
- Usar merge de Pull Request según la política configurada en GitHub.
- El despliegue de producción solo puede ejecutarse desde `main` después de completar el checklist de producción.

## Estado actual

Este flujo documenta el proceso local. La protección de `main`, los revisores obligatorios y las reglas de GitHub deben configurarse en la organización institucional de Agencia Hero cuando se confirme su propiedad.

# Prueba manual inicial de Fase 2

## Inicio

```powershell
npm.cmd run dev
```

Abre `http://localhost:3000` e inicia sesión con cualquier usuario demo.

## Casos de prueba

1. En `/dashboard`, verifica las métricas de inventario: 4 activos, 1 operativo y 3 por revisar.
2. Abre **Abrir inventario** y confirma que navega a `/assets`.
3. Comprueba que `owner`, `operator` y `viewer` pueden consultar `/assets` porque tienen `view_assets`.
4. Verifica que la tabla muestra activo, tipo, proveedor, entorno, estado y última verificación.
5. Confirma que la etiqueta `DATOS DEMO` permanece visible: estos registros no son activos reales de Agencia Hero.
6. Cierra sesión y abre directamente `http://localhost:3000/assets`; debe redirigir al acceso.

Todavía no se crean, editan ni eliminan activos. Esas acciones requieren base de datos, criterios de aceptación y permisos definitivos aprobados.

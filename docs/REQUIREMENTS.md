# Requisitos iniciales — HERO CONTROL

## Estado

Este documento separa el alcance previsto de los requisitos aprobados. Los módulos no deben implementarse hasta definir sus criterios de aceptación y permisos.

## Objetivo

Plataforma web privada para centralizar el inventario y la gestión controlada de la infraestructura digital de Agencia Hero.

## Alcance previsto del MVP

- Dashboard de estado de activos.
- Registro manual de dominios, hosting, servidores y aplicaciones existentes.
- Registro de despliegues e historial, sin ejecutarlos desde la plataforma inicialmente.
- Registro de certificados y vencimientos.
- Referencias a secretos almacenados en un gestor externo.
- Usuarios, roles, permisos y auditoría.

## Fuera del MVP inicial

- Reescritura o migración de sitios existentes.
- Cambios automáticos de DNS.
- Reinicios de servidores.
- Despliegues automáticos.
- Integraciones con APIs de proveedores antes de validar permisos y criterios de aceptación.

## Requisitos por confirmar

- Proveedores concretos y APIs requeridas.
- Roles definitivos y matriz de permisos.
- Eventos que generan alertas.
- Retención y exportación de auditoría.
- RPO/RTO de respaldos.
- Requisitos corporativos de SSO y MFA.
- Criterios de disponibilidad y monitoreo.

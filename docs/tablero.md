# Tablero Kanban: Sistema de negocio

Actualizado: 21/12/2026

## Reglas

- Una sola tarjeta en curso (WIP = 1).
- Las tarjetas de Pendiente se toman en orden, de arriba hacia abajo.
- Definición de Hecho: tests en verde, probado en un celular y DER actualizado.

## En curso

- [ ] Crear el proyecto en Supabase, con usuarios y roles

## Probando

- [ ] Modelo de datos de ventas (sql/): probado en PostgreSQL local, falta ejecutarlo en Supabase
- [ ] Calculadora con diseño G: falta probarla en un celular y cargar los datos reales (condición ante ARCA, alícuotas, márgenes, traslado)

## Pendiente

- [ ] Abrir turno
- [ ] Registrar venta (uno o más medios de pago)
- [ ] Anular venta
- [ ] Registrar salida de caja
- [ ] Cerrar turno y arqueo por medio de pago (solo con conexión)
- [ ] Cola local de ventas sin conexión (id UUID generado en el celular)
- [ ] Convertir la app en PWA
- [ ] Resumen del día
- [ ] Dimensionar UPS para la antena y el router

## Hecho

- [x] Estructura modular del proyecto (css, js, tests)

## Postergado

- [ ] Inicializar Git

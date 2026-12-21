# Tablero Kanban: Sistema de negocio

Actualizado: 21/12/2026

## Reglas

- Una sola tarjeta en curso (WIP = 1).
- Las tarjetas de Pendiente se toman en orden, de arriba hacia abajo.
- Definición de Hecho: tests en verde, probado en un celular y DER actualizado.

## En curso

- (nada)

## Probando

- [ ] Categorías de productos y venta por gramos (fiambres, pan)
- [ ] Vista compacta en compu y paneles de alta, precio y carga
- [ ] Marca por producto
- [ ] Vista compacta en compu y paneles de alta, precio y carga
- [ ] Marca por producto
- [ ] Datos de prueba cargados (borrar antes de usar en serio: sql/borrar_datos_prueba.sql)
- [ ] Pantalla de Inicio y navegación nueva (barra inferior y menú lateral)
- [ ] Anular venta del turno (pide motivo y devuelve el stock)
- [ ] Venta por producto, con stock que se descuenta solo
- [ ] Stock: alta y edición de productos, carga de mercadería y aviso de stock bajo
- [ ] Panel de ventas (hoy, 7 y 30 días)
- [ ] Iniciar sesión y abrir turno: falta probarlo en un celular
- [ ] Diseño claro, con disposición distinta para compu y celular
- [ ] Calculadora: falta probarla en un celular y cargar los datos reales

## Pendiente

- [ ] Alta de empleados en Supabase
- [ ] Registrar salida de caja
- [ ] Cerrar turno y arqueo por medio de pago (solo con conexión)
- [ ] Cola local de ventas sin conexión (id UUID generado en el celular)
- [ ] Convertir la app en PWA
- [ ] Dimensionar UPS para la antena y el router
- [ ] Lector de código de barras con la cámara (desactivado)
- [ ] Vincular la calculadora con el precio de cada producto

## Hecho

- [x] Alta del usuario dueño
- [x] Repositorio en GitHub
- [x] Proyecto en Supabase con el esquema de ventas y políticas por rol
- [x] Estructura modular del proyecto (css, js, tests)

## Postergado

- (nada)

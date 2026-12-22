# Tablero Kanban: Sistema de negocio

Actualizado: 22/12/2026

## Reglas

- Una sola tarjeta en curso (WIP = 1).
- Las tarjetas de Pendiente se toman en orden, de arriba hacia abajo.
- Definición de Hecho: tests en verde, probado en un celular y DER actualizado.

## En curso

- (nada)

## Probando

- [ ] Actualizar precios en bloque (categoría, marca o proveedor, con redondeo)
- [ ] Historial de cierres y arqueos
- [ ] Fiado: clientes, deudas y cobros
- [ ] Pedido a proveedores por WhatsApp y aviso de vencimientos
- [ ] Pantalla de venta nueva (lista única, categorías con color, barra de total)
- [ ] Ventas sin conexión (cola en el dispositivo)
- [ ] App instalable (PWA): solo funciona publicada con https
- [ ] Lector de código de barras con la cámara (Chrome en Android, con https)
- [ ] Cierre automático del turno olvidado a las 00:00 (sin arqueo)
- [ ] Registrar salida de caja (solo dueño)
- [ ] Cerrar turno y arqueo por medio de pago (solo con conexión)
- [ ] Categorías de productos y venta por gramos (fiambres, pan)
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
- [ ] Dimensionar UPS para la antena y el router
- [ ] Vincular la calculadora con el precio de cada producto
- [ ] Publicar la app con https (GitHub Pages o Netlify)
- [ ] Catálogo público con pedidos por WhatsApp (a confirmar)

## Hecho

- [x] Alta del usuario dueño
- [x] Repositorio en GitHub
- [x] Proyecto en Supabase con el esquema de ventas y políticas por rol
- [x] Estructura modular del proyecto (css, js, tests)

## Postergado

- (nada)

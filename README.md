# Sistema de negocio

Abrí `index.html` con doble clic. No necesita servidor ni instalación.

## Carpetas

- `css/`: estilos (base, componentes, calculadora, ventas, inicio)
- `js/config/`: módulos activos y valores iniciales
- `js/core/`: cálculo y formato
- `js/datos/`: guardado en el navegador y conexión con Supabase
- `sql/`: esquema, funciones y políticas de la base
- `js/ui/`: una pantalla por archivo
- `js/app.js`: eventos y arranque
- `tests/`: pruebas del cálculo (`node --test`)

Se usan scripts clásicos y no módulos ES para que funcione al abrir el archivo directamente. El orden de los `<script>` en `index.html` importa.

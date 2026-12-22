# Sistema de negocio

Abrí `index.html` con doble clic. No necesita servidor ni instalación.

Instalarla en el celular (`manifest.webmanifest`, `sw.js`) y usar la cámara como lector requiere publicarla con https. Al agregar un archivo nuevo, sumalo a la lista de `sw.js`.

La base se arma ejecutando los archivos de `sql/` en orden numérico.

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

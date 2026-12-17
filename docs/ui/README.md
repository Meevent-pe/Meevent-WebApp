# Diseño de interfaz

- `src/app/globals.css` y el layout raíz aportan estilos base y fuentes. Reusa `src/shared/components/ui/` para botones, formularios, modales y navegación.
- El sitio público comparte `AttendeeHeader` y `AttendeeFooter` en `src/shared/components/attendee/`. El layout del panel usa `organizer-panel-shell.tsx`. Conserva los patrones de cabecera, formularios, avisos y acciones de cada superficie.
- Los formularios presentan etiquetas, mensajes de error y un estado pendiente. Revisa foco, cierre por teclado y devolución de foco en diálogos. Mantén visible la acción principal sin cubrir navegación, contenido o controles de consentimiento.
- Comprueba una pantalla estrecha como 320 px, un móvil actual como 390 px, el cambio de columnas y un escritorio ancho. Usa títulos largos, campos con errores y listas vacías. Revisa contraste, texto ampliado, desplazamiento horizontal y movimiento reducido si hay animaciones.
- Para vistas públicas revisa título, semántica, encabezados, texto alternativo y comportamiento de imágenes. Para datos privados evita previsualizaciones sociales y cachés compartidas. [SEO y medición](../public-site.md)

# Flujos y consumo de API

Esta guía se reorganizó en [Rutas y vistas](rutas/README.md), [Recorridos](recorridos/README.md), [Integraciones](integraciones/README.md) y [Calidad](calidad/README.md). El [índice de WebApp](README.md) reúne los documentos actuales.

## Catálogo de demostración

Para probar la portada con los datos sintéticos del catálogo, ejecuta `$env:MEEVENT_CATALOG_DEMO = '1'` en la terminal que arranca `node tests/fixtures/workflow-api.mjs`. Configura la WebApp de prueba con `API_URL=http://127.0.0.1:38431/api/v1` y ábrela en su puerto local. El catálogo habitual usa la API de su entorno. Para pruebas HTTP sigue la guía de [Calidad](calidad/README.md).

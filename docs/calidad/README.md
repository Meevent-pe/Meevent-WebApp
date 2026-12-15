# Calidad y verificación

Desde la raíz, con las dependencias instaladas:

```powershell
pnpm lint
pnpm exec next typegen
pnpm exec tsc --noEmit
$contracts = (Get-ChildItem tests/*-contracts.test.mjs).FullName
node --experimental-strip-types --test $contracts
```

Las suites de contratos cubren auth, catálogo, checkout, recorridos y panel. Ejecuta `pnpm build` para verificar compilación, rutas y configuración. Las pruebas HTTP requieren un frontend local junto a la API de fixtures, con `WORKFLOW_PREVIEW_URL` apuntando al origen de esa instancia. Sin la URL, se omiten.

1. En una terminal ejecuta `node tests/fixtures/workflow-api.mjs`. El fixture escucha en `http://127.0.0.1:38431/api/v1`.
2. En otra terminal arranca la WebApp para la prueba indicando `$env:API_URL = 'http://127.0.0.1:38431/api/v1'` antes de construir o arrancar. Usa el puerto de pruebas y los flags de checkout que requiera el escenario, sin credenciales de producción.
3. En la terminal de pruebas define `$env:WORKFLOW_PREVIEW_URL` con el origen local. Ejecuta `node --test` con los archivos `tests/*-http.test.mjs` que correspondan. En PowerShell puedes usar `$suites = (Get-ChildItem tests/*-http.test.mjs).FullName` y luego `node --test $suites`.
4. Para un cambio visual comprueba la vista en navegador, estados y anchos definidos en [Diseño de interfaz](../ui/README.md). Si cambia un contrato, añade una comprobación con la API correspondiente y registra el entorno probado.

El fixture sirve datos sintéticos. Una compilación o una prueba con fixture acredita la WebApp en ese escenario. Registra por separado las verificaciones con base aislada y proveedores reales.

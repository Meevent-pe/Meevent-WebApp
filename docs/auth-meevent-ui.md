# Frontend de autenticación Meevent

Rama `feat/auth-meevent-ui`, dependiente de `feat/auth-mvp-functional-preview`. Integrar la adaptación de contratos antes de esta rama; no incluye cambios del backend.

## Referencia visual

Se reutiliza lo que ya existe en el repositorio: Inter, el coral `#f23f5c`, el logo vectorial Meevent, la fotografía de la landing (`foto-hero-2_1.png`), controles compartidos y botones redondeados oscuros. No se han recibido maquetas Figma específicas de autenticación: las pantallas nuevas siguen esta identidad existente, sin afirmar una reproducción exacta de diseños externos.

El layout de acceso usa una columna editorial con fotografía en escritorio y un formulario blanco; en móvil se oculta la columna editorial y se conserva el contenido necesario. Los estilos de campos se limitan a `.meevent-account-ui`, sin cambiar los inputs de eventos ni las secciones de marketing. El tono `meevent-ink` conserva la familia coral con mayor contraste para enlaces y textos pequeños.

## Pantallas implementadas

- Login, registro, recuperación, cambio desde enlace, verificación y reenvío comparten el layout Meevent.
- Registro con tarjetas de selección asistente/organizador, errores junto a los campos, contraseñas visibles bajo demanda y consentimientos separados. Registro Google explícito disponible tras marcar las aceptaciones.
- Tras registro local se presenta una pantalla para revisar correo con reenvío independiente; no se reutiliza la respuesta del reenvío como confirmación de creación de cuenta.
- Mi cuenta muestra los métodos habilitados, formularios de contraseña/vinculación Google y cierre de sesiones. La acción de cerrar todas solicita confirmación dentro de la interfaz.
- Confirmación Google temporal en memoria; se descarta tras enviar y se limpia a los 5 minutos. El backend sigue verificando identidad, antigüedad del token y vinculación.
- Activación de organizador explica las etapas y conserva cuenta, credenciales y funciones de asistente.
- Perfil de organizador separa organización e identidad/contacto, traduce campos pendientes y muestra el estado real de completitud. No presenta datos declarados como identidad verificada.
- La landing mantiene su estructura de marketing y agrega un acceso `Ingresar / Mi cuenta` en el encabezado y la navegación flotante. Un asistente puede entrar a configuración y activar organizador sin conocer rutas de diagnóstico.

## Accesibilidad y errores

Labels asociados por id, fieldsets para elecciones, radios navegables por teclado, estado `aria-invalid` y descripción del error vinculada al input. Las contraseñas usan `aria-pressed` en el botón de visibilidad. Los mensajes generales conservan `alert`/`status` y el código de seguimiento cuando existe.

Los formularios deshabilitan controles durante envíos; Google evita callbacks concurrentes y se bloquea con `inert` mientras otra acción está pendiente. Los fallos de comunicación se muestran sin éxito falso. El backend continúa siendo la autoridad y no se han modificado endpoints ni políticas de credenciales.

## Verificación

- 14 pruebas de contratos existentes pasando; TypeScript y build de producción correctos.
- Lint sin errores; advertencia preexistente del worker MSW, que no se modifica en esta rama.
- Navegador: layout de login en escritorio; selección de organizador y errores de registro vacío; errores de login/recuperación vacíos. Las interacciones de validación no crean cuentas ni envían correo.
- Vista móvil de 390 px: registro y recuperación sin desbordamiento horizontal. Login revisado también en viewport estrecho; campos de aproximadamente 48 px de alto y botón Google que recalcula su ancho mediante `ResizeObserver` al cambiar de tamaño.
- Correo real, login Google real, acciones de credenciales y pantallas protegidas con usuario real siguen pendientes de prueba integrada. No se alteraron cuentas durante la revisión.

## Pendiente antes de lanzamiento público

Publicar los documentos legales definitivos y validar la versión de cada aceptación. Se mantiene un aviso honesto en registro/activación: el diseño no convierte un texto pendiente en un documento legal aprobado.

Probar los escenarios del [flujo funcional](auth-mvp-functional-preview.md) con correo y Google reales. Esta entrega completa la interfaz de autenticación y cuenta; no implementa toda la compra de entradas ni los demás módulos del producto.

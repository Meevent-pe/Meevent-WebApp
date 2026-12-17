# Recorridos de la WebApp

El [mapa de rutas](../rutas/README.md) ubica las páginas y sus permisos de entrada. Los recorridos describen la presentación y las decisiones del usuario. La [guía de integraciones](../integraciones/README.md) identifica los módulos y las dependencias de API.

## Descubrir, inscribirse y pagar

- La portada comparte filtros con la URL y muestra destacados, próximos eventos y categorías. Conserva el estado vacío cuando la consulta devuelve cero resultados y muestra un aviso si la consulta falla.
- La ficha pública muestra disponibilidad, fecha, ubicación y enlaces para compartir. Si el evento está pausado, cancelado o requiere acceso, la interfaz representa el estado devuelto por la API.
- La inscripción conserva las entradas seleccionadas, recoge los datos del comprador y muestra las preguntas publicadas. Turnstile protege el envío. Cuando la reserva se crea, la interfaz navega al pago o al resultado según el estado.
- Pago y resultado leen la misma orden con el acceso guardado. El formulario Izipay se muestra cuando el entorno y el estado lo permiten. La verificación de orden por correo permite inspeccionar el enlace y confirmar en un paso separado. [Integración de pagos](../izipay-checkout.md)

## Iniciar sesión, gestionar la cuenta y usar las entradas

- El registro deriva el rol del destino. Desde la ruta general crea una cuenta de asistente. Los accesos de organizador y los enlaces entre variantes llevan el destino correspondiente. La pantalla carga las versiones legales y pide las aceptaciones aplicables. Si la carga falla, informa que el registro no está disponible.
- Login, registro, reenvío y recuperación presentan mensajes de conexión, verificación y validación. Los enlaces de correo llegan a una vista con referencia opaca. Ajustes presenta los métodos habilitados y sus acciones de confirmación.
- Mis entradas agrupa por evento y pedido. Ofrece QR, acceso a la ficha y ayuda por pedido. Ayuda y devoluciones muestra las entradas elegibles, el historial y el contacto. El identificador de una orden se valida con la API.
- Los asistentes que colaboran en puerta ven sus asignaciones en Cuenta → Ingreso. Solo pueden abrir un escáner de un evento asignado.

## Operar como organizador

- Activación permite habilitar el perfil. Resumen prioriza agenda, pendientes, ventas e ingreso. Perfil muestra revisión e identidad y Ajustes concentra los métodos de acceso.
- Mis eventos permite filtrar y paginar. Crear evento inicia un borrador. La gestión del evento agrupa datos, entradas, formulario, visibilidad, revisión y cambios. Las secciones que fallan deben conservar su estado de error y evitar presentar datos vacíos como guardados.
- Vista previa usa el mismo documento público dentro del selector de dispositivos. Invitaciones concentra el acceso por enlace. Pedidos presenta las compras y sus detalles. Ventas externas permite operar los canales asistido y de puerta.
- Ingreso incluye la lista de puerta, personal, historial de entradas y escaneo. Resultados reúne métricas y datos de abono. El panel distingue resultados vacíos de fallos de carga y ofrece descargas cuando corresponde.

## Ayuda, legal y preferencias

- Centro de ayuda agrupa preguntas filtrables y acceso a contacto. Las páginas legales renderizan los documentos versionados. El footer expone preferencias de cookies y soporte.
- El Libro de Reclamaciones está disponible por URL directa. El formulario aparece cuando la API devuelve un proveedor habilitado y ofrece la constancia al confirmar el registro. Cuando la configuración falta o la API falla, la página muestra el contacto de soporte. El enlace del footer está retirado durante esta etapa.

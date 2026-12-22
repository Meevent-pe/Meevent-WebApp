# Recorridos de la WebApp

El [mapa de rutas](../rutas/README.md) ubica las páginas y sus permisos de entrada. Los recorridos describen la presentación y las decisiones del usuario. La [guía de integraciones](../integraciones/README.md) identifica los módulos y las dependencias de API.

## Descubrir, inscribirse y pagar

- La portada comparte filtros con la URL y muestra destacados, próximos eventos y categorías. El carrusel superior muestra hasta cinco portadas rectangulares. Si hay menos de cinco eventos destacados con entradas disponibles, incluye el banner propio de Meevent para crear un evento, con el destino correspondiente a la sesión. Las tarjetas priorizan la portada cuadrada y usan la panorámica como respaldo.
- La portada y el menú Descubrir priorizan Música, Arte y cultura, Deportes, Gastronomía, Talleres y educación, Negocios y tecnología y Comunidad. Otros permite explorar las categorías restantes con su filtro individual. El selector de búsqueda conserva esas categorías bajo el mismo grupo.
- Próximos eventos usa páginas horizontales de cinco columnas y hasta dos filas en escritorio, tres columnas en tablet y dos columnas en móvil. Los carruseles de categorías tienen una fila y hasta tres columnas. Las tarjetas conservan sus dimensiones en páginas parciales y el espacio restante queda libre. El banner vuelve al inicio avanzando hacia una copia de la primera portada.
- La ficha pública muestra disponibilidad, fecha, ubicación y enlaces para compartir. Durante una actualización esencial presenta un aviso de ventas pausadas con acceso a Mis entradas y al catálogo. Los otros eventos sugeridos son públicos y la ficha oculta la información que se está revisando.
- En móvil, Más información es la pestaña inicial y Elegir entradas lleva a la pestaña Entradas. La fecha y la ubicación se concentran en Más información.
- La inscripción conserva las entradas seleccionadas, recoge los datos del comprador y muestra las preguntas publicadas en un único paso. Turnstile protege el envío y solo aparece si requiere interacción. Cuando la reserva se crea, la interfaz navega al pago o al resultado según el estado.
- Para eventos de 18 años o más, las tarjetas del catálogo, la ficha y la inscripción muestran la restricción. El comprador acepta la declaración de edad antes de confirmar la reserva web. El organizador controla el acceso por edad en puerta.
- Pago y resultado leen la misma orden con el acceso guardado o la sesión del titular. Mis entradas permite continuar las reservas de pago vigentes. El formulario Izipay se muestra cuando el entorno y el estado lo permiten. La verificación de orden por correo permite inspeccionar el enlace y confirmar en un paso separado. [Integración de pagos](../izipay-checkout.md)

## Crear o continuar un evento

- En Datos del evento, el organizador elige el público debajo de la descripción. Desde la primera publicación puede consultar esa selección en el editor.
- La portada panorámica se usa en la ficha. La imagen cuadrada es opcional y tiene su propio recorte 1:1. Las portadas se muestran juntas debajo de los datos principales cuando hay espacio. Las tarjetas del catálogo usan la imagen cuadrada si existe y la panorámica como respaldo.
- El recortador genera 1600 × 800 px o 1200 × 1200 px y acepta fuentes de menor resolución. El usuario recibe un aviso de posible pérdida de nitidez. Los formatos, peso y protección de decodificación siguen controlados.
- El organizador elige la categoría en Datos del evento. Los borradores de la WebApp empiezan públicos y deben elegir una categoría para avanzar a publicación. Las propuestas posteriores permiten revisar el nuevo valor.
- Un tipo de entrada nuevo tiene máximo acumulado por persona 0 (sin límite acumulado). La compra web conserva el máximo de 10 por pedido.

## Iniciar sesión, gestionar la cuenta y usar las entradas

- El registro deriva el rol del destino. Desde la ruta general crea una cuenta de asistente. Los accesos de organizador y los enlaces entre variantes llevan el destino correspondiente. La pantalla carga las versiones legales y pide las aceptaciones aplicables. Si la carga falla, informa que el registro no está disponible.
- El registro por correo abre un modal con el aviso de verificación y el reenvío. Los enlaces llegan a una vista con referencia opaca. La confirmación se conserva durante el render posterior al consumo del token. Login, recuperación y ajustes usan los mensajes y acciones de su flujo.
- La recuperación de contraseña usa el carrusel de acceso en escritorio. La misma ruta muestra el formulario y la confirmación genérica con reenvío sujeto al tiempo de espera.
- Mis entradas agrupa por evento y pedido. Ofrece QR, acceso a la ficha y ayuda por pedido. Ayuda y devoluciones muestra las entradas elegibles, el historial y el contacto. El identificador de una orden se valida con la API.
- El historial distingue devoluciones de entradas y del saldo del pedido. Una devolución monetaria confirmada muestra la fecha, el importe y acceso a soporte si el dinero todavía no se refleja.
- Los asistentes que colaboran en puerta ven sus asignaciones en Cuenta → Ingreso. Solo pueden abrir un escáner de un evento asignado.

## Operar como organizador

- Pedidos muestra si hay devoluciones pendientes o parciales confirmadas. El detalle de cada pedido incluye importes, cantidad de entradas devueltas y fechas. Ingreso conserva la condición de validez de las entradas; la gestión monetaria corresponde a Meevent.

- Activación permite habilitar el perfil. Resumen prioriza agenda, pendientes, ventas e ingreso. Perfil muestra revisión e identidad y Ajustes concentra los métodos de acceso.
- Mis eventos permite filtrar y paginar. Crear evento inicia un borrador. La gestión del evento agrupa datos, entradas, formulario, visibilidad, revisión y cambios. Las secciones que fallan deben conservar su estado de error y evitar presentar datos vacíos como guardados.
- En un evento publicado, el resumen muestra sus portadas y los datos vigentes. Las propuestas abiertas e históricas comparan los campos modificados de sus instantáneas, agrupando el recinto, dirección y departamento como ubicación. La visibilidad queda bloqueada durante una propuesta pendiente o una pausa por actualización.
- Vista previa usa el mismo documento público dentro del selector de dispositivos. Invitaciones concentra el acceso por enlace. Pedidos presenta las compras y sus detalles. Ventas externas permite operar los canales asistido y de puerta.
- Ingreso incluye la lista de puerta, personal, historial de entradas y escaneo. Resultados reúne métricas y datos de abono. El panel distingue resultados vacíos de fallos de carga y ofrece descargas cuando corresponde.

## Ayuda, legal y preferencias

- Centro de ayuda agrupa preguntas filtrables y acceso a contacto. Las páginas legales renderizan los documentos versionados. El footer expone preferencias de cookies y soporte.
- El Libro de Reclamaciones está disponible por URL directa. El formulario aparece cuando la API devuelve un proveedor habilitado y ofrece la constancia al confirmar el registro. Cuando la configuración falta o la API falla, la página muestra el contacto de soporte. El enlace del footer está retirado durante esta etapa.

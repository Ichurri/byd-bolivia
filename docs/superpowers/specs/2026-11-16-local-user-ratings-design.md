# Valoraciones locales de usuarios por vehículo

## Objetivo

Añadir al showroom de BYD Bolivia una sección donde cada visitante pueda valorar un modelo con una puntuación de una a cinco estrellas. La aplicación mostrará la colección local de opiniones y estadísticas agregadas sin backend, base de datos ni transmisión de información.

## Alcance

La funcionalidad incluirá:

- un formulario para registrar nombre, modelo BYD, puntuación y comentario opcional;
- un resumen con promedio general, cantidad total y distribución por puntuación;
- una lista de opiniones ordenada desde la más reciente;
- persistencia local versionada;
- actualización inmediata de la interfaz después de guardar;
- integración con el control existente para eliminar los datos de la demostración;
- estados accesibles de validación, éxito, error y colección vacía.

No se añadirán autenticación, sincronización entre dispositivos, moderación, edición, backend, base de datos ni testimonios ficticios.

## Ubicación y composición visual

La nueva sección, titulada **Opiniones de conductores**, aparecerá después de las secciones comerciales y antes del formulario de contacto. Seguirá la opción visual A aprobada:

1. En la parte superior, un panel de resumen y un panel de captura compartirán una composición de dos columnas.
2. El resumen mostrará promedio, total y barras de distribución de cinco a una estrella.
3. El formulario mostrará un selector de estrellas prominente y controles consistentes con los formularios existentes.
4. Las opiniones aparecerán debajo en tarjetas compactas y adaptables.
5. En pantallas pequeñas, todos los bloques se apilarán en una sola columna.

La sección reutilizará las variables, radios, espaciado y tratamientos de color de `src/styles.css`. El selector de estrellas deberá tener estados visibles de selección, foco y hover, y respetará `prefers-reduced-motion`.

## Modelo de datos

Cada registro tendrá la forma:

```js
{
  id: string,
  name: string,
  vehicleId: string,
  rating: number,
  comment: string,
  createdAt: string
}
```

Reglas:

- `name`: texto obligatorio, normalizado y no vacío;
- `vehicleId`: identificador existente en el catálogo canónico;
- `rating`: entero entre 1 y 5;
- `comment`: texto opcional normalizado;
- `id`: UUID generado al guardar;
- `createdAt`: fecha ISO generada al guardar.

Los registros se almacenarán como un arreglo JSON bajo `byd-demo:ratings:v1`. La versión en la clave permite cambiar el formato en el futuro sin interpretar datos incompatibles.

## Arquitectura

### Persistencia

`src/lib/storage.js` incorporará operaciones pequeñas y comprobables para leer y guardar valoraciones. La lectura tratará una clave ausente como una colección vacía. Un contenido corrupto o una API de almacenamiento no disponible producirán un error controlado que la interfaz pueda presentar sin perder los valores introducidos.

`clearDemoData` incluirá la nueva clave para que el usuario pueda borrar solicitudes y valoraciones desde el mismo control de privacidad.

### Cálculos

Un módulo puro calculará:

- total de registros;
- promedio con precisión numérica completa, redondeado solo al mostrar;
- recuento de cada puntuación de 1 a 5;
- porcentaje de cada puntuación, usando cero cuando no existan registros.

Mantener estos cálculos fuera de los componentes evitará duplicación y facilitará las pruebas.

### Interfaz

La sección principal será responsable de cargar la colección, coordinar el guardado y mantener el estado visible. Sus piezas tendrán límites claros:

- `RatingSummary`: presenta promedio, total y distribución;
- `RatingForm`: captura y valida los datos;
- `StarRating`: selector accesible de una a cinco estrellas;
- `ReviewList`: resuelve el estado vacío y presenta registros ordenados;
- `UserRatings`: compone las piezas y coordina persistencia y estado.

`App.jsx` insertará `UserRatings` y le proporcionará el catálogo de vehículos. La persistencia seguirá inyectable para que las pruebas no dependan del almacenamiento real del navegador.

## Flujo de datos

1. Al montar la sección, se leen las valoraciones locales.
2. La colección alimenta el resumen y la lista.
3. El usuario completa nombre, modelo, estrellas y comentario opcional.
4. La validación bloquea valores incompletos o inválidos y enfoca el primer error relevante.
5. Al guardar, la capa de persistencia añade `id` y `createdAt`.
6. El nuevo registro se incorpora al estado y la vista se actualiza sin recargar.
7. El formulario se limpia y anuncia el resultado mediante una región de estado accesible.

## Accesibilidad

- El selector de estrellas se implementará como un grupo de controles con etiquetas explícitas de una a cinco estrellas, operable con teclado y anunciado correctamente por lectores de pantalla.
- Los errores se asociarán con sus campos mediante atributos ARIA.
- Los mensajes de éxito y error usarán regiones vivas con prioridad apropiada.
- Las barras de distribución incluirán texto equivalente y no dependerán únicamente del color.
- El contraste y los objetivos táctiles seguirán los patrones ya presentes en el proyecto.

## Manejo de errores y privacidad

Si la lectura inicial falla, la sección mostrará un aviso y mantendrá disponible el contenido ya representable. Si el guardado falla, conservará todos los valores del formulario para que el usuario pueda reintentar. Ningún dato se enviará por red.

El texto de privacidad y el README indicarán la nueva clave local. El borrado desde el pie de página eliminará también `byd-demo:ratings:v1`.

## Estrategia de pruebas

La implementación seguirá ciclos de prueba primero:

1. persistencia: lectura vacía, guardado sellado, anexado y datos corruptos;
2. agregación: colección vacía, promedio y distribución;
3. selector: opciones de una a cinco, teclado y estado seleccionado;
4. formulario: validación, error de persistencia y guardado correcto;
5. sección: carga inicial, actualización reactiva, orden y estado vacío;
6. privacidad: eliminación de la nueva colección junto con las existentes;
7. integración: presencia de la sección y nombres accesibles principales.

La aceptación final requerirá la suite completa de Vitest y una compilación de producción exitosas.

## Criterios de aceptación

- Un visitante puede guardar una valoración válida de uno a cinco para cualquier modelo del catálogo.
- La valoración persiste al recargar el navegador en el mismo dispositivo.
- El promedio, total y distribución cambian inmediatamente después del guardado.
- Las opiniones se muestran de la más reciente a la más antigua.
- La colección vacía tiene un mensaje claro y no muestra estadísticas engañosas.
- Un fallo de almacenamiento no borra los datos introducidos.
- El control de privacidad elimina también todas las valoraciones.
- La experiencia funciona con teclado y lector de pantalla.
- No hay comunicaciones de red ni testimonios precargados.

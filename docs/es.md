# Canary

Cámaras Canary: movimiento, modos de vigilancia, sensores de aire y temperatura. La integración usa la nube de Canary (sin acceso local): necesita conexión a Internet y tu cuenta de Canary.

## Instalación

1. En Gladys, abre **Integraciones** y luego la tienda de integraciones externas.
2. Busca **Canary** y haz clic en **Instalar**.
3. Espera a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abre la pestaña **Configuración** e introduce el correo y la contraseña de tu cuenta de Canary (solo se envían a Canary). El botón **Probar la cuenta de Canary** los comprueba. El intervalo de actualización (60 s por defecto, 30 s como mínimo) es la frecuencia de lectura de Canary y, por tanto, el ritmo de detección del movimiento.

## Uso

Abre la pestaña **Descubrimiento**: cada ubicación de Canary aparece como un dispositivo con su **modo de vigilancia** (texto), y cada dispositivo Canary (View, Flex, All-in-One) como una cámara con su **imagen** (la última miniatura de movimiento), un sensor de **movimiento** y, según el modelo, sensores de **temperatura**, **humedad**, **calidad del aire** y **batería**. Sin vídeo en directo: Gladys recibe imágenes fijas.

## Escenas y paneles

- Disparadores: **Movimiento detectado** (filtro por cámara), **Modo de vigilancia cambiado** (filtro por ubicación y modo), **Dispositivo sin conexión**.
- Acciones: **Cambiar el modo de vigilancia** (En casa, Fuera o Noche, sobre el dispositivo de una ubicación) y **Actualizar Canary**.
- Widget **Canary**: modo y conexión de cada ubicación, un icono de temperatura en directo y botones En casa / Fuera / Noche.

## Ayuda

¿Una pregunta o un problema? Pregunta en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abre una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-canary/issues).

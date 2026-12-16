# VDO.Ninja Control Interface 🎛️

Interfaz web minimalista para generar sesiones de audio HQ seguras en VDO.Ninja. Diseñada para estudios de audio y monitoreo remoto en computadora o celular.

## 🚀 Características
- **Privacidad Total:** Genera contraseñas aleatorias localmente con `Room Name` fijo + `Password` único por sesión.
- **Audio Estéreo HQ real (`&stereo=3` / `&stereo=2`):** El Host envía su mezcla en estéreo sin procesamiento agresivo (`&oab=256` por defecto, configurable de 128 a 510 kbps) y el invitado recibe esa misma calidad en estéreo.
- **Talkback Mono Limpio o Solo Escucha Automática:**
  - Con micrófono/cámara activados, el invitado recibe audio HQ estéreo (`&stereo=2` + `&audiobitrate`) mientras su talkback sale en mono con cancelación de eco (AEC) a 32–64 kbps (`&oab`).
  - Si desactivas micrófono y cámara del invitado, el enlace cambia automáticamente a modo **Solo Escucha (`&scene=0`)** para que el celular nunca entre en "Modo Llamada" y conserve estéreo real incluso por Bluetooth (A2DP).
- **Pantalla (DAW) lista en sesión:** Incluye `&ssb=1` y calidad de detalle para activar o detener la pantalla compartida desde la barra de VDO.Ninja en mitad de la sesión sin cambiar los enlaces.
- **Persistencia Local:** Recuerda tus ajustes en `localStorage`.

## 🛠️ Cómo Usar
1. Abre https://chugeno.github.io/VDO.Ninja-Audio-Share-Links/ en tu navegador.
2. Configura tu **Nombre de Sala** (ej: `EstudioEugenio`).
3. Ajusta las opciones de cámara, micrófono del invitado, bitrate y buffer según tu sesión (se guardan automáticamente en `localStorage`).
4. Copia o abre el **Link HOST** para ti y copia el **Link INVITADO** para tu cliente.

---
*Todo el procesamiento es local (Client-Side). Ningún dato sensible sale de tu navegador.*

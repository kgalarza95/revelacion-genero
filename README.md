# Una nueva historia comienza en 2027 ❤️

Sitio de revelación de género construido únicamente con **HTML, CSS y JavaScript vanilla**. No requiere React, Node, compilación ni dependencias.

## Ejecutar localmente
1. Descomprime la carpeta.
2. Abre `index.html` en un navegador. Para probar sincronización horaria y evitar restricciones `file://`, es mejor servir la carpeta con cualquier servidor estático, por ejemplo la extensión Live Server de VS Code.
3. En modo normal, comparte la URL sin parámetros.
4. Para abrir las herramientas privadas de ensayo, agrega `?admin=1` a la URL.

## Configuración
Abre `app.js` y modifica el objeto `EVENT_CONFIG`:
- `gender: 'BOY'` o `gender: 'GIRL'`.
- `targetUtc`: instante objetivo en UTC. El valor configurado equivale a 1 de enero de 2027 a las 00:00:00 en Ecuador continental.
- `revealDelayMs`: pausa entre el inicio del año y la revelación.
- `phrases`: textos de la escena del último minuto.

La zona horaria del evento es `America/Guayaquil` (UTC-5, sin horario de verano).

## Ensayo
Entra a `?admin=1`. El panel permite seleccionar fecha/hora ecuatoriana, saltar a 24h/1h/1min/10s/medianoche/revelación, cambiar velocidad y avanzar/retroceder.

El panel es una barrera de interfaz, no un sistema de autenticación. Para un evento privado real, publica el panel de administración en un entorno separado o añade autenticación del lado del servidor; no confíes en ocultar un parámetro para proteger secretos.

## Hora oficial
El modo real consulta WorldTimeAPI (`worldtimeapi.org`) y calcula un desfase respecto al reloj del dispositivo. Si el servicio no responde, se muestra una contingencia con el reloj local del dispositivo. Para una garantía estricta de sincronización, sustituye `syncUrl` por un endpoint propio fiable y monitorizado.

## Audio
Coloca tus archivos en `audio/`:
- `ambient.mp3`
- `heartbeat.mp3`
- `celebration.mp3`

Los archivos son provisionales y opcionales. Si no existen, la experiencia visual sigue funcionando; los ticks de los últimos diez segundos se sintetizan con Web Audio después de habilitar sonido.

## Publicación
Puedes subir estos archivos a GitHub Pages, Netlify, Vercel o cualquier hosting estático con HTTPS. Mantén `index.html`, `styles.css`, `app.js` y la carpeta `audio/` en la misma estructura.
# revelacion-genero

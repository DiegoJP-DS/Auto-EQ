# Auto EQ

Extensión de Chrome (Manifest V3) que ecualiza automáticamente el audio de la
pestaña según el género de la canción que suena.

## Cómo funciona
1. `content.js` lee título y artista de la canción (Media Session API).
2. `background.js` busca el género en la API de Deezer.
3. `presets.js` convierte el género en un preset de EQ (graves/medios/agudos).
4. `offscreen.js` aplica el EQ al audio de la pestaña con Web Audio API.

## Plataformas
YouTube, YouTube Music y Spotify Web.

## Instalación (modo desarrollador)
1. Descarga o clona este repo.
2. Ve a `chrome://extensions` y activa **Modo desarrollador**.
3. Clic en **Cargar descomprimida** y elige la carpeta del proyecto.

## Estado
- [x] Fase 1: captura de audio + EQ de 3 bandas
- [x] Fase 2: popup con sliders
- [ ] Fase 3: detección de género por metadatos (en curso)
- [ ] Fase 4: modelo de ML propio para analizar el audio
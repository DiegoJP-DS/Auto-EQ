# Auto EQ

Extensión de Chrome (Manifest V3) que ecualiza automáticamente el audio de la
pestaña según el género de la canción que suena.

## Cómo funciona
1. `content.js` lee título y artista de la canción (Media Session API).
2. `background.js` busca el género en la API de Deezer.
3. `presets.js` convierte el género en un preset de 10 bandas (31 Hz a 16 kHz).
4. `offscreen.js` aplica el EQ al audio de la pestaña con Web Audio API.

## Funciones
- Ecualizador de 10 bandas con ajuste en vivo.
- Cambio automático de preset según el género.
- Preset personalizado por género.
- Preamp automático para reducir la saturación.

## Plataformas
YouTube, YouTube Music y Spotify Web.

## Instalación (modo desarrollador)
1. Descarga o clona este repo.
2. Ve a `chrome://extensions` y activa **Modo desarrollador**.
3. Clic en **Cargar descomprimida** y elige la carpeta del proyecto.

## Estado
- [x] Fase 1: captura de audio + EQ de 3 bandas
- [x] Fase 2: popup con sliders
- [x] EQ ampliado a 10 bandas
- [ ] Fase 3: detección de género por metadatos (en curso)
- [ ] Interfaz de presets con nombre
- [ ] Perfiles de audífonos (AutoEq)
- [ ] Fase 4: modelo de ML propio para analizar el audio
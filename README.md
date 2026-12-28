# Auto EQ

Extensión de Chrome (Manifest V3) que ecualiza automáticamente el audio de la
pestaña según el género de la canción y el modelo de audífonos.

## Cómo funciona
1. `content.js` lee título y artista de la canción (Media Session API).
2. `background.js` busca el género en la API de Deezer.
3. `presets.js` convierte el género en un preset de 10 bandas (31 Hz a 16 kHz).
4. `audifonos.json` aporta la corrección del modelo de audífonos elegido.
5. `offscreen.js` suma ambos y aplica el EQ con Web Audio API.

## Procesamiento de audio
`fuente → preamp → 10 filtros → limitador → salida`

- Las ganancias del EQ se aplican al 60 % (`Intensidad`) y se suma la
  corrección de audífonos.
- El preamp compensa el promedio de la curva entre 100 Hz y 8 kHz para
  mantener un volumen parecido.
- Un limitador controla los picos para reducir la saturación.

## Funciones
- Ecualizador de 10 bandas con ajuste en vivo.
- Cambio automático de preset según el género, también al activarlo con una
  canción ya sonando.
- Menú de presets de fábrica y personales.
- Presets propios: guardar, renombrar, borrar y asignar a un género.
- Buscador de audífonos con corrección combinada con el preset.
- Compensación automática de volumen y limitador.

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
- [x] Fase 3: detección de género por metadatos
- [x] Menú de presets con nombre
- [x] Dataset de audífonos (`audifonos.json`)
- [x] Selector de audífonos y combinación con el preset de género
- [x] Compensación de volumen y limitador
- [ ] Afinar los presets de fábrica
- [ ] Fase 4: modelo de ML para detectar el género desde el audio

## Datos
Los perfiles de audífonos se generaron a partir de
[AutoEq](https://github.com/jaakkopasanen/AutoEq), de Jaakko Pasanen.
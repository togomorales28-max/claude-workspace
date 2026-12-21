# DETROIT MANDA UN MENSAJE A TODA LA NFL: video TikTok 1080x1920

`salida/detroit_manda_un_mensaje.mp4` (59 s, 30 fps, -14 LUFS) y `salida/detroit_manda_un_mensaje.srt`.

## Estado de los datos
Cuando se hizo este borrador (21/12/2026) aún no se había publicado el resultado final del Lions @ Vikings del 20/12/2026.
Lo no verificado aparece en el video con el sello rojo **POR CONFIRMAR**: el marcador final, las jugadas 2 y 3
y las estadísticas del jugador clave. La narración no inventa cifras.
Lo verificado (antes y al inicio del partido): ambos llegaban 10-3; Bears 11-3; FG inicial de Detroit con Gibbs
de regreso; flea-flicker y TD de Jordan Addison (MIN 7-3); el 19-15 de Detroit del 1/11; Detroit, ofensiva n.º 1 en puntos.
Fuentes en `datos.json` → `_fuentes`.

## Actualizar con el box score oficial
1. Rellena en `datos.json` el `marcador_final`, las `jugadas` 2 y 3 (con `"confirmada": true`) y `jugador_clave.estadisticas`
   (p. ej. `{"YARDAS": 120, "TD": 2}`).
2. `./hacer_video.sh /ruta/a/mi-voz-clonada` (solo se vuelven a generar con tu voz las frases que cambian).

## Piezas
- `guion_lions.py`: guion (texto en pantalla y texto hablado) a partir de `datos.json`.
- `voz.py`: tu voz clonada (Chatterbox) frase a frase, revisada con Whisper; ritmo x1.2 y silencios compactados.
- `audio.py`: música épica y efectos de sonido sintetizados por código (sin derechos de autor), con la música que baja sola bajo la voz.
- `render.py`: animación (cascos, marcador, jugada en pizarra, tabla NFC Norte, camino al Super Bowl, subtítulos karaoke).
- `fonts/`: Anton, Bebas Neue, Oswald y Montserrat (SIL Open Font License).

# El domingo más loco de la NFL — Curiosidades NFL (Semana 15, 2026)

Video vertical para TikTok (1080×1920, 60 fps, unos 90 s) con el resumen de los 11 partidos del **domingo 20 de diciembre de 2026** que se jugaron antes del partido nocturno. No incluye juegos del jueves, sábado, domingo por la noche ni lunes.

## Flujo de trabajo
| Paso | Comando | Resultado |
|---|---|---|
| 1. Voz clonada (Chatterbox, revisión con Whisper) | `python voz/generar_voz.py --cfg 0.6 --intentos 3` | `voz/frases/NN.wav` y `NN.json` (tiempos de cada palabra) |
| 2. Línea de tiempo, música, efectos y mezcla | `python voz/producir_audio.py` | `public/timeline.json` y `public/mezcla.wav` (-14 LUFS) |
| 3. Video | `npm run render` | `out/el-domingo-mas-loco-de-la-nfl.mp4` |

- El guion está en `voz/guion.json`. Cada frase tiene dos versiones: una escrita como suena, para la voz (por ejemplo «Yáksonvil»), y otra bien escrita para los subtítulos.
- La muestra de voz va en `voz/referencia.wav`. No se sube al repositorio.
- Las escenas se sincronizan solas con la narración: la duración de cada escena sale de la duración real de sus frases.
- **Música y efectos**: no se usa ningún sample de terceros. Todo se genera con `producir_audio.py` (batería trap a 140 BPM, bajo, stabs, metales, silbatos, golpes, público, latidos, whooshes), así que puedes usarlo comercialmente. La música se detiene por completo en el empate Ravens–Steelers y se convierte en latidos durante el Broncos–Raiders.
- **Gráficos**: Remotion y React. Los cascos 3D son geometría propia hecha con Three.js (`@remotion/three`) y llevan solo los colores de cada equipo, sin logos oficiales. Las coreografías usan líneas de tiempo y curvas de GSAP, buscadas fotograma a fotograma para que el render sea determinista. Las fuentes (Anton, Inter y Orbitron) tienen licencia OFL.

## Datos verificados (fuentes)
- Panthers 45–20 Bengals: Bryce Young, 4 TD y 340 yds; Tetairoa McMillan, 171 yds y 2 TD; Carolina queda 8-6 y es campeón de la NFC Sur. [bengals.com](https://www.bengals.com/news/bengals-panthers-recap-postgame-notes-quotes-stats-week-15-2026), [panthers.com](https://www.panthers.com/news/panthers-clinch-nfc-south-at-home-along-with-the-saints-beating-the-bucs-playoffs-scenario)
- Saints 32–20 Buccaneers: TB pierde 5 balones; Chase Young logra sack, fumble forzado, fumble recuperado e INT, algo que nadie hacía desde 2018; Bucs eliminados. [buccaneers.com](https://www.buccaneers.com/news/bucs-lose-new-orlenas-saints-week-15-2026-score-32-20), [NBC/PFT](https://nbcsports.com/nfl/profootballtalk/rumor-mill/news/buccaneers-eliminated-from-playoff-contention-with-32-20-loss-to-saints)
- Jaguars 16–10 Texans: sin Trevor Lawrence, con Quinn Ewers en su primera titularidad; 3 robos de balón; segundo título seguido de la AFC Sur (10-4). [jaguars.com](https://www.jaguars.com/news/game-report-2026-week-15-jaguars-16-texans-10)
- Ravens 13–13 Steelers: nadie anotó en el tiempo extra y es el primer empate en la historia de la rivalidad. [steelers.com](https://www.steelers.com/news/steelers-play-ravens-to-13-13-tie)
- Packers 28–7 Dolphins: Jordan Love, 2 TD de pase y 1 por tierra; 21-0 después del 7-7; Miami 1-13. [packers.com](https://www.packers.com/news/in-game-updates-week-15-dolphins-2026), [miamidolphins.com](https://www.miamidolphins.com/news/game-recap-dolphins-come-up-short-against-packers-28-7)
- Giants 21–13 Browns, remontando desde 0-10. [giants.com](https://www.giants.com/news/game-balls-key-performances-week-15-browns-cam-skattebo-malik-nabers-abdul-carter-tyrone-tracy-arvell-reese)
- Titans 20–14 Colts: ganaban 20-0 y frenaron a los Colts en 4º down al final. [ESPN](https://www.espn.com/nfl/recap?gameId=401873131)
- Falcons 22–21 Commanders: TD en 4º down a falta de 0:25 y conversión de 2; cortan 6 derrotas seguidas. [atlantafalcons.com](https://www.atlantafalcons.com/news/game-breakdown-what-happened-in-falcons-vs-commanders), [commanders.com](https://www.commanders.com/news/instant-analyis-commanders-falcons-22-21)
- Jets 35–14 Cardinals: su máxima anotación de la temporada. [ESPN](https://www.espn.com/nfl/recap?gameId=401873135)
- Rams 30–23 Cowboys: Dallas ganaba 13-7 al descanso; 16 puntos seguidos de los Rams en el 3er cuarto; 2 strip-sacks de Myles Garrett; Dallas eliminado. [ABC/AP](https://abcnews.com/Sports/wireStory/rams-eliminate-cowboys-playoff-race-30-23-victory-139080349)
- Broncos 31–30 Raiders: TD de 14 yds de Bo Nix a Troy Franklin a falta de 0:40; INT de Riley Moss; Denver 11-3; 18 victorias seguidas en partidos de una posesión. [Yahoo Sports](https://sports.yahoo.com/nfl/articles/broncos-continue-making-nfl-history-002911165.html)
- Resumen general: [NFL.com, What We Learned](https://www.nfl.com/news/2026-nfl-season-week-15-what-we-learned-from-sunday-s-games)

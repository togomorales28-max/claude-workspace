# NFL LEGACY — American Football Experience

Videojuego de fútbol americano en 3D para navegador (PC, móvil y tablet). Todo es
procedural: modelos, estadio, logotipos, sonido. No hay archivos de arte ni de audio
externos, así que no hay imágenes rotas ni activos con licencia de terceros.

> Juego no oficial creado por fans. No está afiliado, patrocinado ni respaldado por la NFL.
> Equipos, nombres, jugadores y logotipos son ficticios y originales.

## Descargar y jugar

Descarga **`descarga/NFL-LEGACY.html`** (1,2 MB) y ábrelo con doble clic en Chrome, Edge, Firefox o Safari.
Es un único archivo con todo dentro: funciona sin internet y guarda tu progreso en ese navegador.
Para regenerarlo: `npm run build:file`.

## Ejecutar

```bash
npm install
npm run dev        # servidor de desarrollo
npm run build      # typecheck + build de producción en dist/
npm run preview    # sirve dist/
npm test           # tests de reglas y simulación (vitest)
```

## Arquitectura

```
src/
  core/      math (vectores, RNG determinista), Input (teclado/mando/táctil),
             Audio (Web Audio procedural), Storage (localStorage)
  data/      teams (8 equipos y plantillas con atributos), logo (logos en Canvas),
             plays (playbook 5v5: formaciones, rutas, coberturas)
  sim/       Rules (downs, marcador, reloj, cuartos, prórroga, penalizaciones)
             PlayEngine (una jugada en vivo: snap, rutas, bloqueos, pases,
             recepciones, intercepciones, tackles, fumbles, TD, safety)
             Physics (cinemática, colisiones, vuelo del balón), AI (ataque,
             defensa, QB, corredor, play-calling), Kick (FG/XP/punt con postes reales)
  render/    GameRenderer (Three.js, calidad adaptativa), Stadium (campo, gradas,
             público instanciado con shader, torres de luz, marcadores gigantes),
             PlayerModel (jugador articulado con animación procedural), CameraRig
  game/      Match (máquina de estados del partido y prácticas), Stats
  ui/        Menus, Hud (scorebug, banners, controles táctiles), playArt (SVG de jugadas)
```

Separación de sistemas: `sim/` no importa nada de Three.js ni del DOM (se testea en
Node). El renderizado consume instantáneas `WorldView` (en vivo o de la repetición).
La UI es DOM sin framework para no competir con el bucle de juego.

Decisiones de tecnología: Three.js + TypeScript + Vite. Se descartó React para los menús
(el juego es un bucle a 60 Hz y el HUD se actualiza por frame; DOM directo es más ligero)
y un motor físico genérico (la física de fútbol americano —aceleración limitada,
separación de cuerpos, parábolas del balón— es más estable y barata hecha a medida).

## Controles

| Acción | Teclado | Mando | Táctil |
|---|---|---|---|
| Mover | WASD / flechas | Stick izq. (mando PlayStation) | Joystick (mitad izq.) |
| Snap / placaje en plancha | Espacio | ✕ | Botón |
| Pase rápido a WR izq. / WR der. / Slot / TE / RB | 1 · 2 · 3 · 4 · 5 | ✕ · ○ · □ · △ · R1 | Mando fijo ✕ ○ □ △ R1 |
| Pase bombeado | Mantener 1-4 | Mantener | Mantener icono |
| Stiff arm (con el balón) | F | △ | Botón |
| Lanzarse por la yarda extra (con el balón) | Espacio | ✕ | Botón |
| Pestaña Pase / Carrera (play-call) | Q / E | — | Pestañas |
| Sprint | Shift | RT | Botón |
| Juke / Spin | Q / E | LB / RB | Botones |
| Slide del QB | X | X | Botón |
| Cambiar defensor | Tab / C | B | Botón |
| Bloquear / interceptar | F | Y | Botón |
| Cámara · Tiempo muerto · Repetición · Pausa | V · T · R · Esc | Back · — · — · Start | Botones |

## Estado por fases

| Fase | Estado |
|---|---|
| 1. Arquitectura | ✅ |
| 2. Estadio 3D y campo | ✅ Medidas reales (120×53⅓ yd, hashes NFL, postes 18'6"), gradas, público animado, torres de luz, marcadores gigantes |
| 3. Jugadores 3D y animación | ✅ Carrera, stances, lanzamiento, recepción, bloqueo, caída, plancha, juke, spin, slide, patada, celebración |
| 4. Pases, recepciones, tackles | ✅ Pase rápido/bombeado con precisión por atributos y presión, intercepciones, desvíos, drops, tackles rotos, fumbles |
| 5. Reglas, marcador y reloj | ✅ Downs, TD 6, XP 1, conversión 2, FG 3, safety 2, touchback, punts, 4º down, tiempos muertos, prórroga muerte súbita, penalizaciones (offside, false start, holding, interferencia, delay of game) |
| 6. IA | ✅ Play-calling por situación, man/zone/blitz/spy, rush y bloqueos, lectura de receptores del QB, ángulos de persecución, adaptación a tus tendencias (All-Pro/Legend) |
| 7. Modos de juego | 🟡 Quick Match, **Season** y Práctica completos. **Franchise pendiente** |
| 8. Menús, sonido, efectos | ✅ |
| 9. Optimización PC/móvil | ✅ Calidad auto/baja/media/alta, resolución dinámica, controles táctiles |
| 10. Pruebas | 🟡 Tests unitarios + partido completo jugado por bot en navegador; falta pasada en dispositivos reales |

Formato: **11 contra 11**. Ataque (personal 11): QB, 5 linieros (LT, LG, C, RG, RT),
3 receptores (X, Z, slot), tight end y corredor. Defensa 4-3: 2 DE, 2 DT, 3 LB, 2 CB, FS y SS.
Protección de pase por asignación (cada liniero toma a su rusher, los sobrantes hacen doble bloqueo,
el RB/TE recoge blitzes) y bloqueo de carrera en el snap.

### Equipos

Los 32 equipos con sus nombres reales, en AFC y NFC con sus 4 divisiones (uso personal, juego no oficial).
Los logotipos son dibujos originales del juego, no los oficiales.

### Modo Season

- Eliges franquicia y duración (6, 10 o 17 semanas). Cada semana juegan los 32 equipos; sin rivales repetidos.
- Tus partidos los juegas (o los simulas). Los de la CPU se simulan al instante con un modelo por drives.
- Resultados por semana, clasificación por conferencia y división (con puestos de playoffs en vivo),
  líderes individuales, estadísticas por equipo.
- Playoffs con 7 equipos por conferencia (el nº 1 descansa en Wild Card), ronda divisional, finales de
  conferencia y el **SUPER BOWL** . Sin empates en playoffs.
- La temporada se guarda automáticamente (localStorage) y se puede continuar desde el menú.

### Funciones estilo Madden

- **Selección de jugadas:** formación (Shotgun, Gun Trips, Singleback, I-Form, Pistol) → jugada, con ★ jugadas sugeridas según down, distancia y zona del campo. 26 jugadas de ataque, 9 defensas.
- **Pre-snap:** rutas dibujadas en el césped, audibles (Z / □), hot routes (X / △: Go, Slant, Out, In, Curl, Flat, Bloquear), ajustes defensivos (cambiar cobertura, blitz del Mike, press).
- **Con el balón:** juke, spin, stiff arm, truck (G / stick der. ↑), hurdle (Z / stick der. ↓), proteger el balón (C / L2), lanzarse.
- **Defensa:** placaje, hit stick (R / stick der. ↑) con más fumbles, arrancar el balón (X / □), saltar a interceptar (F / △). Receptor: saltar a por el balón (Espacio / ✕).
- **Equipos especiales:** kickoffs y punts jugables: devuelves el balón con tus bloqueadores o cubres el retorno rival; fair catch y rodilla en la end zone (✕ / Espacio). Si no tocas nada, el returner corre solo.
- **Narrador:** comentarios en español con la voz del dispositivo y subtítulos (se puede desactivar o dejar solo subtítulos en Ajustes). Celebración de touchdown con los compañeros.
- **Franquicia:** contratos con años y renovaciones en pretemporada, draft de 3 rondas con prospectos (media y potencial) eligiendo cuando te toca, cambios uno por uno con los 31 equipos, XP por rendimiento que sube de nivel a los jugadores, lesiones semanales.

### Modo Carrera

Franquicia de varias temporadas: edad y salario por jugador, tope salarial ($255M), agencia libre
(fichar / dar de baja respetando mínimos por posición), puntos de entrenamiento (+1 por partido,
+3 victoria, +5 victoria en playoffs, +10 título) para mejorar jugadores, y pretemporada con
progresión por edad, retiros, 3 novatos del draft, renovación de salarios e historial año a año.

### Editor

Sube una imagen como logo de cualquier equipo (se usa en menús, marcador, césped y estadio) y edita
nombre, apellido y número de cada jugador. Se guarda en el dispositivo.

### Playbook

- **Carrera (8):** Inside Zone, Outside Zone, Power O, Counter, HB Toss, HB Draw, QB Sneak, QB Bootleg.
- **Pase (8):** Quick Slants, Curl Flat, TE Seam, Four Verticals, Post Corner, Mesh Wheel, PA Deep Shot, Smash. En las
  carreras controlas al corredor desde el snap: el QB entrega solo y tú buscas el hueco.
- **Defensa (7):** Cover 3, Cover 1, Cover 2, Cover 0 Blitz, Fire Zone, Run Stop, Prevent.

# NEXUS: El último universo

Juego de acción 3D en tercera persona con un universo original. Three.js, TypeScript, Vite, Rapier y GSAP.

**Estado: Fase 1.** Se puede jugar el capítulo 1 completo con Helion, Tempest y Coloso, además de explorar la ciudad y entrenar.

## Jugar

Requiere Node 22 o posterior.

```bash
cd nexus
npm install
npm run dev        # http://localhost:5173
```

- **Windows:** abre la dirección en Chrome o Edge con la aceleración por hardware activada.
- **Android:** ejecuta `npm run dev -- --host`, conecta el móvil a la misma wifi y abre la dirección "Network". Juega en horizontal.
- **Publicar:** `npm run build` genera `dist/`, que sirve cualquier alojamiento estático. No se abre con doble clic; necesita un servidor (`npm run preview`).

## Controles

| Acción | PC | Android |
|---|---|---|
| Moverse / cámara | WASD / ratón | Joystick izquierdo / deslizar a la derecha |
| Combo, golpe pesado | Clic izquierdo, mantenerlo o V | Botón de ataque, mantenerlo |
| Defender (justo a tiempo: contraataque) | Clic derecho | Escudo |
| Saltar / volar | Espacio / doble Espacio (Z baja) | Botón de salto, doble toque |
| Correr, esquivar | Shift, Ctrl o C | Botones |
| Poderes, definitiva | Q E R F, X | Botones |
| Cambiar de héroe, fijar objetivo | Tab, T o clic central | Botones |
| Pausa, saltar cinemática | Esc o P, Enter | Botón de pausa, "Saltar" |

Coloso no vuela: el doble salto es un salto titánico. En Ajustes se pueden recolocar y escalar los botones táctiles. También hay soporte básico de mando, sin probar con hardware.

`Ctrl+W` cierra la pestaña y una página no puede impedirlo. Si esquivas mientras avanzas, usa **C**.

## Combinaciones

- Agua + electricidad: zona electrificada (la lluvia de Tempest, la fuente o un hidrante roto sirven de agua).
- Agua + energía solar: nube de vapor.
- Coloso puede lanzar los coches cercanos.

## Pruebas

```bash
npm run typecheck
npm run build && npm test
```

`npm test` necesita Playwright. Arranca la versión de producción y comprueba teclado, ratón, táctil, los 15 poderes, relevo, pausa, derrota, victoria, guardado y las tres calidades gráficas.

## Estructura

```
src/core        entrada, física, render, audio sintetizado, guardado
src/world       ciudad por semilla, objetos destructibles, clima, materiales
src/characters  héroes, poderes, animación
src/combat      daño, zonas elementales, cámara, reglas de combate
src/enemies     Ecos (soldado, vigía, bruto), anclas y el Custodio
src/story       director de guion y capítulo 1
src/ui          menús, HUD, controles táctiles
tools           generación de los modelos (npm run assets; Python con bpy, numpy, scipy, pillow)
```

Para añadir un héroe: modelo en `tools/heroes.py`, ficha en `characters/heroData.ts` y poderes en `characters/abilities.ts`.

## Limitaciones conocidas

- Rendimiento medido solo sin GPU. Faltan pruebas en un PC modesto y en un Android reales. El juego baja la resolución solo si caen los FPS.
- Los edificios se agrietan y pierden fragmentos, pero no se derrumban.
- No hay voces: los diálogos van con subtítulos.
- Se guarda el progreso, pero "Campaña" empieza siempre el capítulo desde el principio; los puntos de control se usan al reintentar.

## Fases

1. **Hecha:** demo jugable.
2. Vértice, Orácula, Centinela, Umbra, Pulsar, Argos y Marea; árbol de habilidades, trajes y progresión.
3. Capítulos 2 a 12, tres finales y escena poscréditos.
4. Mundo abierto y modos adicionales.
5. Optimización, sonido y móvil.

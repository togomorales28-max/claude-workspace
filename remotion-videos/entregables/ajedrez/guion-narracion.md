# Guion de narración — "Cómo jugar ajedrez desde cero"

Video vertical 1080×1920 · 30 fps · 65 s · español latino.

**Voz actual:** tu propia voz, clonada con FreeVC a partir de tu grabación sobre una base Kokoro (`scripts/generate_voice.py --clone`). Las pausas y la emoción de cada frase se marcan en el guion.

**Dirección de voz:** voz joven, clara y cercana, con energía de creador educativo
(no de locutor de radio). Ritmo ágil pero sin atropellarse; sonríe en "¡ganaste!" y
en el cierre. Las palabras en **negrita** se enfatizan. Pronuncia las casillas como
letra + número ("e cuatro", "efe tres").

**Archivos de voz:** la versión actual está generada con Kokoro (`scripts/generate_voice.py`). Para reemplazarla, graba o genera una toma por línea y guárdala como
`public/ajedrez/audio/voz/<archivo>.mp3` (o .wav / .m4a). Cada toma debe caber
en su ventana ("Duración máx."). Después ejecuta `npm run ajedrez:voz` y vuelve a renderizar.

## Escena 1 — Introducción (0,0–5,0 s)

| Archivo | Inicio | Duración máx. | Emoción | Texto |
|---|---|---|---|---|
| `01_intro_a` | 0,4 s | 2,3 s | pregunta | ¿Quieres aprender a jugar **ajedrez**? |
| `02_intro_b` | 2,7 s | 2,7 s | cercano | Te lo explico… _(pausa)_ en **un minuto**. |

## Escena 2 — Objetivo (5,0–12,0 s)

| Archivo | Inicio | Duración máx. | Emoción | Texto |
|---|---|---|---|---|
| `03_objetivo_a` | 5,3 s | 3,4 s | explicacion | El **objetivo**: _(pausa)_ dar **jaque mate** al rey rival. |
| `04_objetivo_b` | 8,7 s | 3,5 s | suspenso | Atacado… _(pausa)_ y sin escape. _(pausa larga)_ **¡Ganaste!** |

## Escena 3 — Las piezas (12,0–32,0 s)

| Archivo | Inicio | Duración máx. | Emoción | Texto |
|---|---|---|---|---|
| `05_rey` | 12,2 s | 3,0 s | explicacion | El **rey**: _(pausa)_ una casilla en cualquier dirección. |
| `06_dama` | 15,2 s | 3,1 s | explicacion | La **dama**: _(pausa)_ recta o diagonal, **¡sin límite!** |
| `07_torre` | 18,3 s | 2,7 s | explicacion | La **torre**: _(pausa)_ horizontal y vertical. |
| `08_alfil` | 21,0 s | 2,5 s | explicacion | El **alfil**: _(pausa)_ solo en diagonal. |
| `09_caballo` | 23,5 s | 3,9 s | entusiasmo | El **caballo** se mueve en **L**… _(pausa larga)_ ¡y salta otras piezas! |
| `10_peon_a` | 27,4 s | 3,1 s | explicacion | El **peón** avanza una casilla, o **dos** en su primera jugada. |
| `11_peon_b` | 30,5 s | 1,6 s | explicacion | Y **captura** en diagonal. |

## Escena 4 — Reglas importantes (32,0–47,0 s)

| Archivo | Inicio | Duración máx. | Emoción | Texto |
|---|---|---|---|---|
| `12_jaque` | 32,1 s | 3,5 s | tension | **¡Jaque!** _(pausa)_ Tu rey está atacado y debes salvarlo. |
| `13_jaque_mate` | 35,7 s | 3,8 s | tension | **¡Jaque mate!** _(pausa)_ Sin salida. _(pausa)_ ¡Fin de la partida! |
| `14_enroque` | 39,4 s | 3,9 s | explicacion | **Enroque**: _(pausa)_ el rey da dos pasos y la torre lo cruza. |
| `15_promocion` | 43,3 s | 3,9 s | suspenso | Si un **peón** llega al final… _(pausa larga)_ **¡se convierte en dama!** |

## Escena 5 — Ejemplo de partida (47,0–60,0 s)

| Archivo | Inicio | Duración máx. | Emoción | Texto |
|---|---|---|---|---|
| `16_partida_intro` | 47,2 s | 1,5 s | cercano | Mira esta **apertura**. |
| `17_e4` | 48,7 s | 2,0 s | explicacion | Peón **e4**. |
| `18_e5` | 50,7 s | 2,0 s | explicacion | Peón **e5**. |
| `19_cf3` | 52,7 s | 2,0 s | explicacion | Caballo **f3**. |
| `20_cc6` | 54,7 s | 2,0 s | explicacion | Caballo **c6**. |
| `21_ac4` | 56,7 s | 1,4 s | explicacion | Alfil **c4**. |
| `22_centro` | 58,2 s | 2,2 s | entusiasmo | ¡Desarrolla y controla el **centro**! |

## Escena 6 — Final (60,0–65,0 s)

| Archivo | Inicio | Duración máx. | Emoción | Texto |
|---|---|---|---|---|
| `23_final_a` | 60,4 s | 2,0 s | entusiasmo | **¡Ahora te toca jugar!** |
| `24_final_b` | 62,4 s | 2,6 s | cercano | Guarda este video y empieza a **practicar**. |

## Texto corrido

¿Quieres aprender a jugar ajedrez?
Te lo explico… en un minuto.
El objetivo: dar jaque mate al rey rival.
Atacado… y sin escape. ¡Ganaste!
El rey: una casilla en cualquier dirección.
La dama: recta o diagonal, ¡sin límite!
La torre: horizontal y vertical.
El alfil: solo en diagonal.
El caballo se mueve en L… ¡y salta otras piezas!
El peón avanza una casilla, o dos en su primera jugada.
Y captura en diagonal.
¡Jaque! Tu rey está atacado y debes salvarlo.
¡Jaque mate! Sin salida. ¡Fin de la partida!
Enroque: el rey da dos pasos y la torre lo cruza.
Si un peón llega al final… ¡se convierte en dama!
Mira esta apertura.
Peón e4.
Peón e5.
Caballo f3.
Caballo c6.
Alfil c4.
¡Desarrolla y controla el centro!
¡Ahora te toca jugar!
Guarda este video y empieza a practicar.

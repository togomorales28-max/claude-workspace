# Despedida para Rubén y Katy

Video vertical 1080×1920 para TikTok: 30 fps, 60 s, H.264 + AAC, narrado en español latino.

## Contenido de esta carpeta

| Archivo | Qué es |
|---|---|
| `despedida-ruben-katy.mp4` | Video final con narración, música, ambiente y subtítulos |
| `guion-narracion.md` | Guion por escena con tiempos, emoción y pausas |
| `subtitulos.srt` | Subtítulos por frase, sincronizados con la voz |
| `musica-despedida.wav` | Banda sonora original sola, sin voz (61 s) |
| `portada.jpg` | Fotograma sugerido como portada |

## Escenas

| Escena | Tiempo | Qué se ve |
|---|---|---|
| 1. Introducción | 0–8 s | Oscuridad, partículas de luz en 3D y un destello anamórfico. La frase aparece palabra por palabra, al ritmo de la voz. |
| 2. Los recuerdos | 8–20 s | Una película de 35 mm bajo la luz de un proyector, con cinco recuerdos animados: dos tazas humeantes junto a la ventana (**momentos compartidos**), amigos que ríen alrededor de una fogata (**risas**), un viaje en auto hacia las montañas (**aventuras**), una banca bajo un farol con burbujas de diálogo (**conversaciones**) y polaroids que caen y se revelan (**recuerdos inolvidables**). Hay avance de cuadro, parpadeo, rayas de película y destellos de luz. |
| 3. Los protagonistas | 20–32 s | "RUBÉN" y luego "KATY": las letras emergen en 3D y se vuelven doradas, con un brillo que las recorre. Después aparecen juntos, "RUBÉN & KATY", entre rayos de luz dorada. |
| 4. El mensaje | 32–48 s | Atardecer sobre el mar, con el reflejo del sol, aves y dos siluetas tomadas de la mano en un acantilado. La cámara se aleja lentamente y cada capa se mueve a distinta velocidad. |
| 5. Despedida final | 48–60 s | La música llega a su punto más alto. Aparece "RUBÉN & KATY", el cielo se vuelve noche estrellada, suben farolillos de luz y el video termina con un fundido a negro. |

## Audio

- **Música:** composición original sintetizada por código, sin muestras de terceros, así que no tiene problemas de derechos. Empieza con piano solo y van entrando los violonchelos (8 s), las violas (20 s) y los violines (32 s). En 44–48 s hay un redoble de timbal y el clímax llega a los 48 s, con la melodía en octavas. Termina con un acorde final que se apaga.
- **Ambiente y efectos:** brisa suave, proyector de cine en la escena 2, destellos dorados al aparecer los nombres y un golpe grave al entrar en el clímax.
- **Narración:** tu voz, clonada con [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) (Apache-2.0) y FreeVC ([coqui-ai/TTS](https://github.com/coqui-ai/TTS), MIT), en español latino.
  - Usa tonos más lentos y cálidos que en el video de ajedrez: `nostalgia`, `calido`, `emotivo` y `esperanza`, con pausas largas.
  - La música baja de volumen mientras habla la voz y vuelve a subir en los silencios.

## Proyecto

El código está en `src/despedida/` y la composición se llama `DespedidaRubenKaty`.

```bash
npm run dev                    # previsualizar en Remotion Studio
npm run despedida:render       # exportar out/despedida-ruben-katy.mp4
npm run despedida:subtitulos   # regenerar el SRT y el guion
npm run despedida:audio        # regenerar música, ambiente y efectos (Python: numpy, scipy)
.venv-vc/bin/python scripts/generate_voice.py --project despedida --clone <tu-grabación>   # regenerar la voz
```

Para cambiar una frase, edita `src/despedida/data/narration.json`:
- ` / ` marca una pausa, ` // ` una pausa larga y `*palabra*` resalta una palabra en dorado.
- Después regenera la voz y los subtítulos y vuelve a renderizar.

Para narrar con una voz real, graba cada frase con el nombre de su archivo (por ejemplo `public/despedida/audio/voz/06_caminos.wav`). Los subtítulos seguirán los tiempos del guion.

Tipografías: Cormorant Garamond y Montserrat, ambas con licencia SIL Open Font License.

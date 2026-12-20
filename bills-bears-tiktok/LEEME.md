# Bills vs Bears (19 dic 2026): vídeo para TikTok

- `Bills_vs_Bears_TikTok.mp4`: el vídeo final (1080x1920, 60 s, tu voz clonada, -16 LUFS).
## Cuando termine el partido (un solo comando, ~3 min)
```bash
./poner_resultado.sh <puntos_bills> <puntos_bears> "<JUGADA DECISIVA>" "<detalle: cuarto, reloj, jugadores>"
```
Genera `Bills_<B>-<C>_Bears_TikTok.mp4` y dos capturas de control en `preview/`.
- Usa solo datos oficiales (resumen de anotaciones en buffalobills.com o NFL.com).
- Si el resultado no es victoria de Buffalo, el script se detiene: el guion y la voz dan por hecho que ganan los Bills.
- `--prueba` delante renderiza un `PRUEBA_...mp4` para ensayar.
- No hace falta regenerar la voz: la narración de la escena 3 no dice el marcador.
- `guion_bills.txt`: guion con tiempos para `guion_video.py` de tu paquete de voz. Las frases ya generadas están en `voz/bills_frases/`.
- `escena.html`: todas las animaciones (canvas). `sfx.py`: música y efectos sintetizados.

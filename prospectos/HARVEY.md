# Harvey (ahora Sellbird) en tu computadora

Harvey se llama ahora Sellbird: https://github.com/ethanplusai/sellbird
Necesita una computadora encendida (Windows, Mac o Linux) para mandar correos desde tu Gmail y contestar respuestas.

1. Instala Python 3.11 o más nuevo y Claude Code (`claude login`).
2. `git clone https://github.com/ethanplusai/sellbird.git && cd sellbird`
3. Copia `harvey-sellbird.local.yaml` de esta carpeta como `sellbird.local.yaml` (ya está configurado para restaurantes en México).
4. Abre `claude` dentro de la carpeta y di: "set up Sellbird for me". Te guía con Gmail (Google Cloud) y Reoon (verificador gratis).
5. Para importar esta lista: `sellbird import restaurantes_mexico.csv`

Nada se envía sin tu aprobación, salvo que actives el piloto automático.

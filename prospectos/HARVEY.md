# Cómo hacer que Harvey (Sellbird) mande Gmail solo

Harvey ahora se llama **Sellbird**: https://github.com/ethanplusai/sellbird
Necesitas una **computadora** (Windows, Mac o Linux) que se quede encendida. No funciona desde el celular.

## 1. Lo que necesitas antes
- Claude Pro o Max (Harvey piensa con tu suscripción, no cobra aparte).
- Una cuenta de Gmail **nueva, solo para esto** (si Google la bloquea por spam, no pierdes tu Gmail personal).
- Una cuenta gratis en **Reoon** (https://www.reoon.com/email-verifier/) para verificar correos. Sin esto Harvey no envía nada.

## 2. Instalar en la computadora
1. Instala **Python 3.11 o más nuevo** (python.org) y **Git** (git-scm.com).
2. Instala Claude Code (https://claude.com/claude-code) y abre una terminal:
   `claude login`
3. Descarga Harvey:
   ```
   git clone https://github.com/ethanplusai/sellbird.git
   cd sellbird
   python -m venv .venv
   ```
   Activa el entorno: Windows `.venv\Scripts\activate` · Mac/Linux `source .venv/bin/activate`
   ```
   pip install -e .
   copy .env.example .env      (Mac/Linux: cp .env.example .env)
   ```
4. Copia el archivo `harvey-sellbird.local.yaml` de esta carpeta dentro de `sellbird/` y renómbralo `sellbird.local.yaml`. Ya trae: microapps para restaurantes, 20 ciudades de México, Gmail, 20 correos al día y aviso de baja en español.

## 3. Conectar tu Gmail (una sola vez, ~15 min)
1. Entra a https://console.cloud.google.com con tu Gmail nuevo → **Crear proyecto** (ej. "harvey").
2. Busca **Gmail API** → **Habilitar**.
3. **Pantalla de consentimiento OAuth** → tipo *Externo* → llena nombre y correo → en *Usuarios de prueba* agrega tu Gmail nuevo.
4. **Credenciales → Crear credenciales → ID de cliente OAuth → App de escritorio**.
5. Copia el *ID de cliente* y el *secreto* en tu `.env`:
   ```
   GMAIL_CLIENT_ID=...
   GMAIL_CLIENT_SECRET=...
   ```
6. En la terminal: `sellbird gmail auth` → se abre el navegador → entra con tu Gmail nuevo → **Permitir**.

## 4. Verificador de correos
En Reoon: **API** → copia tu clave y ponla en `.env`:
```
REOON_API_KEY=...
```

## 5. Buscar restaurantes y cargar tu lista
```
sellbird signals --confirm free     # qué hace a un restaurante buen cliente
sellbird discover                   # busca restaurantes gratis en OpenStreetMap
sellbird import ../restaurantes_mexico.csv   # (opcional) tus 27 de esta carpeta
```

## 6. Encenderlo
Abre dos terminales en la carpeta `sellbird` (con el entorno activado):
```
sellbird dashboard     # te da un enlace http://127.0.0.1:5555 → ábrelo
sellbird run           # Harvey trabaja cada 15 minutos
```
Al principio, cada correo espera en **Outbound** a que lo apruebes. Lee y aprueba 1 o 2 tandas.

## 7. Que mande solo (piloto automático)
Cuando te gusten los correos: en el dashboard **Set up → Sending → Turn on autopilot** y escribe `autopilot`.
Desde ahí busca, escribe, envía (máx. 20 al día) y contesta respuestas solo.
Para pararlo todo: `sellbird sending pause`.

## Consejos
- Empieza con 10–20 al día; sube poco a poco.
- Contesta rápido a quien responda: ahí están las ventas.
- La computadora debe quedarse encendida para que siga trabajando.
- ¿Atorado? Dentro de la carpeta abre `claude` y di: "set up Sellbird for me". Te guía paso a paso.

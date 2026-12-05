# Generación de imágenes con IA en este workspace

- **Plugin:** [hex/claude-image-generation](https://github.com/hex/claude-image-generation) v2026.11.3. Está instalado a nivel de proyecto (`.claude/settings.json`) y Claude Code lo ofrece al abrir el repo.
- **Skill de proyecto:** `web-images` (`scripts/web-image.sh`). Guarda los resultados en `<proyecto>/public/images/<categoría>/` junto con un `manifest.json`.

## Configurar API keys (hace falta al menos una)

| Proveedor | Variable | Dónde conseguirla | Host |
|---|---|---|---|
| Google Gemini (recomendado) | `GEMINI_API_KEY` | https://aistudio.google.com/apikey | generativelanguage.googleapis.com |
| OpenAI GPT Image | `OPENAI_API_KEY` | https://platform.openai.com/api-keys | api.openai.com |
| xAI Grok Image | `XAI_API_KEY` | https://console.x.ai | api.x.ai |
| OpenRouter (una clave para varios modelos) | `OPENROUTER_API_KEY` | https://openrouter.ai/keys | openrouter.ai |

**En tu ordenador (CLI o escritorio):** añade `export GEMINI_API_KEY="..."` a `~/.zshrc` o `~/.bashrc` y reinicia Claude Code.
Comprueba la clave con `/claude-image-generation:status`. Esta comprobación no cobra nada.

**En Claude Code en la nube (claude.ai/code):** no guardes la clave en el repo ni como variable de entorno en texto plano.
Ve a la configuración del entorno `claude-workspace` → *Network secrets* y añade un secreto para el host del proveedor:
- Gemini: cabecera `x-goog-api-key`, sin prefijo.
- OpenAI, xAI y OpenRouter: cabecera `Authorization`, prefijo `Bearer`.

El proxy inyecta la clave en cada petición. Como el script exige que la variable exista, define también la variable con un valor ficticio (por ejemplo `GEMINI_API_KEY=placeholder`). El proxy lo sustituye por la clave real.

Otra opción en la nube: pídele a Claude "configura la clave de Gemini". Claude te abre un formulario seguro.

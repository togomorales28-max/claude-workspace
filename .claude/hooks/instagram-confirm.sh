#!/usr/bin/env bash
# Requiere aprobación manual antes de cualquier acción de escritura en Instagram
# (enviar DM, responder/ocultar comentarios, publicar, editar, borrar).
# Devuelve permissionDecision "ask" para que Claude Code siempre pregunte,
# aunque haya reglas "allow" o el modo automático esté activo.
input=$(cat)
tool=$(printf '%s' "$input" | jq -r '.tool_name // "desconocida"')
args=$(printf '%s' "$input" | jq -c '.tool_input // {}' | cut -c1-1500)
reason="Acción de Instagram que requiere tu autorización: ${tool##*__}. Contenido exacto: ${args}"
jq -n --arg r "$reason" '{hookSpecificOutput:{hookEventName:"PreToolUse",permissionDecision:"ask",permissionDecisionReason:$r}}'

# Prueba de uso del Agent Toolkit y la skill de Amplify

Las reglas piden: "Install the AWS Agent Toolkit with the AWS Amplify skill and use it to build the application."

**Estado (15-12-2026): skill instalada y consultada. Falta que el agente ejecute con ella `create`, las integraciones y el deploy** (tabla de abajo, todo PENDIENTE).
Hasta hoy `aws agent-toolkit list-installed-skills` devolvía `[]` en la máquina de Fernando (`docs/estado-actual.md`): la app `eco-clip` se creó sin la skill, y esa parte no se puede dar por cumplida.

## Instalación

Fecha: 15 de diciembre de 2026. Máquina de Carli, AWS CLI 2.44.0 (Homebrew; la 2.36 que venía no trae `amplifygen3`), agente Claude Code.

```bash
aws agent-toolkit add-skill --skill-name aws-amplify --agent claude-code --region us-east-1
aws agent-toolkit list-installed-skills
```

Salida completa en [`docs/evidencia/list-installed-skills.txt`](evidencia/list-installed-skills.txt): `aws-amplify` v3 en `~/.claude/skills/aws-amplify/SKILL.md`.
Captura de pantalla para el video: PENDIENTE (`docs/img/list-installed-skills.png`).

## Cómo se usó la skill (15-12-2026)

El agente cargó la skill con `Skill(aws-amplify)` antes de tocar nada y siguió sus reglas:

| Regla de `SKILL.md` | Qué hizo el agente |
| --- | --- |
| "Gen 3 or Gen 2: Decide First": el primer archivo que aparece decide (`amplify.jsonc` = Gen 3) | Leyó `amplify.jsonc` en la raíz y no encontró `amplify/backend.ts` ni `amplify_outputs.json`: **Gen 3**, solo `aws amplifygen3`, nunca `npx ampx` |
| Crítica 1: "Verify credentials first: `aws amplifygen3 app list`" | `aws sts get-caller-identity` y `aws amplifygen3 app list`: cuenta de Carli, `No apps found in this account and region.` |
| `getting-started.md`, Opción C ("Clone a teammate's app"): comprobar con `app get` antes del primer deploy y avisar si el nombre ya es una app que este proyecto no creó | **No ejecutó `create`**: la app `eco-clip` vive en la cuenta de Fernando y la cuenta del equipo sigue sin decidirse (`docs/decisiones.md`). `create` crea roles IAM |
| Crítica 3: "Wait for the user's own yes before `deploy -e production`", y antes de crear recursos IAM o facturables | Detenido: espera la decisión de cuenta y el sí del equipo |

## Tareas hechas con la skill

| Fecha | Tarea | Comando que ejecutó el agente | Commit |
| --- | --- | --- | --- |
| 15-12-2026 | Instalar la skill | `aws agent-toolkit add-skill --skill-name aws-amplify --agent claude-code` | este PR |
| 15-12-2026 | Verificar credenciales | `aws amplifygen3 app list` | este PR |
| PENDIENTE | `create` de la app | `aws amplifygen3 create --name eco-clip --region us-east-1` | |
| PENDIENTE | Integración S3 | `aws amplifygen3 integration connect s3 ...` | |
| PENDIENTE | Integración Bedrock (Ergo y Nova 2 Lite, un ARN por llamada) | `aws amplifygen3 integration connect bedrock ...` | |
| PENDIENTE | Deploy a preview | `aws amplifygen3 deploy -e preview` | |

## Extractos

PENDIENTE: pegar 2 o 3 momentos donde el agente cita `SKILL.md` antes de actuar al crear, integrar y desplegar, y el momento en que se detiene antes de `deploy -e production` (segmento 1:45 a 2:10 del video).

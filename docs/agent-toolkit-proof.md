# Prueba de uso del Agent Toolkit y la skill de Amplify

Las reglas piden: "Install the AWS Agent Toolkit with the AWS Amplify skill and use it to build the application."

## Instalación

Fecha: _(completar)_

```bash
aws agent-toolkit add-skill --skill-name aws-amplify --agent claude-code --region us-east-1
aws agent-toolkit list-installed-skills
```

Captura de `list-installed-skills`: _(pegar imagen en docs/img/)_

## Tareas hechas con la skill

| Fecha | Tarea | Comando que ejecutó el agente | Commit |
| --- | --- | --- | --- |
| | `create` de la app | `aws amplifygen3 create --name eco-clip --region us-east-1` | |
| | Integración S3 | `aws amplifygen3 integration connect s3 ...` | |
| | Integración Bedrock | `aws amplifygen3 integration connect bedrock ...` | |
| | Deploy a preview | `aws amplifygen3 deploy -e preview` | |

## Extractos

Pegar 2 o 3 momentos donde el agente cita el SKILL.md, y el momento en que se detiene antes de `deploy -e production` (va en el segmento 1:45 a 2:10 del video).

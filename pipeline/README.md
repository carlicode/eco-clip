# Pipeline de Eco-clip (Step Functions)

```
s3://eco-clip-media-<cuenta>/
  raw/<talkId>/audio.m4a            ← el audio (o video) de la charla
  jobs/<talkId>/manifest.json       ← al subirlo arranca todo (EventBridge)
        │
        ▼
  Step Functions "eco-clip-pipeline" (Standard, JSONata)
    LeerManifiesto → ValidarManifiesto → MarcarEnProceso
    → Transcribir (SDK directo, sin Lambda) → Esperar 20 s ⇄ ConsultarTranscripcion
    → SlideSync (Lambda: Bedrock Converse propone, el validador decide)
    → Map por clip: PrepararClip (Lambda) → RenderizarClip (state machine de HyperFrames) → CopiarClip
    → PublicarClips → MarcarListo → Listo
                       · cualquier error → GuardarError → Fallo
        │
        ▼
  transcripts/<talkId>/transcribe.json   (Transcribe)
  talks/<talkId>.json                    (lo que lee la web: mismo formato que data/*.json)
  renders/<talkId>/<clipId>.mp4          (clips verticales)
  talks/<talkId>.status.json             (RUNNING → DONE / FAILED, para mostrar progreso)
```

- **Región:** us-east-1. **Modelo:** `MODEL_ID` de la Lambda (`us.amazon.nova-2-lite-v1:0` por ahora; parámetro `ModelId` del stack).
- **Manifiesto:** ver `examples/charla-agentcore.manifest.json`. `talkId` solo `[a-z0-9-]`, el manifiesto va en `jobs/<talkId>/manifest.json` y el audio bajo `raw/`; si no, la state machine termina en `ManifiestoInvalido` sin gastar nada.
- **Fallos:** reintentos con backoff en Transcribe, Lambda y throttling de Bedrock. Si el modelo falla o responde mal, la Lambda usa el reparto proporcional y lo deja anotado en `meta.slidesync`.
- **Falta:** la lectura de slides con un modelo con visión (hoy las slides y bullets vienen en el manifiesto).

## Render de clips

Lo hace el stack de HyperFrames, que se despliega una vez por cuenta y región:

```bash
# Requiere AWS CLI y SAM CLI. Los dos paquetes van en la misma versión.
npx -p hyperframes@0.10.59 -p @hyperframes/aws-lambda@0.10.59 \
  hyperframes lambda deploy --stack-name <stack-de-render> --region us-east-1 --video-arch x86_64
```

A nuestro pipeline se le pasa solo el nombre de ese stack (parámetro `RenderStackName`): el ARN de la state machine y el bucket salen de sus exports. Mientras el pipeline los use, CloudFormation no deja borrar el stack de render.

| Parámetro | Default | Para qué |
| --- | --- | --- |
| `RenderStackName` | vacío | Vacío = no se renderizan clips |
| `RenderFps`, `RenderWidth`, `RenderHeight` | 30, 1080, 1920 | Formato del MP4 |
| `RenderMaxConcurrency` | 8 | Clips a la vez |
| `RenderMaxParallelChunks` | 1 | Trozos por clip. Clips × trozos tiene que entrar en la concurrencia de Lambda de la cuenta |

Con CDK van por contexto (`infra/README.md`); con `deploy.sh`, `RENDER_STACK_NAME`.

La Lambda de render tiene su propio `package.json` (`functions/render/`): el build baja el ffmpeg de Linux x86_64 y verifica su sha256.

## Desplegar

```bash
npm run deploy:pipeline   # build de la Lambda + cloudformation package/deploy + EventBridge en el bucket
```

Crea roles de IAM (uno por pieza, mínimos): pedir el visto bueno antes (CLAUDE.md).

## Probar

```bash
aws s3 cp pipeline/examples/charla-agentcore.manifest.json \
  s3://eco-clip-media-<cuenta>/jobs/charla-agentcore/manifest.json --region us-east-1
aws stepfunctions list-executions --state-machine-arn <arn> --region us-east-1 --max-results 1
```

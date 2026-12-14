# Plan B

| Si falla | Respuesta |
| --- | --- |
| Render en Lambda (HyperFrames) | Servir los MP4 ya renderizados de la charla semilla. Para clips nuevos, exportar desde el navegador. Solo en este caso se permite Remotion (Player + MediaRecorder) y sus skills. |
| Bedrock con 429 o 503 | Cache de guiones por hash del transcript; guion precalculado en la demo; cambiar `BEDROCK_MODEL_ID_*` a `us.amazon.ergo-1.0`, que no pasa por Marketplace. |
| Claude o GPT bloqueados por Marketplace | Usar Ergo en todas las tareas hasta que se habiliten. |
| Transcribe | Transcripción en el navegador para la demo. |
| Backend de Amplify pausado | La demo y el mini-sitio ya leen JSON estático; reactivar con `aws amplifygen3 backend resume --app eco-clip`. |

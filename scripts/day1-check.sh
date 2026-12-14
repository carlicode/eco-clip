#!/usr/bin/env bash
# Pruebas del día 1 y chequeo periódico durante la evaluación.
# 1) Una llamada mínima por Converse a cada modelo candidato.
# 2) Estado del backend de Amplify (se pausa tras 7 días sin uso en el plan Basic).
set -u
REGION=us-east-1
APP=${AMPLIFY_APP:-eco-clip}

echo "Cuenta: $(aws sts get-caller-identity --query Account --output text) · región $REGION"
for m in us.anthropic.claude-sonnet-5-5 us.anthropic.claude-haiku-5-5 us.openai.gpt-5.5 us.amazon.ergo-1.0 us.amazon.nova-2-lite-v1:0; do
  out=$(aws bedrock-runtime converse --region "$REGION" --model-id "$m" \
    --messages '[{"role":"user","content":[{"text":"Responde solo: OK"}]}]' \
    --inference-config '{"maxTokens":400}' \
    --query "join('', output.message.content[].text || [''])" --output text 2>&1)
  if [ $? -eq 0 ]; then echo "OK    $m -> $out"; else echo "FALLA $m -> ${out##*: }"; fi
done

echo
echo "Backend de Amplify ($APP):"
if aws amplifygen3 help >/dev/null 2>&1; then
  aws amplifygen3 backend status --app "$APP" --region "$REGION" 2>&1 | tail -5 \
    || echo "Si está pausado: aws amplifygen3 backend resume --app $APP"
else
  echo "aws amplifygen3 no disponible en esta CLI"
fi

// Catálogo de modelos verificado en us-east-1 el 14-12-2026 con
// `aws bedrock list-foundation-models` y `list-inference-profiles`.
// Precios en USD por millón de tokens. Ergo: AWS Pricing API (perfil us.).
// Claude: tarifa de Anthropic; confirmar la de Bedrock en la consola.
// GPT-5.5: sin precio público en la Pricing API; confirmar en consola.
// Modalidades de entrada (get-foundation-model): Nova 2 Lite texto+imagen+video;
// Claude 5.5 y GPT-5.5 texto+imagen; Ergo solo texto.

export const REGION = "us-east-1" as const;

export type Task = "script" | "slidesync" | "cheap";

export interface ModelInfo {
  id: string;
  label: string;
  inputPerM: number | null;
  outputPerM: number | null;
  vision: boolean; // acepta slides como imagen
  reasoning: boolean; // la respuesta trae un bloque de razonamiento antes del texto
  marketplace: boolean; // requiere suscripción de Marketplace en la primera llamada
}

export const MODELS: Record<string, ModelInfo> = {
  "us.anthropic.claude-sonnet-5-5": {
    id: "us.anthropic.claude-sonnet-5-5",
    label: "Claude Sonnet 5.5",
    inputPerM: 2.0,
    outputPerM: 10.0,
    vision: true,
    reasoning: true,
    marketplace: true,
  },
  "us.anthropic.claude-haiku-5-5": {
    id: "us.anthropic.claude-haiku-5-5",
    label: "Claude Haiku 5.5",
    inputPerM: 0.1,
    outputPerM: 0.5,
    vision: true,
    reasoning: true,
    marketplace: true,
  },
  "us.openai.gpt-5.5": {
    id: "us.openai.gpt-5.5",
    label: "OpenAI GPT-5.5",
    inputPerM: null,
    outputPerM: null,
    vision: true,
    reasoning: true,
    marketplace: true,
  },
  "us.amazon.ergo-1.0": {
    id: "us.amazon.ergo-1.0",
    label: "Amazon Ergo 1.0",
    inputPerM: 1.1,
    outputPerM: 3.3,
    vision: false,
    reasoning: true,
    marketplace: false,
  },
  "us.amazon.nova-2-lite-v1:0": {
    id: "us.amazon.nova-2-lite-v1:0",
    label: "Amazon Nova 2 Lite",
    inputPerM: 0.33,
    outputPerM: 2.75,
    vision: true,
    reasoning: false,
    marketplace: false,
  },
};

const DEFAULTS: Record<Task, string> = {
  script: "us.anthropic.claude-sonnet-5-5",
  slidesync: "us.anthropic.claude-sonnet-5-5",
  cheap: "us.anthropic.claude-haiku-5-5",
};

const ENV_KEY: Record<Task, string> = {
  script: "BEDROCK_MODEL_ID_SCRIPT",
  slidesync: "BEDROCK_MODEL_ID_SLIDESYNC",
  cheap: "BEDROCK_MODEL_ID_CHEAP",
};

/** Modelo para una tarea: variable propia > BEDROCK_MODEL_ID > default. */
export function modelFor(task: Task, env: Record<string, string | undefined> = process.env): string {
  return env[ENV_KEY[task]] || env.BEDROCK_MODEL_ID || DEFAULTS[task];
}

export function costUSD(modelId: string, inputTokens: number, outputTokens: number): number | null {
  const m = MODELS[modelId];
  if (!m || m.inputPerM == null || m.outputPerM == null) return null;
  return (inputTokens * m.inputPerM + outputTokens * m.outputPerM) / 1_000_000;
}

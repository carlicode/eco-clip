import {
  BedrockRuntimeClient,
  ConverseCommand,
  type ContentBlock,
  type Message,
} from "@aws-sdk/client-bedrock-runtime";
import { REGION, modelFor, type Task } from "./models";

// Credenciales: cadena por defecto del SDK (rol de Amplify en la nube, `aws login` en local).
const client = new BedrockRuntimeClient({
  region: REGION,
  maxAttempts: 8,
  retryMode: "adaptive",
});

/**
 * Los modelos con razonamiento (Ergo, Claude 5.5, GPT-5.5) devuelven primero un
 * bloque `reasoningContent` y después el texto. Nunca leer content[0] a ciegas.
 */
export function textFrom(content: ContentBlock[] | undefined): string {
  return (content ?? [])
    .map((b) => ("text" in b && typeof b.text === "string" ? b.text : ""))
    .join("")
    .trim();
}

export interface ConverseResult {
  text: string;
  modelId: string;
  inputTokens: number;
  outputTokens: number;
  stopReason?: string;
}

export async function converse(
  task: Task,
  prompt: string,
  opts: { system?: string; maxTokens?: number } = {},
): Promise<ConverseResult> {
  const modelId = modelFor(task);
  const messages: Message[] = [{ role: "user", content: [{ text: prompt }] }];
  const res = await client.send(
    new ConverseCommand({
      modelId,
      messages,
      system: opts.system ? [{ text: opts.system }] : undefined,
      // Dejar margen: el razonamiento también consume maxTokens.
      inferenceConfig: { maxTokens: opts.maxTokens ?? 16000 },
    }),
  );
  const text = textFrom(res.output?.message?.content);
  if (res.stopReason === "max_tokens" && !text) {
    throw new Error(`${modelId}: maxTokens agotado en el razonamiento, sin texto`);
  }
  return {
    text,
    modelId,
    inputTokens: res.usage?.inputTokens ?? 0,
    outputTokens: res.usage?.outputTokens ?? 0,
    stopReason: res.stopReason,
  };
}

/** Prueba mínima de un modelo, usada por /api/health?deep=1. */
export async function ping(task: Task): Promise<{ ok: boolean; modelId: string; error?: string }> {
  const modelId = modelFor(task);
  try {
    const r = await converse(task, "Responde solo: OK", { maxTokens: 400 });
    return { ok: r.text.length > 0, modelId };
  } catch (e) {
    return { ok: false, modelId, error: e instanceof Error ? e.message : String(e) };
  }
}

// Arma data/charla-agentcore.json a partir de datos reales:
//   transcripción de Amazon Transcribe (con vocabulario de las slides)
//   + slides y marca extraídas del PDF
//   + mapa slide-palabra propuesto por Bedrock y validado por lib/slidesync.ts
//
// Uso: node scripts/build-demo-talk.ts <transcribe.json> [modelId]
// El video (public/media) es el mismo tramo de 2 min; la transcripción calza con él.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { BedrockRuntimeClient, ConverseCommand } from "@aws-sdk/client-bedrock-runtime";
import { wordsFromTranscribe, resolveCues, type Bullet, type Proposal, type Word } from "../lib/slidesync.ts";

const [, , transcriptPath, modelId = "us.amazon.nova-2-lite-v1:0"] = process.argv;

// Correcciones revisadas por una persona: términos que Transcribe no reconoce
// ni con vocabulario personalizado. Es la "edición ligera" del producto.
const CORRECTIONS: Array<[string[], string]> = [
  [["asian", "core"], "AgentCore"],
  [["asian"], "AgentCore"],
  [["ac"], "AgentCore"],
  [["apii"], "API"],
];

function applyCorrections(words: Word[]): { words: Word[]; applied: number } {
  const out: Word[] = [];
  let applied = 0;
  for (let i = 0; i < words.length; i++) {
    const hit = CORRECTIONS.find(([seq]) =>
      seq.every((s, k) => words[i + k]?.text.toLowerCase().replace(/[^\p{L}]/gu, "") === s),
    );
    if (!hit) {
      out.push(words[i]);
      continue;
    }
    const [seq, fix] = hit;
    const last = words[i + seq.length - 1];
    const trailing = last.text.match(/[^\p{L}\p{N}]+$/u)?.[0] ?? "";
    out.push({ text: fix + trailing, start: words[i].start, end: last.end });
    i += seq.length - 1;
    applied++;
  }
  return { words: out, applied };
}

const transcribe = JSON.parse(readFileSync(transcriptPath, "utf8"));
const raw = wordsFromTranscribe(transcribe.results.items);
const { words: corrected, applied } = applyCorrections(raw);

// La charla empieza después de "podemos arrancar"; lo anterior es la transición del meetup.
const startIdx = corrected.findIndex((w) => /^arrancar/i.test(w.text)) + 1;
const words = corrected.slice(startIdx);

const slides = [
  {
    id: "s1",
    title: "Cómo construir un agente que consume cualquier API",
    bullets: [
      { slideId: "s1", bulletId: "b1", text: "Amazon Bedrock AgentCore" },
      { slideId: "s1", bulletId: "b2", text: "Harness + Gateway + Identity" },
      { slideId: "s1", bulletId: "b3", text: "¿Cuándo vale la pena un agente?" },
    ],
  },
  {
    id: "s3",
    title: "Un pedido, varias APIs",
    bullets: [
      { slideId: "s3", bulletId: "b4", text: "Un agente de viajes como caso de prueba" },
      { slideId: "s3", bulletId: "b5", text: "Pedido en lenguaje natural" },
      { slideId: "s3", bulletId: "b6", text: "APIs externas de vuelos y hoteles" },
    ],
  },
  {
    id: "s4",
    title: "La integración tradicional",
    bullets: [{ slideId: "s4", bulletId: "b7", text: "Cada API nueva se vuelve un proyecto de integración" }],
  },
];
const bullets: Bullet[] = slides.flatMap((s) => s.bullets);

const numbered = words.map((w, i) => `${i}:${w.text}`).join(" ");
const prompt = `Tienes la transcripción de una charla con cada palabra numerada y la lista de bullets de sus slides, en orden.
Para cada bullet, indica el índice de la palabra donde el speaker empieza a hablar de esa idea (wordIndexStart) y donde termina (wordIndexEnd).
Reglas: respeta el orden de los bullets; los índices deben crecer; usa solo índices que existan (0 a ${words.length - 1}).
El speaker dice "siguiente diapositiva" o "pasa una más" cuando cambia de slide: úsalo como pista.
Responde SOLO con un arreglo JSON de objetos {"slideId","bulletId","wordIndexStart","wordIndexEnd"}, sin texto adicional.

BULLETS:
${bullets.map((b) => `${b.slideId}/${b.bulletId}: ${b.text}`).join("\n")}

TRANSCRIPCIÓN:
${numbered}`;

const client = new BedrockRuntimeClient({ region: "us-east-1", maxAttempts: 8, retryMode: "adaptive" });
const t0 = Date.now();
const res = await client.send(
  new ConverseCommand({
    modelId,
    messages: [{ role: "user", content: [{ text: prompt }] }],
    inferenceConfig: { maxTokens: 4000, temperature: 0 },
  }),
);
const ms = Date.now() - t0;
const text = (res.output?.message?.content ?? []).map((b) => ("text" in b ? b.text : "")).join("");
let proposal: Proposal[] | null = null;
try {
  proposal = JSON.parse(text.slice(text.indexOf("["), text.lastIndexOf("]") + 1));
} catch {
  proposal = null;
}
const { cues, errors } = resolveCues(bullets, words, proposal);

const at = (re: RegExp, from = 0) => {
  const i = words.findIndex((w, k) => k >= from && re.test(w.text));
  return i >= 0 ? words[i].start : null;
};
// Bordes de slide dichos en voz alta: "pasa una más" -> s3, luego "siguiente diapositiva" -> s4.
const iPasa = words.findIndex((w) => /^pasa$/i.test(w.text));
const iMas = words.findIndex((w, k) => k > iPasa && /^más\W*$/i.test(w.text));
const s3Start = iMas >= 0 ? words[iMas].end : cues.find((c) => c.slideId === "s3")!.at;
const iDiapo = words.findIndex((w) => w.start > s3Start && /^diapositiva/i.test(w.text));
const s4Start = iDiapo >= 0 ? words[iDiapo].end : cues.find((c) => c.slideId === "s4")!.at;
const end = words[words.length - 1].end + 0.5;
const first = words[0].start;

const talk = {
  slug: "charla-agentcore",
  title: "Cómo construir un agente que consume cualquier API",
  speaker: "Matías Santoro y Mateo Fernández",
  event: "AWS AI User Group Argentina · Meetup #2",
  brand: {
    name: "AWS AI User Group Argentina",
    colors: { bg: "#0b1320", fg: "#e7e4df", accent: "#fc9c0c", muted: "#61696f" },
    accent2: "#549ccc",
    fonts: { heading: "'Segoe UI', system-ui, -apple-system, sans-serif", body: "system-ui, -apple-system, 'Segoe UI', sans-serif" },
    radius: 10,
  },
  videoUrl: "/media/charla-agentcore-2min.mp4",
  slides,
  slideStarts: [
    { slideId: "s1", at: 0 },
    { slideId: "s3", at: s3Start },
    { slideId: "s4", at: s4Start },
  ],
  words,
  cues,
  clips: [
    { id: "c1", title: "Un agente que consume cualquier API", hook: "¿Cuándo vale la pena construir un agente?", start: first, end: s3Start, file: "/media/clips/charla-agentcore-c1.mp4" },
    { id: "c2", title: "El agente de viajes", hook: "Un pedido en lenguaje natural, varias APIs", start: s3Start, end: s4Start, file: "/media/clips/charla-agentcore-c2.mp4" },
    { id: "c3", title: "El costo de integrar", hook: "Cada API nueva, un proyecto de integración", start: s4Start, end, file: "/media/clips/charla-agentcore-c3.mp4" },
  ],
  carousel: [
    "Cómo construir un agente que consume cualquier API",
    "Un pedido, varias APIs",
    "La integración tradicional: un proyecto por API",
    "AgentCore Harness: la configuración reemplaza la orquestación",
    "AgentCore Gateway: tus APIs REST como tools MCP",
    "AgentCore Identity: llamadas en nombre del usuario",
    "Cualquier API puede volverse una capacidad del agente",
  ],
  meta: {
    source: "Video y transcripción de 2 min desde el minuto 53:00 del Meetup #2 de AWS AI User Group Argentina, publicados con permiso del equipo.",
    transcribe: { language: "es-US", vocabulary: "eco-clip-agentcore-es", corrections: applied },
    slidesync: {
      model: modelId,
      latencyMs: ms,
      inputTokens: res.usage?.inputTokens ?? 0,
      outputTokens: res.usage?.outputTokens ?? 0,
      validationErrors: errors,
      source: errors.length ? "fallback" : "model",
    },
    builtAt: new Date().toISOString(),
  },
};

mkdirSync("data", { recursive: true });
writeFileSync("data/charla-agentcore.json", JSON.stringify(talk, null, 1));
console.log(JSON.stringify(talk.meta, null, 2));
console.log(cues.map((c) => `${c.at.toFixed(1)}s [${c.source}] ${c.slideId}/${c.bulletId} "${c.text}" <- ${words[c.wordIndex].text}`).join("\n"));
console.log(talk.clips.map((c) => `${c.id} ${c.start.toFixed(1)}-${c.end.toFixed(1)}s ${c.title}`).join("\n"));

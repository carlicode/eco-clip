// Slide-sync: "el modelo propone, el código decide".
// El modelo devuelve en qué palabra empieza cada bullet. Este módulo valida
// la propuesta y, si no sirve, reparte los bullets por tiempo proporcional.
// Sin imports: se prueba con `node --test` directamente.

export interface Word {
  text: string;
  start: number; // segundos
  end: number;
}

export interface Bullet {
  slideId: string;
  bulletId: string;
  text: string;
}

export interface Proposal {
  slideId: string;
  bulletId: string;
  wordIndexStart: number;
  wordIndexEnd: number;
}

export interface Cue extends Bullet {
  at: number; // segundo en que aparece el bullet
  wordIndex: number;
  source: "model" | "fallback";
}

/** Convierte la salida de Amazon Transcribe (results.items) en palabras con tiempo. */
export function wordsFromTranscribe(
  items: Array<{ type: string; start_time?: string; end_time?: string; alternatives: Array<{ content: string }> }>,
): Word[] {
  const words: Word[] = [];
  for (const it of items) {
    const content = it.alternatives[0]?.content ?? "";
    if (it.type === "punctuation") {
      // La puntuación no trae tiempos: se pega a la palabra anterior.
      if (words.length) words[words.length - 1].text += content;
      continue;
    }
    words.push({ text: content, start: parseFloat(it.start_time ?? "0"), end: parseFloat(it.end_time ?? "0") });
  }
  return words;
}

/** Devuelve los problemas de la propuesta; vacío si es válida. */
export function validate(bullets: Bullet[], proposal: Proposal[], wordCount: number): string[] {
  const errors: string[] = [];
  if (proposal.length !== bullets.length) {
    errors.push(`se esperaban ${bullets.length} bullets y llegaron ${proposal.length}`);
    return errors;
  }
  let prev = -1;
  proposal.forEach((p, i) => {
    const b = bullets[i];
    if (p.slideId !== b.slideId || p.bulletId !== b.bulletId) errors.push(`orden o id distinto en #${i}`);
    if (!Number.isInteger(p.wordIndexStart) || p.wordIndexStart < 0 || p.wordIndexStart >= wordCount)
      errors.push(`índice fuera de rango en #${i}`);
    if (p.wordIndexEnd < p.wordIndexStart) errors.push(`fin antes del inicio en #${i}`);
    if (p.wordIndexStart < prev) errors.push(`no monótono en #${i}`);
    prev = p.wordIndexStart;
  });
  return errors;
}

/** Reparte los bullets de forma uniforme a lo largo del audio. */
export function fallback(bullets: Bullet[], words: Word[]): Cue[] {
  const n = bullets.length;
  return bullets.map((b, i) => {
    const wordIndex = Math.min(words.length - 1, Math.floor((i * words.length) / Math.max(n, 1)));
    return { ...b, wordIndex, at: words[wordIndex]?.start ?? 0, source: "fallback" as const };
  });
}

export function resolveCues(
  bullets: Bullet[],
  words: Word[],
  proposal: Proposal[] | null,
): { cues: Cue[]; errors: string[] } {
  if (!proposal) return { cues: fallback(bullets, words), errors: ["sin propuesta del modelo"] };
  const errors = validate(bullets, proposal, words.length);
  if (errors.length) return { cues: fallback(bullets, words), errors };
  return {
    cues: proposal.map((p, i) => ({
      ...bullets[i],
      wordIndex: p.wordIndexStart,
      at: words[p.wordIndexStart].start,
      source: "model" as const,
    })),
    errors: [],
  };
}

/** Agrupa palabras en subtítulos de 1 a 4 palabras, cortando por pausas o puntuación. */
export function captionGroups(words: Word[], maxWords = 4, maxGap = 0.8): Word[][] {
  const groups: Word[][] = [];
  let cur: Word[] = [];
  for (const w of words) {
    const last = cur[cur.length - 1];
    const gap = last ? w.start - last.end : 0;
    if (cur.length >= maxWords || gap > maxGap) {
      groups.push(cur);
      cur = [];
    }
    cur.push(w);
    if (/[.!?…]$/.test(w.text)) {
      groups.push(cur);
      cur = [];
    }
  }
  if (cur.length) groups.push(cur);
  return groups;
}

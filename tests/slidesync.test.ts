import { test } from "node:test";
import assert from "node:assert/strict";
import { wordsFromTranscribe, validate, resolveCues, captionGroups, type Bullet } from "../lib/slidesync.ts";

const items = [
  { type: "pronunciation", start_time: "0.0", end_time: "0.4", alternatives: [{ content: "Hola" }] },
  { type: "punctuation", alternatives: [{ content: "," }] },
  { type: "pronunciation", start_time: "0.5", end_time: "0.9", alternatives: [{ content: "mundo" }] },
  { type: "punctuation", alternatives: [{ content: "." }] },
  { type: "pronunciation", start_time: "2.0", end_time: "2.3", alternatives: [{ content: "Primer" }] },
  { type: "pronunciation", start_time: "2.4", end_time: "2.8", alternatives: [{ content: "punto" }] },
];
const bullets: Bullet[] = [
  { slideId: "s1", bulletId: "b1", text: "Saludo" },
  { slideId: "s1", bulletId: "b2", text: "Primer punto" },
];

test("la puntuación se pega a la palabra anterior", () => {
  const w = wordsFromTranscribe(items);
  assert.equal(w.length, 4);
  assert.equal(w[0].text, "Hola,");
  assert.equal(w[1].text, "mundo.");
  assert.equal(w[2].start, 2.0);
});

test("una propuesta válida se respeta", () => {
  const w = wordsFromTranscribe(items);
  const { cues, errors } = resolveCues(bullets, w, [
    { slideId: "s1", bulletId: "b1", wordIndexStart: 0, wordIndexEnd: 1 },
    { slideId: "s1", bulletId: "b2", wordIndexStart: 2, wordIndexEnd: 3 },
  ]);
  assert.deepEqual(errors, []);
  assert.equal(cues[1].at, 2.0);
  assert.equal(cues[1].source, "model");
});

test("índices fuera de rango o no monótonos activan el fallback", () => {
  const w = wordsFromTranscribe(items);
  assert.ok(validate(bullets, [
    { slideId: "s1", bulletId: "b1", wordIndexStart: 3, wordIndexEnd: 3 },
    { slideId: "s1", bulletId: "b2", wordIndexStart: 1, wordIndexEnd: 1 },
  ], w.length).some((e) => e.includes("monótono")));
  const { cues } = resolveCues(bullets, w, [
    { slideId: "s1", bulletId: "b1", wordIndexStart: 0, wordIndexEnd: 0 },
    { slideId: "s1", bulletId: "b2", wordIndexStart: 99, wordIndexEnd: 99 },
  ]);
  assert.ok(cues.every((c) => c.source === "fallback"));
});

test("sin propuesta, se reparte por tiempo", () => {
  const w = wordsFromTranscribe(items);
  const { cues } = resolveCues(bullets, w, null);
  assert.equal(cues[0].wordIndex, 0);
  assert.equal(cues[1].wordIndex, 2);
});

test("los subtítulos cortan por puntuación y pausas", () => {
  const groups = captionGroups(wordsFromTranscribe(items));
  assert.deepEqual(groups.map((g) => g.map((x) => x.text).join(" ")), ["Hola, mundo.", "Primer punto"]);
});

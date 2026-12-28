import { test } from "node:test";
import assert from "node:assert/strict";
import { deepCheckAllowed } from "../lib/health.ts";

test("sin secreto configurado, el chequeo profundo queda apagado", () => {
  assert.equal(deepCheckAllowed("cualquiera", undefined), false);
  assert.equal(deepCheckAllowed("cualquiera", ""), false);
});

test("sin clave en el pedido, se rechaza", () => {
  assert.equal(deepCheckAllowed(null, "s3creto"), false);
  assert.equal(deepCheckAllowed(undefined, "s3creto"), false);
  assert.equal(deepCheckAllowed("", "s3creto"), false);
});

test("clave distinta o de otro largo, se rechaza", () => {
  assert.equal(deepCheckAllowed("s3cretx", "s3creto"), false);
  assert.equal(deepCheckAllowed("s3creto-largo", "s3creto"), false);
});

test("clave correcta, se permite", () => {
  assert.equal(deepCheckAllowed("s3creto", "s3creto"), true);
});

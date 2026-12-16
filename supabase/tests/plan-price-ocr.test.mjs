import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";

const source = readFileSync(new URL("../functions/gemini-plan-price-ocr/index.ts", import.meta.url), "utf8");
const start = new Function("Deno", "fetch", stripTypeScriptTypes(source.replace(/^import "jsr:.*";/m, "")));
const success = { choices: [{ message: { content: JSON.stringify({ rows: [{ band: "59+", per_life: 123.45, total: null, lives: null }] }) } }] };
const reply = rows => ({ choices: [{ message: { content: JSON.stringify({ rows }) } }] });

function setup(replies, catalogStatus = 200) {
  let handler;
  const calls = [];
  const env = { OPENAI_API_KEY: "fake", OPENAI_OCR_MODEL: "custom" };
  start({ serve(fn) { handler = fn; }, env: { get: key => env[key] } }, async (url, options) => {
    if (url === "https://api.openai.com/v1/models") {
      return Response.json({ data: ["new-model", "gpt-4o-mini", "new-model"].map(id => ({ id })) }, { status: catalogStatus });
    }
    calls.push(JSON.parse(options.body).model);
    const [status, body] = replies.shift();
    return Response.json(body, { status });
  });
  const run = () => handler(new Request("https://example.test", {
    method: "POST", body: JSON.stringify({ imageBase64: "YWJj", mimeType: "image/png" })
  }));
  return { calls, run };
}

for (const [status, error] of [[403, { code: "model_not_found" }], [400, { message: "This model does not support image_url" }]]) {
  test("troca de modelo após " + status + " e reutiliza o que funcionou", async () => {
    const { calls, run } = setup([[status, { error }], [200, success], [200, success]]);
    assert.deepEqual(await (await run()).json(), { ok: true, prices: { "59+": 123.45 }, count: 1 });
    assert.equal((await run()).status, 200);
    assert.deepEqual(calls, ["gpt-4o-mini", "new-model", "new-model"]);
  });
}

for (const status of [400, 401, 403, 429]) {
  test("sem nova tentativa para erro geral " + status, async () => {
    const { calls, run } = setup([[status, { error: { code: status === 400 ? "invalid_image" : "denied" } }]]);
    assert.equal((await run()).status, status === 429 ? 429 : 502);
    assert.equal(calls.length, 1);
  });
}

test("usa o valor por vida e divide o total pelas vidas quando não há valor por vida", async () => {
  const { run } = setup([[200, reply([
    { band: "0-18", per_life: 469.3, total: 938.6, lives: 2 },
    { band: "24-28", per_life: null, total: 1454.82, lives: 2 },
    { band: "29-33", per_life: null, total: 807.43, lives: 1 },
    { band: "44-48", per_life: 1198.01, total: null, lives: null }
  ])]]);
  assert.deepEqual((await (await run()).json()).prices, { "0-18": 469.3, "24-28": 727.41, "29-33": 807.43, "44-48": 1198.01 });
});

test("permite modelo configurado sem leitura do catálogo", async () => {
  const { calls, run } = setup([[200, success]], 403);
  assert.equal((await run()).status, 200);
  assert.deepEqual(calls, ["custom"]);
});

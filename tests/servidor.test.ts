import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarServidor } from "../src/servidor.ts";
import { ENTRADA_DEMO } from "../src/demo.ts";

let base = ""; let servidor: ReturnType<typeof criarServidor>;
before(async () => {
  servidor = criarServidor();
  await new Promise<void>((ok) => servidor.listen(0, "127.0.0.1", ok));
  const endereco = servidor.address() as { port: number };
  base = `http://127.0.0.1:${endereco.port}`;
});
after(() => servidor.close());

test("health responde agente e porta", async () => {
  const r = await (await fetch(base + "/api/health")).json() as any;
  assert.equal(r.ok, true); assert.equal(r.agente, "ara769"); assert.equal(r.porta, 7690);
});
test("demo da API libera troca", async () => {
  const r = await (await fetch(base + "/api/demo")).json() as any;
  assert.equal(r.podeTrocar, true); assert.equal(r.destino, "verde");
});
test("POST /api/simular bloqueia destino doente e rejeita JSON ruim", async () => {
  const e = structuredClone(ENTRADA_DEMO); e.ambientes[1].taxaErroPct = 9;
  const r = await (await fetch(base + "/api/simular", { method: "POST", body: JSON.stringify(e) })).json() as any;
  assert.equal(r.podeTrocar, false);
  const ruim = await fetch(base + "/api/simular", { method: "POST", body: "{" });
  assert.equal(ruim.status, 400);
});
test("página é a cabine de manobra com os dois vagões", async () => {
  const html = await (await fetch(base + "/")).text();
  assert.ok(html.includes("chave de desvio"));
  assert.ok(html.includes("vagao azul") || html.includes("AZUL") || html.includes("azul"));
  assert.ok(html.includes("semaforo"));
});

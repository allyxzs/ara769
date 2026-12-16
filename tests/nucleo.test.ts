import { test } from "node:test";
import assert from "node:assert/strict";
import { avaliar, simular } from "../src/nucleo.ts";
import { ENTRADA_DEMO, relatorioDemo } from "../src/demo.ts";
import { graficoSVG } from "../src/grafico.ts";

test("demo libera a troca com downtime zero", () => {
  const r = relatorioDemo();
  assert.equal(r.podeTrocar, true);
  assert.equal(r.downtimeSegundos, 0);
  assert.equal(r.trafegoDepois.verde, 100);
  assert.equal(r.trafegoDepois.azul, 0);
});
test("check crítico falhando bloqueia e mantém tráfego", () => {
  const e = structuredClone(ENTRADA_DEMO);
  e.ambientes[1].checks[0].ok = false;
  const r = simular(e);
  assert.equal(r.podeTrocar, false);
  assert.equal(r.trafegoDepois.azul, 100);
  assert.ok(r.bloqueios.some((b) => b.includes("crítico")));
});
test("taxa de erro acima do limiar bloqueia", () => {
  const e = structuredClone(ENTRADA_DEMO);
  e.ambientes[1].taxaErroPct = 4.2;
  assert.equal(simular(e).podeTrocar, false);
});
test("p95 acima do limiar bloqueia; check não crítico não bloqueia", () => {
  const e = structuredClone(ENTRADA_DEMO);
  e.ambientes[1].p95Ms = 900;
  assert.equal(simular(e).podeTrocar, false);
  const e2 = structuredClone(ENTRADA_DEMO);
  e2.ambientes[1].checks[2].ok = false;
  assert.equal(simular(e2).podeTrocar, true);
});
test("rollback é o caminho inverso a partir do verde", () => {
  const e = structuredClone(ENTRADA_DEMO);
  e.ativo = "verde";
  const r = simular(e);
  assert.equal(r.destino, "azul");
  assert.equal(r.trafegoDepois.azul, 100);
  assert.ok(r.janelaRollbackMin > 0);
});
test("avaliar penaliza CPU alta e zero réplicas", () => {
  const a = structuredClone(ENTRADA_DEMO.ambientes[1]);
  a.cpuPct = 97; a.replicas = 0;
  const av = avaliar(a);
  assert.equal(av.saudavel, false);
  assert.ok(av.nota < 60);
});
test("demo e gráfico são determinísticos", () => {
  assert.deepEqual(relatorioDemo(), relatorioDemo());
  assert.equal(graficoSVG(), graficoSVG());
  assert.ok(graficoSVG().includes("nota 100/100"));
});

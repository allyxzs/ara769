import { simular, type Entrada, type Relatorio } from "./nucleo.ts";

// Demo determinística offline (referência fixa: 2026-12-16).
export const ENTRADA_DEMO: Entrada = {
  ativo: "azul", limiarErroPct: 1, limiarP95Ms: 500,
  ambientes: [
    { nome: "azul", versao: "v1.4.2", replicas: 3, taxaErroPct: 0.4, p95Ms: 210, cpuPct: 46,
      checks: [
        { nome: "http /healthz", critico: true, ok: true, latenciaMs: 12 },
        { nome: "banco de dados", critico: true, ok: true, latenciaMs: 38 },
        { nome: "fila de jobs", critico: false, ok: true, latenciaMs: 55 },
      ] },
    { nome: "verde", versao: "v1.5.0", replicas: 3, taxaErroPct: 0.2, p95Ms: 180, cpuPct: 31,
      checks: [
        { nome: "http /healthz", critico: true, ok: true, latenciaMs: 9 },
        { nome: "banco de dados", critico: true, ok: true, latenciaMs: 33 },
        { nome: "fila de jobs", critico: false, ok: true, latenciaMs: 47 },
        { nome: "smoke test checkout", critico: true, ok: true, latenciaMs: 240 },
      ] },
  ],
};
export function relatorioDemo(): Relatorio { return simular(ENTRADA_DEMO); }

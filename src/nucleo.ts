// Núcleo do Blue-Green Manager: avalia saúde dos ambientes azul/verde,
// decide se a chave de desvio pode virar e monta o plano de troca/rollback.
export interface Check { nome: string; critico: boolean; ok: boolean; latenciaMs: number }
export interface Ambiente {
  nome: "azul" | "verde"; versao: string; replicas: number;
  checks: Check[]; taxaErroPct: number; p95Ms: number; cpuPct: number;
}
export interface Entrada { ativo: "azul" | "verde"; ambientes: Ambiente[]; limiarErroPct?: number; limiarP95Ms?: number }
export interface Avaliacao {
  nome: string; versao: string; saudavel: boolean; nota: number;
  checksOk: number; checksTotal: number; motivos: string[];
}
export interface Relatorio {
  ativo: string; destino: string; podeTrocar: boolean; bloqueios: string[];
  avaliacoes: Avaliacao[]; trafegoAntes: Record<string, number>;
  trafegoDepois: Record<string, number>; downtimeSegundos: number;
  janelaRollbackMin: number; passos: string[]; eventos: string[];
}

export function avaliar(a: Ambiente, limiarErro = 1, limiarP95 = 500): Avaliacao {
  const motivos: string[] = [];
  let nota = 100;
  for (const c of a.checks) {
    if (!c.ok && c.critico) { motivos.push(`check crítico falhando: ${c.nome}`); nota -= 40; }
    else if (!c.ok) { motivos.push(`check não crítico falhando: ${c.nome}`); nota -= 10; }
    if (c.latenciaMs > 1000) { motivos.push(`check lento: ${c.nome} (${c.latenciaMs} ms)`); nota -= 5; }
  }
  if (a.taxaErroPct > limiarErro) { motivos.push(`taxa de erro ${a.taxaErroPct}% acima do limiar ${limiarErro}%`); nota -= 25; }
  if (a.p95Ms > limiarP95) { motivos.push(`p95 ${a.p95Ms} ms acima do limiar ${limiarP95} ms`); nota -= 15; }
  if (a.cpuPct > 85) { motivos.push(`CPU em ${a.cpuPct}% — sem folga para receber o tráfego`); nota -= 15; }
  if (a.replicas < 1) { motivos.push("nenhuma réplica pronta"); nota -= 50; }
  nota = Math.max(0, nota);
  const criticoFalhando = a.checks.some((c) => c.critico && !c.ok);
  return {
    nome: a.nome, versao: a.versao, nota,
    saudavel: !criticoFalhando && a.taxaErroPct <= limiarErro && a.p95Ms <= limiarP95 && a.replicas >= 1,
    checksOk: a.checks.filter((c) => c.ok).length, checksTotal: a.checks.length, motivos,
  };
}

export function simular(e: Entrada): Relatorio {
  const limiarErro = e.limiarErroPct ?? 1, limiarP95 = e.limiarP95Ms ?? 500;
  const avaliacoes = e.ambientes.map((a) => avaliar(a, limiarErro, limiarP95));
  const destino = e.ativo === "azul" ? "verde" : "azul";
  const alvo = avaliacoes.find((a) => a.nome === destino);
  const atual = avaliacoes.find((a) => a.nome === e.ativo);
  const bloqueios: string[] = [];
  if (!alvo) bloqueios.push(`ambiente ${destino} não encontrado`);
  else if (!alvo.saudavel) bloqueios.push(...alvo.motivos.filter((m) => !m.includes("não crítico")));
  const podeTrocar = bloqueios.length === 0;
  const trafegoAntes: Record<string, number> = { azul: e.ativo === "azul" ? 100 : 0, verde: e.ativo === "verde" ? 100 : 0 };
  const trafegoDepois: Record<string, number> = podeTrocar
    ? { azul: destino === "azul" ? 100 : 0, verde: destino === "verde" ? 100 : 0 }
    : { ...trafegoAntes };
  const passos = podeTrocar ? [
    `1. health checks do ${destino} verdes (${alvo!.checksOk}/${alvo!.checksTotal})`,
    `2. virar a chave de desvio: tráfego ${e.ativo} → ${destino} de uma vez (troca atômica no balanceador)`,
    `3. observar taxa de erro e p95 por 10 min com o ${e.ativo} ainda quente`,
    `4. se algo degradar, rollback = virar a chave de volta (segundos, sem redeploy)`,
    `5. após a janela, drenar e desligar o ${e.ativo} ${atual?.versao ?? ""}`,
  ] : [
    `1. NÃO virar a chave: corrigir os bloqueios do ${destino}`,
    `2. manter 100% do tráfego no ${e.ativo} ${atual?.versao ?? ""}`,
    "3. repetir os health checks e reavaliar",
  ];
  return {
    ativo: e.ativo, destino, podeTrocar, bloqueios, avaliacoes,
    trafegoAntes, trafegoDepois,
    downtimeSegundos: podeTrocar ? 0 : -1,
    janelaRollbackMin: podeTrocar ? 30 : 0,
    passos,
    eventos: [
      `ativo=${e.ativo} (${atual?.versao}) nota ${atual?.nota}`,
      `destino=${destino} (${alvo?.versao}) nota ${alvo?.nota} checks ${alvo?.checksOk}/${alvo?.checksTotal}`,
      podeTrocar ? "sinal verde: troca liberada, downtime estimado 0 s" : `sinal vermelho: ${bloqueios.length} bloqueio(s)`,
    ],
  };
}

export function resumoTexto(r: Relatorio): string {
  const linhas = [
    "ARA 769 — Blue-Green Manager (chave de desvio)",
    `Ativo: ${r.ativo} · destino: ${r.destino} · troca ${r.podeTrocar ? "LIBERADA" : "BLOQUEADA"}`,
  ];
  for (const a of r.avaliacoes)
    linhas.push(`  ${a.nome} ${a.versao}: nota ${a.nota}/100 · checks ${a.checksOk}/${a.checksTotal} · ${a.saudavel ? "saudável" : "NÃO saudável"}` +
      (a.motivos.length ? `\n    - ${a.motivos.join("\n    - ")}` : ""));
  linhas.push(`Tráfego antes: azul ${r.trafegoAntes.azul}% / verde ${r.trafegoAntes.verde}%`);
  linhas.push(`Tráfego depois: azul ${r.trafegoDepois.azul}% / verde ${r.trafegoDepois.verde}%`);
  linhas.push(r.podeTrocar
    ? `Downtime estimado: 0 s · janela de rollback: ${r.janelaRollbackMin} min (ambiente antigo quente)`
    : `Bloqueios: ${r.bloqueios.join("; ")}`);
  linhas.push("Plano:", ...r.passos.map((p) => "  " + p));
  return linhas.join("\n") + "\n";
}

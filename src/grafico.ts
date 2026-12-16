import { relatorioDemo } from "./demo.ts";

// Gráfico determinístico: os dois vagões lado a lado, nota como carga.
export function graficoSVG(): string {
  const r = relatorioDemo();
  const cores: Record<string, string> = { azul: "#2563eb", verde: "#2e7d5b" };
  const p = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="360" viewBox="0 0 720 360">`,
    `<rect width="720" height="360" fill="#1a1d20"/>`,
    `<text x="24" y="38" font-family="monospace" font-size="19" fill="#ece5d3">ARA 769 — nota de saúde dos vagões (demo)</text>`,
    `<text x="24" y="62" font-family="monospace" font-size="13" fill="#a8a294">ativo ${r.ativo} → destino ${r.destino} · troca ${r.podeTrocar ? "liberada" : "bloqueada"} · downtime ${r.downtimeSegundos} s</text>`,
  ];
  r.avaliacoes.forEach((a, i) => {
    const x = 110 + i * 300, largura = Math.round(a.nota * 2.2);
    p.push(`<rect x="${x}" y="130" width="240" height="86" rx="8" fill="${cores[a.nome]}"/>`);
    p.push(`<rect x="${x}" y="130" width="${largura}" height="86" rx="8" fill="#ece5d3" opacity="0.28"/>`);
    p.push(`<circle cx="${x + 45}" cy="238" r="20" fill="#111" stroke="#8b8578" stroke-width="5"/>`);
    p.push(`<circle cx="${x + 195}" cy="238" r="20" fill="#111" stroke="#8b8578" stroke-width="5"/>`);
    p.push(`<text x="${x + 120}" y="168" text-anchor="middle" font-family="monospace" font-size="22" fill="#fff">${a.nome} ${a.versao}</text>`);
    p.push(`<text x="${x + 120}" y="196" text-anchor="middle" font-family="monospace" font-size="16" fill="#fff">nota ${a.nota}/100 · checks ${a.checksOk}/${a.checksTotal}</text>`);
    p.push(`<text x="${x + 120}" y="292" text-anchor="middle" font-family="monospace" font-size="14" fill="#a8a294">tráfego ${r.trafegoAntes[a.nome]}% → ${r.trafegoDepois[a.nome]}%</text>`);
  });
  p.push(`<rect x="40" y="256" width="640" height="6" fill="#8b8578"/>`);
  for (let x = 55; x < 680; x += 42) p.push(`<rect x="${x}" y="250" width="10" height="20" fill="#4a3a28"/>`);
  p.push("</svg>", "");
  return p.join("\n");
}

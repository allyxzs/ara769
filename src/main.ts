import { readFileSync } from "node:fs";
import { simular, resumoTexto, type Entrada } from "./nucleo.ts";
import { relatorioDemo } from "./demo.ts";
import { graficoSVG } from "./grafico.ts";
import { servir, PORTA } from "./servidor.ts";

export const VERSAO = "1.0.0";
const USO = `ARA 769 — Blue-Green Manager (chave de desvio)
Dois ambientes, troca instantânea, zero downtime. Nada sai da máquina.

Uso:
  ara769 demo                      simulação determinística do exemplo
  ara769 simular <arquivo.json>    avalia health checks e decide a troca
  ara769 simular <arquivo> --json  relatório em JSON
  ara769 grafico                   SVG dos vagões da demo (stdout)
  ara769 serve                     interface web em http://127.0.0.1:${PORTA}
  ara769 --version | --help
`;
const [comando, ...resto] = process.argv.slice(2);
switch (comando) {
  case undefined: case "--help": case "-h": process.stdout.write(USO); break;
  case "--version": case "-v": console.log("ara769", VERSAO); break;
  case "demo": process.stdout.write(resumoTexto(relatorioDemo())); break;
  case "grafico": process.stdout.write(graficoSVG()); break;
  case "serve": servir(); break;
  case "simular": {
    const arquivo = resto.find((a) => !a.startsWith("--"));
    if (!arquivo) { console.error("informe o arquivo JSON de ambientes"); process.exit(1); }
    const rel = simular(JSON.parse(readFileSync(arquivo, "utf8")) as Entrada);
    if (resto.includes("--json")) console.log(JSON.stringify(rel, null, 2));
    else process.stdout.write(resumoTexto(rel));
    if (!rel.podeTrocar) process.exit(2);
    break;
  }
  default: console.error("comando desconhecido:", comando); process.stdout.write(USO); process.exit(1);
}

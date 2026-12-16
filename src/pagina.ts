import { ENTRADA_DEMO } from "./demo.ts";

// UI-objeto: cabine de manobra ferroviária — semáforo, chave de desvio
// de trilhos e dois vagões (azul/verde) sobre a bifurcação.
export function paginaHTML(): string {
  const demo = JSON.stringify(ENTRADA_DEMO);
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<title>ARA 769 — Blue-Green Manager</title>
<style>
 body{margin:0;background:#14161a;color:#ece5d3;font-family:Georgia,serif}
 header{padding:22px 30px 6px;display:flex;gap:18px;align-items:center}
 h1{font-size:28px;margin:0;letter-spacing:.5px} .sub{color:#a8a294;font-style:italic}
 .cabine{margin:16px 30px;background:#1e2126;border:3px solid #3a3f47;border-radius:10px;padding:20px;box-shadow:inset 0 0 60px #000}
 .cena{display:flex;gap:24px;align-items:flex-end}
 .semaforo{background:#101216;border:2px solid #3a3f47;border-radius:14px;padding:14px 12px;text-align:center}
 .luz{width:44px;height:44px;border-radius:50%;margin:8px auto;background:#2a2d33;border:3px solid #000}
 .luz.vermelha.on{background:#d43a2e;box-shadow:0 0 26px #d43a2e}
 .luz.verde.on{background:#37b24d;box-shadow:0 0 26px #37b24d}
 .palco{flex:1}
 .vagoes{display:flex;gap:36px;justify-content:center}
 .vagao{width:250px;border-radius:10px;padding:14px 16px;color:#fff;position:relative;transition:transform .8s,opacity .8s}
 .vagao.azul{background:#1d4e9e}.vagao.verde{background:#20613f}
 .vagao.fora{opacity:.45;transform:translateY(10px) scale(.96)}
 .vagao h2{margin:0;font-size:22px}.vagao .rodas{display:flex;justify-content:space-between;margin-top:12px}
 .roda{width:38px;height:38px;border-radius:50%;background:#0c0d0f;border:5px solid #8b8578}
 .placa{background:#ece5d3;color:#222;display:inline-block;padding:2px 10px;border-radius:3px;font-family:monospace;font-weight:bold}
 .trilho{height:8px;background:repeating-linear-gradient(90deg,#8b8578 0 10px,#4a3a28 10px 42px);margin:14px 0 4px;border-radius:4px}
 .chave{text-align:center;margin-top:18px}
 button{background:#8a6d2f;color:#fff;border:2px solid #c9a44a;border-radius:8px;padding:12px 22px;font-size:17px;cursor:pointer;font-family:inherit}
 button:hover{background:#a5833a} button:disabled{opacity:.4;cursor:default}
 .alavanca{display:inline-block;width:12px;height:86px;background:#8b8578;border-radius:6px;transform-origin:bottom center;transition:transform .7s;vertical-align:bottom;margin-right:18px;position:relative}
 .alavanca::before{content:"";position:absolute;top:-26px;left:-9px;width:30px;height:30px;border-radius:50%;background:#d43a2e;border:3px solid #7a1d16}
 .alavanca.virada{transform:rotate(38deg)}
 table{width:100%;border-collapse:collapse;margin-top:16px;font-family:monospace;font-size:14px}
 td,th{border-bottom:1px solid #3a3f47;padding:7px 10px;text-align:left}
 .ok{color:#69db7c}.ruim{color:#ff8787}
 #resultado{white-space:pre-wrap;background:#101216;border:1px solid #3a3f47;border-radius:8px;padding:16px;margin:16px 30px 30px;font-family:monospace;font-size:14px}
</style></head><body>
<header><div><h1>ARA 769 · Blue-Green Manager</h1>
<div class="sub">cabine de manobra — dois vagões, uma chave de desvio, zero downtime · 127.0.0.1:7690</div></div></header>
<div class="cabine"><div class="cena">
 <div class="semaforo"><div class="luz vermelha" id="luzVermelha"></div><div class="luz verde" id="luzVerde"></div><div>sinal da<br>troca</div></div>
 <div class="palco"><div class="vagoes" id="vagoes"></div><div class="trilho"></div>
 <div style="text-align:center;color:#a8a294">bifurcação: o tráfego segue o trilho que a chave aponta</div></div>
</div>
<div class="chave"><span class="alavanca" id="alavanca"></span>
<button id="btnChecks">Rodar health checks</button>
<button id="btnTrocar" disabled>Virar a chave (trocar)</button>
<button id="btnRollback" disabled>Rollback</button></div>
<table id="tabela"></table></div>
<div id="resultado">Rode os health checks para acender o semáforo.</div>
<script>
const entrada = ${demo};
let rel = null, trocou = false;
const $ = (id) => document.getElementById(id);
function desenharVagoes(ativo){
  $("vagoes").innerHTML = entrada.ambientes.map(a =>
    '<div class="vagao '+a.nome+(a.nome===ativo?'':' fora')+'"><span class="placa">'+a.nome.toUpperCase()+'</span>'+
    '<h2>'+a.versao+'</h2><div>'+a.replicas+' réplicas · erro '+a.taxaErroPct+'% · p95 '+a.p95Ms+' ms · CPU '+a.cpuPct+'%</div>'+
    '<div>'+(a.nome===ativo?'🚦 recebendo 100% do tráfego':'aguardando na via lateral')+'</div>'+
    '<div class="rodas"><div class="roda"></div><div class="roda"></div></div></div>').join("");
}
desenharVagoes(entrada.ativo);
$("btnChecks").onclick = async () => {
  const r = await fetch("/api/simular",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(entrada)});
  rel = await r.json();
  $("luzVerde").className = "luz verde" + (rel.podeTrocar ? " on" : "");
  $("luzVermelha").className = "luz vermelha" + (rel.podeTrocar ? "" : " on");
  $("btnTrocar").disabled = !rel.podeTrocar || trocou;
  $("tabela").innerHTML = "<tr><th>vagão</th><th>nota</th><th>checks</th><th>saúde</th><th>motivos</th></tr>" +
    rel.avaliacoes.map(a=>"<tr><td>"+a.nome+" "+a.versao+"</td><td>"+a.nota+"/100</td><td>"+a.checksOk+"/"+a.checksTotal+
    "</td><td class='"+(a.saudavel?"ok":"ruim")+"'>"+(a.saudavel?"saudável":"não saudável")+"</td><td>"+(a.motivos.join("; ")||"—")+"</td></tr>").join("");
  $("resultado").textContent = rel.eventos.join("\\n") + "\\n\\nPlano:\\n" + rel.passos.join("\\n");
};
$("btnTrocar").onclick = () => {
  trocou = true; $("alavanca").classList.add("virada");
  desenharVagoes(rel.destino); $("btnTrocar").disabled = true; $("btnRollback").disabled = false;
  $("resultado").textContent = "Chave virada: tráfego agora no " + rel.destino + ". Downtime: 0 s. " +
    "O vagão antigo fica quente por " + rel.janelaRollbackMin + " min para rollback instantâneo.";
};
$("btnRollback").onclick = () => {
  trocou = false; $("alavanca").classList.remove("virada");
  desenharVagoes(rel.ativo); $("btnRollback").disabled = true; $("btnTrocar").disabled = false;
  $("resultado").textContent = "Rollback feito: chave de volta, tráfego no " + rel.ativo + " em segundos, sem redeploy.";
};
</script></body></html>`;
}

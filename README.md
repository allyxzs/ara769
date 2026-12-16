# ARA 769 — Blue-Green Manager

![demo](assets/demo.gif)

<img src="assets/logo.svg" width="96" alt="logo ARA 769">

**Dois ambientes, troca instantânea, zero downtime — a cabine de manobra decide se a chave pode virar.**

O ARA 769 (TypeScript, só stdlib do Node, zero dependências) simula um deploy blue-green: avalia os health checks, a taxa de erro, o p95 e a CPU dos ambientes **azul** e **verde**, acende o semáforo só quando o destino está saudável e monta o plano completo — troca atômica de 100% do tráfego, observação com o ambiente antigo quente e rollback virando a chave de volta, sem redeploy. Se algo bloqueia (check crítico falhando, erro ou p95 acima do limiar, sem réplicas), ele diz exatamente o quê e mantém o tráfego onde está. Tudo local e determinístico: sem nuvem, sem telemetria.

![print da cabine de manobra](assets/print.png)

## Exemplo real (demo)

`./bin/ara769 demo` avalia azul v1.4.2 (ativo) e verde v1.5.0 (candidato):

```text
ARA 769 — Blue-Green Manager (chave de desvio)
Ativo: azul · destino: verde · troca LIBERADA
  azul v1.4.2: nota 100/100 · checks 3/3 · saudável
  verde v1.5.0: nota 100/100 · checks 4/4 · saudável
Tráfego antes: azul 100% / verde 0%
Tráfego depois: azul 0% / verde 100%
Downtime estimado: 0 s · janela de rollback: 30 min (ambiente antigo quente)
Plano:
  1. health checks do verde verdes (4/4)
  2. virar a chave de desvio: tráfego azul → verde de uma vez (troca atômica no balanceador)
  3. observar taxa de erro e p95 por 10 min com o azul ainda quente
  4. se algo degradar, rollback = virar a chave de volta (segundos, sem redeploy)
  5. após a janela, drenar e desligar o azul v1.4.2
```

![gráfico dos vagões](assets/grafico.svg)

## Como rodar (CLI)

Requer Node 22+ (type stripping nativo; zero dependências, sem build).

```bash
./bin/ara769 demo                            # simulação determinística do exemplo
./bin/ara769 simular exemplo/ambientes.json  # decide a troca (exit 2 se bloqueada)
./bin/ara769 simular meu.json --json         # relatório em JSON
./bin/ara769 grafico                         # SVG dos vagões (stdout)
./bin/ara769 serve                           # cabine web em http://127.0.0.1:7690
```

O JSON de entrada traz `ativo`, `limiarErroPct`, `limiarP95Ms` e os dois `ambientes` (versão, réplicas, taxa de erro, p95, CPU e `checks` com nome/crítico/ok/latência) — veja `exemplo/ambientes.json`.

## Interface web

`./bin/ara769 serve` abre a **cabine de manobra ferroviária** em `http://127.0.0.1:7690`: semáforo da troca, os dois vagões sobre a bifurcação e a alavanca da chave de desvio. Rode os health checks, vire a chave e faça rollback — tudo simulado na sua máquina.

## API JSON (só localhost)

| Rota | O que faz |
|---|---|
| `GET /api/health` | `{"ok":true,"agente":"ara769","porta":7690}` |
| `GET /api/demo` | relatório da demo em JSON |
| `POST /api/simular` | corpo = JSON de ambientes; devolve decisão, bloqueios e plano |

## Testes

```bash
make check   # testes + gráfico byte a byte + demo + exemplo
```

## Privacidade

Servidor só em `127.0.0.1:7690`, sem rede externa, sem CDN, sem telemetria. É um simulador/planejador: ele não acessa seu balanceador nem seus ambientes — os números vêm do JSON que você fornecer.

## Licença

MIT © 2026 allyxzs

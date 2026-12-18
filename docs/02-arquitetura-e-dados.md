# 02 — Arquitetura, Estruturas JSON e Motor de Ponderação

## 1. Hierarquia dos Dados (Aba `NCP`)

A árvore do sistema possui **4 camadas**, todas flexíveis conforme o percurso do usuário:

```text
Grupo (6 opções fixas)
 └── Categoria (6 da aba NCP — pode ir para qualquer Grupo)
      └── Subgrupo (30 da aba NCP — pode trocar de Categoria)
           └── NC (89 da aba NCP — pode trocar de Subgrupo)
```

### Grupos Fixos (Camada 1)
1. `Estrutura Física`
2. `Acessibilidade`
3. `Sistemas Técnicos`
4. `Saneamento`
5. `Segurança Operacional`
6. `Outros`

### Categorias Originais da Aba `NCP` (Camada 2)
1. `1. SEGURANÇA` (11 NCs)
2. `2. INFRAESTRUTURA` (31 NCs)
3. `3. EQUIPAMENTO PADRÃO` (22 NCs)
4. `4. EQUIPAMENTO PADRÃO/SEGURANÇA` (17 NCs)
5. `5. SERVIÇOS DE APOIO AO USUÁRIO` (5 NCs)
6. `6. ADMINISTRAÇÃO E GOVERNANÇA DO TERMINAL` (3 NCs)

*(Total: 89 Não Conformidades Padrão distribuídas originalmente em 30 Subgrupos).*

---

## 2. Persistência Dual: Local + Vercel Blob

Como funções serverless na Vercel não mantêm alterações em disco entre execuções, toda leitura e gravação dinâmica passa por `src/lib/storage/jsonStore.ts`:

| Arquivo | Origem / Natureza | Local (Dev) | Produção (Vercel) |
|---|---|---|---|
| `catalog-base.json` | Estático (gerado da planilha `NCP`) | `data/catalog-base.json` | Empacotado no build Next.js |
| `user-routes.json` | Dinâmico (cresce a cada jogador/jogada) | `data/user-routes.json` | **Vercel Blob** (`gamevistoria/user-routes.json`) |
| `final-weighted-routes.json` | Dinâmico (recalculado pelo backend) | `data/final-weighted-routes.json` | **Vercel Blob** (`gamevistoria/final-weighted-routes.json`) |

---

## 3. Contratos dos Arquivos JSON

### A. `user-routes.json`
Registra cada usuário que acessa o jogo e todas as rotas escolhidas por ele para cada NC, Subgrupo, Categoria e Grupo:

```json
{
  "version": 1,
  "updatedAt": "2026-12-18T12:00:00.000Z",
  "players": [
    {
      "id": "pedro-silva",
      "name": "Pedro Silva",
      "createdAt": "2026-12-18T11:45:00.000Z",
      "lastActiveAt": "2026-12-18T12:00:00.000Z",
      "stats": {
        "totalInspections": 15,
        "xp": 1650,
        "bestStreak": 15
      },
      "routesByNc": {
        "NC-005": {
          "sceneNcId": "NC-005",
          "selectedNcId": "NC-005",
          "selectedNcText": "Extintores vencidos ou ausentes.",
          "group": "Segurança Operacional",
          "category": "1. SEGURANÇA",
          "subgroup": "1.1 Rede Contra Incêndio",
          "elapsedMs": 11400,
          "recordedAt": "2026-12-18T11:50:10.000Z"
        }
      },
      "mappings": {
        "ncToSubgroup": {
          "NC-005": "1.1 Rede Contra Incêndio"
        },
        "subgroupToCategory": {
          "1.1 Rede Contra Incêndio": "1. SEGURANÇA"
        },
        "categoryToGroup": {
          "1. SEGURANÇA": "Segurança Operacional"
        }
      }
    }
  ]
}
```

> **Nota:** Se o mesmo jogador jogar novamente a mesma NC, sua rota mais recente para aquela NC atualiza `routesByNc[ncId]` (mantendo um registro limpo por usuário para a ponderação), enquanto novos jogadores são sempre acrescentados ao array `players`.

### B. `final-weighted-routes.json`
Gerado automaticamente pelo backend após cada submissão (ou via `/api/routes/recalculate`):

```json
{
  "generatedAt": "2026-12-18T12:00:01.000Z",
  "totalPlayers": 14,
  "totalRouteVotes": 620,
  "summary": {
    "ncsMigratedSubgroup": 9,
    "subgroupsMigratedCategory": 4
  },
  "categoryToGroup": [
    {
      "category": "1. SEGURANÇA",
      "winningGroup": "Segurança Operacional",
      "consensusPct": 85.7,
      "distribution": {
        "Segurança Operacional": 12.0,
        "Sistemas Técnicos": 2.0
      }
    }
  ],
  "subgroupToCategory": [
    {
      "subgroup": "1.1 Instalações Elétricas Exteriores",
      "originalCategory": "1. SEGURANÇA",
      "winningCategory": "4. EQUIPAMENTO PADRÃO/SEGURANÇA",
      "changedFromOriginal": true,
      "consensusPct": 71.4,
      "distribution": {}
    }
  ],
  "ncRoutes": [
    {
      "ncId": "NC-001",
      "ncText": "Ausência de laudo para sistema de proteção contra descargas elétricas (SPDA)",
      "originalRoute": {
        "category": "1. SEGURANÇA",
        "subgroup": "1.1 Instalações Elétricas Exteriores"
      },
      "recommendedRoute": {
        "group": "Sistemas Técnicos",
        "category": "4. EQUIPAMENTO PADRÃO/SEGURANÇA",
        "subgroup": "1.1 Instalações Elétricas Exteriores",
        "ncId": "NC-001"
      },
      "consensusPct": 72.5,
      "changedSubgroup": false,
      "changedCategory": true,
      "topAlternativeRoutes": []
    }
  ],
  "tree": {
    "Segurança Operacional": {
      "1. SEGURANÇA": {
        "1.1 Rede Contra Incêndio": ["NC-002", "NC-003"]
      }
    }
  }
}
```

---

## 4. Lógica de Ponderação (`WeightingEngine`)

Como **não existe resposta incorreta** e o jogador tem liberdade total, o algoritmo mede a **intuitividade coletiva** sem punir divergências:

1. **Peso do Registro ($W_{u,r}$):**
   - Cada jogador único contribui com peso base `1.0` por NC/transição votada (evita que um mesmo usuário vote várias vezes no mesmo item para alterar a média).
   - **Fator de atenção temporal ($F_t$):**
     - `elapsedMs >= 1500ms` → `F_t = 1.0` (leitura normal da cena).
     - `elapsedMs < 1500ms` → `F_t = 0.5` (reduz impacto de clique acidental muito rápido, sem descartar nem penalizar o jogador na UI).
   - **Fator de engajamento do jogador ($F_e$):** bônus leve e progressivo conforme o histórico de NCs mapeadas pelo jogador (entre `1.0` e `1.20` para quem já mapeou >= 20 ocorrências), valorizando quem explorou o sistema completo.
   - Peso final do voto: $W = 1.0 \times F_t \times F_e$.

2. **Agregação por Camada + Consistência da Árvore:**
   - **Categoria → Grupo:** Soma dos pesos $W$ de todas as escolhas em que a Categoria $C$ foi colocada no Grupo $G$. O Grupo com maior soma vence.
   - **Subgrupo → Categoria:** Soma dos pesos $W$ de todas as escolhas em que o Subgrupo $S$ foi colocado na Categoria $C$. A Categoria com maior soma vence.
   - **NC → Subgrupo:** Soma dos pesos $W$ de todas as escolhas em que a NC $N$ foi alocada no Subgrupo $S$. O Subgrupo com maior soma vence.
   - **Rota Completa Consistente:** Para montar a árvore `tree` final sem conflitos, cada NC herda sua alocação `NC → Subgrupo vencedor → Categoria vencedora do Subgrupo → Grupo vencedor da Categoria`, e também registramos no item `ncRoutes` as **rotas end-to-end mais votadas** diretamente pelos jogadores.
   - **Critério de Desempate:** Se houver empate exato de pontos ponderados entre duas opções, prevalece a associação original da planilha `NCP` (quando aplicável) ou a opção com menor tempo mediano de hesitação.

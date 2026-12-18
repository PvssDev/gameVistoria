# 01 — Plano de Execução Passo a Passo

## Stack Definida

- **Framework Fullstack:** **Next.js (App Router) + TypeScript + Tailwind CSS + Lucide Icons**
- **Persistência em Produção:** **Vercel Blob** (armazenamento dos arquivos `user-routes.json` e `final-weighted-routes.json` na nuvem da Vercel)
- **Persistência em Desenvolvimento Local:** Sistema de arquivos local (`data/user-routes.json` e `data/final-weighted-routes.json`) através do mesmo adaptador de storage
- **Ingestão da Planilha:** Script em Python/Node para ler a aba `NCP` de `Análise_NC_Padrão_CTR_AF_PS_19nov26.xlsx` e gerar `data/catalog-base.json`
- **Deploy:** **Vercel** (build Next.js + API Routes + assets estáticos em `public/images/nc/`)

---

## Passo 1 — Extração e Normalização dos Dados (`NCP`)

1. Ler exclusivamente a aba **`NCP`** (linhas 2 a 90) da planilha `Análise_NC_Padrão_CTR_AF_PS_19nov26.xlsx`.
2. Normalizar espaços extras/duplos nos nomes mantendo o texto original fiel:
   - **6 Categorias** da planilha (`1. SEGURANÇA`, `2. INFRAESTRUTURA`, `3. EQUIPAMENTO PADRÃO`, `4. EQUIPAMENTO PADRÃO/SEGURANÇA`, `5. SERVIÇOS DE APOIO AO USUÁRIO`, `6. ADMINISTRAÇÃO E GOVERNANÇA DO TERMINAL`).
   - **30 Subgrupos** únicos.
   - **89 Não Conformidades Padrão (NCs)** com `id` (`NC-001` a `NC-089`) e metadados (`tipo`, `fundamento`, `referencia`, `propSocicam`, `criticidade`, `prazoRecomendado`, `manutencaoCorretiva`, `manutencaoPreventiva`).
3. Cadastrar os **6 Grupos** definidos para o jogo:
   - `Estrutura Física`
   - `Acessibilidade`
   - `Sistemas Técnicos`
   - `Saneamento`
   - `Segurança Operacional`
   - `Outros`
4. Associar a cada uma das 89 NCs:
   - **Setor do Terminal de Ônibus** (ex.: *Plataformas, Fachada & Entorno, Sanitários, Sala de Espera, Subestação/TI, Administração*).
   - **Texto Descritivo da Cena:** Relato claro e visual do que está acontecendo na foto, sem entregar o nome da categoria/subgrupo da planilha.

---

## Passo 2 — Geração das Fotos Ilustradas (89 Ocorrências)

1. Definir identidade visual uniforme (ilustração urbana/editorial ambientada em terminais de ônibus).
2. Gerar ilustrações dedicadas em `public/images/nc/nc-001.png` ... `nc-089.png` (em lotes organizados por setor do terminal para agilidade e consistência visual).
3. Vincular cada imagem ao respectivo registro no `data/catalog-base.json`, garantindo carregamento rápido com `next/image` ou assets estáticos otimizados.

---

## Passo 3 — Backend (API Routes) e Adaptador Vercel Blob

Implementar em `src/app/api/` e `src/lib/storage/`:

1. **Adaptador de Persistência (`JsonStorageAdapter`):**
   - Se `BLOB_READ_WRITE_TOKEN` estiver configurado (produção na Vercel ou preview), lê e grava `user-routes.json` e `final-weighted-routes.json` no **Vercel Blob**.
   - Caso contrário (ambiente local), lê e grava atomicamente em `data/user-routes.json` e `data/final-weighted-routes.json`.
2. **Endpoints da API:**
   - `GET /api/catalog` — Retorna os 6 Grupos, 6 Categorias, 30 Subgrupos, 89 NCs (fotos e descrições) e missões por setor.
   - `POST /api/players/session` — Recebe `{ name }`, localiza o jogador ou cria um **novo usuário** no `user-routes.json` (login simples sem senha).
   - `POST /api/routes/submit` — Registra a rota escolhida pelo jogador (`Grupo > Categoria > Subgrupo > NC`) em `user-routes.json`, atualiza seu resumo por camada e dispara o recálculo de `final-weighted-routes.json`.
   - `GET /api/routes/final` — Retorna o JSON final ponderado, árvore consolidada, índice de consenso e divergências em relação à planilha original.
   - `GET /api/export?type=users|final` — Permite baixar os arquivos `user-routes.json` e `final-weighted-routes.json` atualizados.

---

## Passo 4 — Motor de Ponderação (`WeightingEngine`)

1. Processar todas as rotas registradas em `user-routes.json`.
2. Aplicar ponderação justa e **sem penalização por escolha divergente** (não existe resposta errada):
   - Peso base `1.0` por jogador único por item (impede distorção por envios repetidos do mesmo jogador).
   - Ajuste anti-ruído leve apenas para cliques acidentais instantâneos (`< 1.2s`).
3. Calcular os pesos e eleger o posicionamento mais intuitivo em cada camada (`Categoria → Grupo`, `Subgrupo → Categoria`, `NC → Subgrupo` e rota completa `Grupo > Categoria > Subgrupo > NC`), gerando `final-weighted-routes.json`.

*(Detalhes matemáticos completos em [02-arquitetura-e-dados.md](02-arquitetura-e-dados.md)).*

---

## Passo 5 — Interface Gamificada e Experiência do Usuário

1. **Tela de Entrada / Crachá do Inspetor:** Login simples por nome/apelido, escolha de turno/setor do terminal ou modo completo/aleatório.
2. **Mesa de Vistoria (4 Camadas Obrigatórias e Livres):**
   - Visualização da foto ilustrada + descrição da cena.
   - Fluxo guiado com breadcrumb interativo: **Passo 1 (Grupo) → Passo 2 (Categoria) → Passo 3 (Subgrupo) → Passo 4 (NC)**.
   - Busca rápida e filtros em Categorias, Subgrupos e NCs para que o jogador navegue livremente sem bloqueios.
   - **Feedback positivo garantido:** Registro da rota, ganho de XP, combo de vistorias e comparativo amigável com o consenso dos demais jogadores (sem nunca exibir "erro" ou descontar pontos).
3. **Painel de Taxonomia Final (Resultados):**
   - Árvore interativa gerada a partir de `final-weighted-routes.json`.
   - Comparativo visual **Planilha Original vs. Rota Intuitiva Ponderada** + download dos JSONs.

---

## Passo 6 — Configuração e Deploy na Vercel

1. Configurar `next.config` e `vercel.json` (região `gru1` São Paulo para menor latência).
2. Provisionar o **Vercel Blob** no projeto Vercel e configurar `BLOB_READ_WRITE_TOKEN` nas Environment Variables.
3. Validar `npm run build` localmente e publicar via Git/Vercel ou **Vercel CLI** (`vercel --prod`).
4. Testar a persistência real gravando rotas de usuários na URL de produção e validando o download dos JSONs pelo Vercel Blob.

---

## Passo 7 — Testes e Verificação

1. Conferir integridade dos **89 NCs**, **30 Subgrupos** e **6 Categorias** extraídos da aba `NCP`.
2. Testar criação de múltiplos usuários no `user-routes.json` e registro de rotas que trocam NCs de subgrupo, subgrupos de categoria e categorias de grupo.
3. Validar cálculos do `WeightingEngine` e estrutura do `final-weighted-routes.json`.
4. Verificar responsividade, carregamento das 89 ilustrações e fluxo completo end-to-end no navegador.

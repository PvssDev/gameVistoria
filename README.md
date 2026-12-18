# gameVistoria

Jogo web gamificado de vistoria em terminais de ônibus para descoberta colaborativa da taxonomia mais intuitiva das Não Conformidades Padrão (**aba `NCP`** de `Análise_NC_Padrão_CTR_AF_PS_19nov26.xlsx`).

## Funcionalidades Principais

- **89 NCs, 30 Subgrupos, 6 Categorias e 6 Grupos:** Navegação livre pelas 4 camadas (`Grupo → Categoria → Subgrupo → NC`), permitindo mover categorias entre grupos, subgrupos entre categorias e NCs entre subgrupos.
- **Sem Penalização / Sem Resposta Incorreta:** Todo percurso registrado pelo inspetor é válido, gera XP, medalhas e alimenta o consenso coletivo.
- **Fotos Ilustradas + Descrição da Cena:** Cada ocorrência apresenta uma ilustração ambientada em terminal de ônibus e relato observável em campo.
- **Motor de Ponderação (`WeightingEngine`):** Consolida as rotas de todos os jogadores em `final-weighted-routes.json`, calculando índices de consenso e migrações em relação à planilha original.
- **Persistência Dual (Local + Vercel Blob):** Grava em arquivos JSON locais durante o desenvolvimento e em **Vercel Blob** na produção da Vercel.

## Como Rodar Localmente

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`.

## Deploy na Vercel (com Vercel Blob)

1. Conecte o repositório na **Vercel** (ou execute `vercel --prod`).
2. No painel do projeto na Vercel, vá em **Storage → Create Database → Blob** e conecte o store ao projeto (isso cria automaticamente `BLOB_READ_WRITE_TOKEN`).
3. Faça o redeploy para ativar a persistência dos arquivos `user-routes.json` e `final-weighted-routes.json` no Vercel Blob.

Mais detalhes em [docs/README.md](docs/README.md).

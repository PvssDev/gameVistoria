# Documentação — gameVistoria

Jogo web gamificado de vistoria em terminais de ônibus para descoberta colaborativa da taxonomia mais intuitiva de Não Conformidades Padrão (**aba `NCP`** da planilha `Análise_NC_Padrão_CTR_AF_PS_19nov26.xlsx`).

## Índice da Documentação

1. **[01 - Plano de Execução](01-plano-de-execucao.md)**  
   Passo a passo completo do desenvolvimento, stack escolhida (Next.js + Tailwind + Vercel Blob), estratégia das 89 ilustrações, deploy na Vercel e testes.
2. **[02 - Arquitetura, JSONs e Motor de Ponderação](02-arquitetura-e-dados.md)**  
   Estrutura dos dados da planilha (`NCP`), contratos de API, formato de `catalog-base.json`, `user-routes.json` e `final-weighted-routes.json`, persistência na Vercel Blob e lógica de ponderação.
3. **[03 - Regras do Jogo e Experiência Visual (UX)](03-regras-do-jogo-e-ux.md)**  
   Fluxo gamificado sem penalização (sem resposta incorreta), navegação livre nas 4 camadas (`Grupo > Categoria > Subgrupo > NC`), sistema de XP/medalhas e telas do aplicativo.

## Decisões Confirmadas do Projeto

- **Escopo da Planilha:** Apenas a aba **`NCP`** (89 Não Conformidades Padrão, 30 Subgrupos e 6 Categorias).
- **Grupos (camada superior):** `Estrutura Física`, `Acessibilidade`, `Sistemas Técnicos`, `Saneamento`, `Segurança Operacional` e `Outros`.
- **Liberdade e Sem Penalização:** O jogador percorre livremente todas as 4 camadas (`Grupo > Categoria > Subgrupo > NC`). **Não há resposta incorreta nem perda de pontos**; cada rota representa a forma intuitiva de aquele usuário encontrar a NC.
- **Identificação do Jogador:** Login simples por **nome/apelido** (sem senha), registrando cada novo jogador no JSON.
- **Hospedagem e Persistência:** Deploy na **Vercel** com armazenamento persistente dos JSONs em nuvem via **Vercel Blob** (e fallback automático em disco local durante desenvolvimento).

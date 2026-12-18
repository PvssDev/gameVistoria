# 03 — Regras do Jogo e Experiência Visual (UX)

## 1. Princípio Central: Sem Penalização e Sem Resposta Errada

O jogo simula uma **vistoria em terminais de ônibus**. O objetivo é capturar o raciocínio natural de cada pessoa ao procurar uma Não Conformidade em uma hierarquia de 4 níveis.

Por isso:
- **Não existe resposta incorreta.**
- **O jogador nunca perde pontos, vidas ou progresso.**
- Toda rota montada pelo jogador (`Grupo > Categoria > Subgrupo > NC`) é aceita, registrada em `user-routes.json` e recompensada com XP.
- A visualização mostra comparações construtivas (*"Rota registrada! 64% dos inspetores também seguiram esse caminho"* ou *"Nova perspectiva registrada! Você conectou este item de forma diferente da maioria"*).

---

## 2. Identificação do Jogador (Login Simples)

- Na tela inicial, o usuário informa apenas seu **Nome / Apelido** (sem senha).
- Se o nome já existir em `user-routes.json`, o sistema retoma seu progresso (XP, medalhas e NCs já vistoriadas).
- Se for um usuário novo, cria automaticamente o perfil no JSON e inicia a jornada do zero.

---

## 3. Fluxo da Partida (Mesa de Vistoria)

### Modos de Jogo
1. **Turnos por Setor do Terminal:** Missões temáticas curtas (ex.: *Setor Plataformas*, *Área Externa e Acessos*, *Sanitários e Saneamento*, *Sistemas e Segurança*, *Apoio ao Usuário & Gestão*) para deixar o ritmo leve e gameficado.
2. **Vistoria Aleatória (Sprint de 10):** 10 ocorrências sorteadas entre as NCs que o jogador ainda não mapeou.
3. **Catálogo Completo (89 NCs):** Progresso contínuo até completar 100% do terminal.

### Passo a Passo de Cada Ocorrência
À esquerda, o jogador vê o **Cartão da Ocorrência no Terminal**:
- **Foto ilustrada** da cena no terminal de ônibus (com botão de ampliar/inspecionar).
- **Badge do local** (ex.: *Plataforma de Embarque*, *Área Externa*, *Sanitário Acessível*).
- **Descrição da cena:** Texto claro explicando o que está acontecendo na imagem.

À direita, o jogador percorre **obrigatoriamente as 4 camadas**, com total liberdade:
1. **Camada 1 — Escolher o Grupo:** 6 cards visuais (`Estrutura Física`, `Acessibilidade`, `Sistemas Técnicos`, `Saneamento`, `Segurança Operacional`, `Outros`).
2. **Camada 2 — Escolher a Categoria:** Exibe todas as 6 Categorias (sem filtrar/esconder por Grupo, permitindo enviar qualquer Categoria para qualquer Grupo).
3. **Camada 3 — Escolher o Subgrupo:** Lista os 30 Subgrupos com busca instantânea por palavra-chave (permitindo associar qualquer Subgrupo a qualquer Categoria).
4. **Camada 4 — Escolher a NC:** Lista as Não Conformidades (destacando no topo as relacionadas ao contexto/busca, mas permitindo selecionar qualquer uma das 89 NCs para vinculá-la ao Subgrupo escolhido).

Um **Breadcrumb interativo** no topo (`Grupo › Categoria › Subgrupo › NC`) permite voltar a qualquer camada anterior antes de clicar em **"Registrar Vistoria"**.

---

## 4. Gamificação e Recompensas

- **XP por Vistoria:** `+100 XP` por cada ocorrência concluída.
- **Combo de Turno:** Sequência contínua de vistorias no mesmo turno aumenta o multiplicador visual de engajamento (`1.2x`, `1.5x`) — apenas bônus positivo, nunca cai por opinião divergente.
- **Medalhas / Conquistas:**
  - *Primeira Ronda* (1ª NC registrada)
  - *Olhar Crítico* (10 NCs registradas)
  - *Especialista de Setor* (completou um setor do terminal)
  - *Pioneiro de Rota* (propôs uma nova combinação de Grupo/Categoria/Subgrupo)
  - *Inspetor Mestre* (mapeou todas as 89 NCs)
- **Barra de Cobertura do Terminal:** Progresso visual `X / 89 ocorrências vistoriadas`.

---

## 5. Painel de Taxonomia Intuitiva (Resultados)

Acessível pelo menu superior a qualquer momento:
- **Árvore Final Ponderada:** Visualização expansível da hierarquia `Grupo > Categoria > Subgrupo > NC` gerada por `final-weighted-routes.json`, mostrando o **% de consenso** em cada nó.
- **Radar de Mudanças:** Lista clara destacando:
  - NCs que trocaram de Subgrupo em relação à planilha `NCP`.
  - Subgrupos que trocaram de Categoria.
  - Em qual dos 6 Grupos cada Categoria se consolidou.
- **Exportação:** Botões diretos para visualizar/baixar `user-routes.json` e `final-weighted-routes.json`.

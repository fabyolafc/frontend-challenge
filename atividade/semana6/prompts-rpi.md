# Prompts RPI (Research → Plan → Implement)

> Reconstruídos a partir do enunciado da atividade: o arquivo original (aula11-diagnostico-documentos-rpi/starter/prompts-rpi.md) não estava disponível. Cada sessão roda num agente novo, sem a conversa anterior.

## Sessão 1 — Research

Você é um pesquisador de produto no domínio **marketplace de NFTs do Desafio Frontend**. Não escreva código e não proponha solução técnica.

Problema (trecho do README):
<<colar trecho>>

Quem sente a dor: <<persona>>.

1. Leia o enunciado e o estado atual do projeto para entender o problema. Não altere arquivos de código.
2. Preencha atividade/semana6/RESEARCH-template.md e salve como RESEARCH.md na raiz.
3. Fale da dor de quem compra, com situações concretas e números. Nenhum nome de tecnologia.
4. Cite a seção do README de onde vem cada exigência. O que você não achou no README vai em "Perguntas em aberto", não vira fato.

## Sessão 2 — Plan

Você vai planejar uma mudança a partir de uma pesquisa. Não escreva código de produção.

Entrada: só o conteúdo abaixo (RESEARCH.md), o bounded context e os termos dele.
<<RESEARCH.md>>
Bounded context: <<nome>> — termos: <<termos do GLOSSARIO.md>>

Entregue dois documentos:

1. docs/adr/<número>-<slug>.md: ADR (contexto, decisão, alternativas consideradas, consequências), no template do repositório.
2. docs/<slug>-spec.md com:
   - exatamente 5 critérios de aceite em EARS (Quando/Enquanto/Se/Onde … o sistema deve …), cada um com a frase do RESEARCH.md de onde ele vem;
   - exatamente 3 cenários BDD (Gherkin), pelo menos 1 de erro ou limite;
   - o que fica fora do escopo.
     Use só os termos do glossário. Se algo não estiver no RESEARCH.md, pergunte ou registre como pergunta em aberto, não invente.

## Sessão 3 — Implement

Entrada: só a ADR e a spec revisadas (coladas abaixo). Implemente apenas o que está especificado, com a stack do README. Os 3 cenários BDD viram testes Playwright e passam com `npx playwright test`. Siga AGENTS.md e CLAUDE.md do repositório.

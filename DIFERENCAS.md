# DIFERENÇAS: meus cenários × o que o agente devolveu

Feature: **cupom no carrinho** (contexto Carrinho, `src/modules/cart/`). Cenários à mão em `atividade/semana5/cenarios-manuais.feature`.

## Semana 5: TLC (chamada ímpar), spec em `.specs/features/cupom-no-carrinho/spec.md`

- **Acrescentou:** 12 requisitos além dos meus 3 cenários (15 EARS no total). Entre eles: cupom inexistente, no máximo um cupom por carrinho, desconto e total vindos só da cotação da API (nada calculado no navegador), falha de rede ao aplicar e ao remover, anúncio acessível e Enter para aplicar. Também 3 cenários Gherkin novos e uma tabela de suposições, que inclui inventar um cenário de mock com nft-001 a 0.25 ETH (no seed real ele custa 1.009 ETH).
- **Mudou:** não mexeu no texto dos meus cenários. Dividiu o cenário 3 (dois "Quando") em dois critérios, CUPOM-08 (refresh) e CUPOM-09 (remover), e trocou "aparece como aplicado" por "o código aparece com um controle para removê-lo".
- **Perguntou:** fez 7 perguntas e travou a aprovação até eu responder. A mais útil foi a Q4: a interface está toda em inglês ("Try again"), mas meu cenário diz "Este cupom expirou". Afinal, em que idioma fica a mensagem?

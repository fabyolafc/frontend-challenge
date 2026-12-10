# DIFERENÇAS: meus cenários × o que o agente devolveu

Feature: **cupom no carrinho** (contexto Carrinho, `src/modules/cart/`). Cenários à mão em `atividade/semana5/cenarios-manuais.feature`.

## Semana 5: TLC (chamada ímpar), spec em `.specs/features/cupom-no-carrinho/spec.md`

- **Acrescentou:** 12 requisitos além dos meus 3 cenários (15 EARS no total). Entre eles: cupom inexistente, no máximo um cupom por carrinho, desconto e total vindos só da cotação da API (nada calculado no navegador), falha de rede ao aplicar e ao remover, anúncio acessível e Enter para aplicar. Também 3 cenários Gherkin novos e uma tabela de suposições, que inclui inventar um cenário de mock com nft-001 a 0.25 ETH (no seed real ele custa 1.009 ETH).
- **Mudou:** não mexeu no texto dos meus cenários. Dividiu o cenário 3 (dois "Quando") em dois critérios, CUPOM-08 (refresh) e CUPOM-09 (remover), e trocou "aparece como aplicado" por "o código aparece com um controle para removê-lo".
- **Perguntou:** fez 7 perguntas e travou a aprovação até eu responder. A mais útil foi a Q4: a interface está toda em inglês ("Try again"), mas meu cenário diz "Este cupom expirou". Afinal, em que idioma fica a mensagem?

## Faixa completa: a mesma feature no OpenSpec (`openspec/changes/cupom-no-carrinho/`)

- **Acrescentou:** cupom inválido ("XYZ123"), "cupom recusado não substitui o aplicado", remoção que continua valendo depois do refresh e 2 cenários de feedback acessível. No total, 7 requisitos e 9 cenários. Também planejou o mínimo que falta para rodar: cenário de mock `cart-coupon`, sessão criada pelo cenário e `POST /quotes`.
- **Mudou:** reescreveu "que dá 10% de desconto" e "que expirou" como GIVEN, repetiu o Contexto em cada cenário (o formato não tem Background), passou as palavras-chave para inglês e dividiu o cenário 3 em dois requisitos.
- **Perguntou:** registrou 8 perguntas no `design.md`, mas não parou para esperar a resposta. Seguiu com uma suposição em cada uma (por exemplo, "taxa de rede padrão 0.002 ETH" e a mensagem "Cupom inválido").

**Comparação.** A **TLC perguntou mais**: fez 7 perguntas e se recusou a marcar a spec como aprovada sem a minha palavra. O **OpenSpec inventou mais**: transformou as dúvidas em suposições e saiu com proposal, design e tasks completos, inclusive endpoint e helper de teste que eu não pedi. Neste projeto eu usaria a **TLC para especificar**, porque o domínio já tem regras duras (`AGENTS.md`, `DOMINIOS.md`, cotação como fonte da verdade) e uma suposição errada sobre taxa ou cupom vira bug de dinheiro. As perguntas dela (idioma da mensagem, preço real do nft-001 = 1.009 ETH no seed) pegaram erros nos meus próprios cenários. O OpenSpec seria útil depois, quando as regras estiverem decididas e o que eu quero é o pacote proposal → design → tasks pronto para implementar.

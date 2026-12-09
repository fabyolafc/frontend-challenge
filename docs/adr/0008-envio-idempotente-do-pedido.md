# ADR-0008 — Envio idempotente do pedido por tentativa de compra

**Status:** aceito · 2026-12-09 (revisado: ver REVIEW.md)

## Contexto

O RESEARCH.md descreve a dor: "Quando o colecionador clica mais de uma vez em enviar, ou quando a resposta demora e ele tenta de novo, ele não sabe se comprou uma vez, duas vezes ou nenhuma, e corre o risco real de ser cobrado em dobro."

Duas situações concretas definem este recorte:

- **Situação A (clique duplo nervoso):** 3 cliques em menos de 1 s viram 3 pedidos; 12,000 ETH cobrados a mais sobre um pedido de 6,000 ETH.
- **Situação B (timeout depois da criação do pedido):** o pedido de 49,500 ETH é criado, a resposta não chega em 10 s, o colecionador clica em "tentar de novo" e ganha um segundo pedido ou uma recusa falsa por esgotamento.

Exigências cobertas (numeração do RESEARCH.md, seção 4):

- **E1** "Impedir pedidos duplicados em cliques repetidos ou reenvios após timeout." (README, seção 3)
- **E7** Pedidos: "Criação idempotente e consulta do estado e recibo." (README, seção 5). Aqui entra só a parte de **criação idempotente**.
- **E8** Os envios de pedido "devem aceitar uma chave de idempotência. Na simulação, a mesma tentativa deve recuperar o mesmo pedido; reutilizar a chave com conteúdo diferente deve gerar conflito." (README, seção 5)
- **E10** Cenários determinísticos de "timeout após criação do pedido, com recuperação por idempotência" e de "pagamento confirmado e pagamento recusado". (README, seção 6)

Estado atual (RESEARCH.md, seção 5): a tela de pagamento é só uma página reservada; já existem os três estados do pedido e o tipo de erro de conflito de tentativa, mas nada o produz; a simulação do servidor não tem criação de pedido nem cenários de pagamento; a espera máxima é 10 s; envios não são repetidos automaticamente e "o reenvio do pedido deve reaproveitar a mesma tentativa" está marcado como planejado.

A pesquisa estimou G. Por decisão do responsável, este recorte precisa caber em **M**.

## Decisão

1. **Uma tentativa de compra = uma chave.** O checkout gera a chave da tentativa de compra no primeiro envio do pedido e manda essa chave em todo envio daquela tentativa. A chave e o conteúdo enviado (itens, cotação, carteira e rede) ficam guardados juntos enquanto a tentativa estiver aberta.
2. **Um envio por vez.** Enquanto um envio da tentativa estiver em andamento, o botão de enviar fica indisponível e cliques extras não geram envio. O estado "enviando" é anunciado de forma acessível (E14, só no que toca este botão).
3. **"Tentar de novo" reaproveita a tentativa.** Depois de um timeout ou de falha de conexão, o reenvio é **manual** (o colecionador clica em "tentar de novo") e usa **a mesma chave e o mesmo conteúdo**. Não há repetição automática do envio, como já é regra do projeto para envios.
4. **Quando a tentativa termina (decisão do plano).** A tentativa termina, e a chave é descartada, só quando chega uma resposta da simulação com o pedido em estado terminal (confirmado ou recusado). Se o colecionador alterar o conteúdo sem ter recebido resposta, o próximo envio continua com a mesma chave; a simulação responde conflito e nenhum pedido novo nasce. Depois de um **recusado**, o próximo envio é uma tentativa nova, com chave nova.
5. **A simulação é a fonte da idempotência.** A simulação do servidor guarda, por chave, o pedido criado e o conteúdo recebido:
   - mesma chave + mesmo conteúdo: devolve o mesmo pedido, sem criar outro e sem consumir disponibilidade de novo;
   - mesma chave + conteúdo diferente: responde o erro de conflito de tentativa que já existe no projeto e não cria pedido.
6. **Três cenários determinísticos novos na simulação (E10):** pagamento confirmado, pagamento recusado e timeout após criação do pedido (o primeiro envio cria o pedido e não responde; o reenvio com a mesma chave recebe o mesmo pedido).
7. **Estado devolvido no envio (decisão do plano).** Nestes cenários a simulação resolve o pagamento antes de responder ao envio, então a resposta já traz o pedido confirmado ou recusado. O colecionador vê "pendente" só enquanto o envio está em andamento. A tela só mostra "confirmado" quando a resposta da simulação diz confirmado (respeita E3 e o critério eliminatório da seção 11, sem implementar o resto de E3).
8. **Memória da tentativa só na aba aberta (decisão do plano).** A chave vive na memória da página. Recuperar o mesmo pedido após refresh (situação C) **não entra** neste recorte; ver Consequências.

O transporte da chave segue o contrato já documentado em `docs/contracts/rest.md`: `POST /orders` com o cabeçalho `Idempotency-Key`; `201` para pedido novo, `200` para a mesma tentativa, `409 IDEMPOTENCY_CONFLICT` para conteúdo diferente. (Respondido na revisão: o agente do Plan não tinha lido o contrato.)

## Alternativas consideradas

- **A: só desabilitar o botão depois do primeiro clique.** Resolve a situação A, mas não a B: depois do timeout o botão volta e o reenvio vira compra nova. Não cumpre E7/E8.
- **B: repetir o envio automaticamente após timeout.** O README não pede, o projeto já decidiu não repetir envios automaticamente, e a repetição silenciosa esconde do colecionador o que está acontecendo. A pergunta em aberto 2 fica resolvida a favor do reenvio manual.
- **C: gerar uma chave nova a cada clique.** Cada clique viraria um pedido novo; é exatamente a duplicação que queremos evitar.
- **D: descartar a chave quando o colecionador altera o conteúdo.** Parece mais amigável, mas reabre a situação B: Bruno, após o timeout, volta, altera algo, envia, e ganha um segundo pedido de 49,500 ETH. Preferimos o conflito, que protege o dinheiro, ao custo de um caminho menos fluido.
- **E: incluir a recuperação após refresh (situação C) agora.** Exige guardar a tentativa além da aba, consultar o estado do pedido (resto de E7), mostrar o pedido pendente ao voltar e decidir por quanto tempo lembrar a tentativa (pergunta em aberto 6). Isso é a fatia de reconexão e tempo real (E2, E11, E12), que o responsável deixou fora. Fazer só "guardar a chave" daria uma recuperação pela metade: o colecionador não veria o pedido pendente, só deixaria de duplicar se clicasse de novo. Fica para uma próxima decisão.

## Consequências

**Ganhos**

- Clique repetido e reenvio após timeout deixam de criar pedido duplicado (situações A e B), que são os casos de maior valor em risco (12,000 e 49,500 ETH a mais nos exemplos).
- O conflito de tentativa, que já existia como tipo de erro, passa a ser produzido pela simulação.
- Os cenários de E10 ficam reprodutíveis e servem de base para o teste ponta a ponta de clique repetido e timeout (E13, primeira parte).

**Custos e riscos aceitos**

- **Situação C continua aberta:** refresh com envio sem resposta perde a chave; um novo envio depois do refresh cria outro pedido. O risco é conhecido e documentado (4,000 ETH + taxa no exemplo da Carla).
- Duas abas com o mesmo carrinho geram duas tentativas e podem gerar dois pedidos (pergunta em aberto 7).
- O estado pendente com duração real (pendente que vira confirmado depois) não é exercitado; os cenários resolvem o pagamento antes de responder.
- Quando dá conflito, o colecionador recebe uma mensagem, mas não tem como consultar o pedido daquela tentativa a partir da tela; essa saída depende da consulta de estado (fora do escopo).
- A revalidação da cotação (E5) não é feita aqui; se a cotação mudar entre o envio e o reenvio, o reenvio mantém o conteúdo original da tentativa.

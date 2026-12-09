# RESEARCH: o colecionador clica de novo (ou a resposta demora) e paga duas vezes pelo mesmo pedido

> Pesquisa de produto. Fala da dor de quem compra; não descreve solução nem tecnologia.
> Fonte das exigências: o enunciado do desafio, citado aqui como "README", com o número da seção.
> Termos conforme o glossário do projeto: colecionador, pedido, tentativa de compra, cotação, pendente / confirmado / recusado, recibo, edição, disponibilidade, taxa de rede.

## 1. Quem sente a dor

O **colecionador**: a pessoa autenticada que chegou ao fim do pagamento, já escolheu carteira e rede, revisou a cotação e apertou o botão de enviar o pedido.

Ele está no momento de maior ansiedade da jornada: o valor é em ETH, a compra é de algo escasso (algumas edições têm 1 unidade só) e ele não vê o que acontece do outro lado. Qualquer silêncio da tela é lido como "não foi", e a reação natural é clicar de novo, recarregar a página ou voltar e tentar outra vez.

Quem sente a dor por tabela: o próprio marketplace, que vai ter de explicar e desfazer uma cobrança em dobro, e outros colecionadores que perdem uma edição limitada "comprada" duas vezes pela mesma pessoa.

## 2. A dor, em uma frase

Quando o colecionador clica mais de uma vez em enviar, ou quando a resposta demora e ele tenta de novo, ele não sabe se comprou uma vez, duas vezes ou nenhuma, e corre o risco real de ser cobrado em dobro.

## 3. Situações concretas (com números)

Os valores abaixo usam a faixa de preços do catálogo simulado do projeto: edição Standard entre 0,050 e 4,950 ETH, edição Limited a 2,5 vezes o preço da Standard, edição Unique a 10 vezes (até 49,5 ETH). Limite por pedido: 5 unidades da Standard, 2 da Limited, 1 da Unique.

**Situação A: o clique duplo nervoso.**
Ana tem no carrinho 2 unidades de uma edição Limited a 3,000 ETH cada (6,000 ETH + taxa de rede). Ela clica em "enviar pedido" e, como o botão não muda em meio segundo, clica mais 2 vezes. São 3 cliques em menos de 1 segundo. Sem proteção, os 3 cliques viram 3 tentativas de compra e 3 pedidos: 18,000 ETH comprometidos em vez de 6,000, ou seja, 12,000 ETH cobrados a mais. Se a edição só tinha 2 unidades disponíveis, o segundo e o terceiro pedido ainda podem ser recusados por falta de disponibilidade, e Ana vê na tela uma recusa sobre uma compra que, na verdade, deu certo.

**Situação B: o timeout depois que o pedido já foi criado.**
Bruno envia um pedido de 1 edição Unique a 49,500 ETH. O pedido é criado do outro lado, mas a resposta não chega. Hoje o projeto espera no máximo 10 segundos por uma resposta antes de desistir. Depois de 10 segundos olhando para a tela parada, Bruno vê uma mensagem de "demorou demais" e clica em "tentar de novo". Se essa nova tentativa for tratada como compra nova, existem dois cenários ruins: um segundo pedido de 49,500 ETH (99,000 ETH no total), ou, como a Unique tem 1 unidade só, um segundo pedido recusado por esgotamento, que faz Bruno acreditar que perdeu a peça que ele de fato comprou. O README pede exatamente este cenário: "timeout após criação do pedido, com recuperação por idempotência" (seção 6).

**Situação C: o refresh no meio do pendente.**
Carla envia um pedido de 5 unidades de uma Standard a 0,800 ETH (4,000 ETH + taxa). O pedido fica **pendente**. A conexão cai por 15 segundos; ela recarrega a página. Se a tela voltar para o carrinho cheio, com o botão de enviar disponível, Carla envia de novo: são 8,000 ETH para 5 peças que ela queria comprar uma vez só. O que ela precisava ver depois do refresh era o mesmo pedido, ainda pendente, até virar confirmado ou recusado.

**Situação D: a confirmação falsa.**
Diego clica em enviar, a tela mostra "pedido confirmado" na hora, mas o pagamento é recusado em seguida. Ele fecha o navegador achando que comprou. O README proíbe isso (seção 3) e trata como eliminatório "compra confirmada sem resposta da simulação" (seção 11).

**Situação E: o carrinho que some (ou que fica cheio demais).**
Elisa tem 3 itens no carrinho; o pagamento é recusado. Se o carrinho for esvaziado, ela perde a seleção e tem de remontar tudo, e uma Limited pode esgotar nesse meio tempo. No caso contrário, depois de um pedido confirmado com 2 de 3 itens, se o carrinho continuar com os 3, ela pode comprar de novo o que já comprou.

**Resumo das ordens de grandeza:**

| Situação                | Cliques / tentativas | Tempo até o colecionador desistir de esperar | ETH em risco de cobrança dobrada |
| ----------------------- | -------------------- | -------------------------------------------- | -------------------------------- |
| A, clique duplo         | 3 cliques em < 1 s   | menos de 1 s                                 | 12,000 ETH a mais                |
| B, timeout pós-criação  | 2 tentativas         | 10 s (espera máxima atual do projeto)        | 49,500 ETH a mais                |
| C, refresh com pendente | 2 envios             | 15 s sem conexão + recarga                   | 4,000 ETH a mais + taxa          |

## 4. O que o enunciado exige (citações com seção)

| #   | Exigência                                                                                                                                                                                                                               | Seção do README            |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| E1  | "Impedir pedidos duplicados em cliques repetidos ou reenvios após timeout."                                                                                                                                                             | 3, Pagamento e confirmação |
| E2  | "Representar pedido pendente, confirmado e recusado, com recuperação após refresh ou reconexão."                                                                                                                                        | 3, Pagamento e confirmação |
| E3  | "Exibir a confirmação somente para pedido efetivamente confirmado na simulação."                                                                                                                                                        | 3, Pagamento e confirmação |
| E4  | "Preservar os itens em falhas; após confirmação, remover do carrinho apenas os itens e quantidades comprados."                                                                                                                          | 3, Pagamento e confirmação |
| E5  | "Revalidar preço, disponibilidade, cupom e taxas antes de confirmar a compra. Mudanças devem exigir nova confirmação do usuário."                                                                                                       | 3, Pagamento e confirmação |
| E6  | "O recibo deve reproduzir o snapshot do pedido. Alterações posteriores no catálogo não podem modificar seus valores."                                                                                                                   | 3, Pagamento e confirmação |
| E7  | Pedidos: "Criação idempotente e consulta do estado e recibo."                                                                                                                                                                           | 5, Contratos               |
| E8  | Os envios de pedido "devem aceitar uma chave de idempotência. Na simulação, a mesma tentativa deve recuperar o mesmo pedido; reutilizar a chave com conteúdo diferente deve gerar conflito."                                            | 5, Contratos               |
| E9  | A recuperação de falhas deve acontecer "sem duplicar operações".                                                                                                                                                                        | 4, Integração e estado     |
| E10 | Cenários determinísticos de "timeout após criação do pedido, com recuperação por idempotência" e de "pagamento confirmado e pagamento recusado".                                                                                        | 6, Simulação               |
| E11 | "Também deve funcionar uma interrupção de conexão enquanto o pedido está pendente. Após reconectar ou recarregar a página, o usuário deve recuperar seu estado sem criar outra compra. Pedidos confirmados ou recusados são terminais." | 7, Tempo real              |
| E12 | A atualização do estado do pedido deve "apresentar confirmação ou recusa" quando o estado muda, tolerando avisos duplicados ou antigos "sem regredir um estado mais recente nem reaplicar efeitos".                                     | 7, Tempo real              |
| E13 | Teste ponta a ponta de "Falha de pagamento, clique repetido e timeout com recuperação do mesmo pedido" e de "desconexão e retomada de pedido pendente".                                                                                 | 9, Testes (itens 7 e 10)   |
| E14 | Feedback acessível para as ações do colecionador (como o envio do pedido).                                                                                                                                                              | 8, Acessibilidade          |
| E15 | São eliminatórios: "compra confirmada sem resposta da simulação" e "fluxos principais apenas visuais".                                                                                                                                  | 11, Critérios              |

## 5. O que existe hoje no projeto (comportamento, não tecnologia)

- **Tela de pagamento:** existe só como página reservada, com um aviso de "em construção". O colecionador não consegue revisar nem enviar um pedido.
- **Tela do pedido / recibo:** também é só uma página reservada. Não mostra estado, itens nem total.
- **O que um pedido é:** já está combinado no projeto que um pedido tem três estados, pendente, confirmado e recusado, e que confirmado e recusado são terminais (o pedido nunca sai deles).
- **Conflito de tentativa:** já está previsto um tipo de erro para "mesma tentativa de compra reaproveitada com conteúdo diferente". Ainda não há nada que o produza.
- **Aviso de mudança de estado do pedido:** já existe o formato do aviso em tempo real que diz "o pedido X mudou para o estado Y", com versão para descartar avisos velhos. Ninguém envia nem escuta esse aviso ainda.
- **Simulação do servidor:** sabe simular lentidão, falha de conexão, erros e "nunca responder" (que faz o lado do colecionador desistir de esperar). Mas os cenários prontos cobrem só o catálogo. **Não existe** ainda simulação de criação de pedido, de pagamento confirmado/recusado nem de "timeout depois de criar o pedido".
- **Espera máxima:** hoje o projeto desiste de esperar qualquer resposta depois de 10 segundos.
- **Repetição automática:** consultas que falham por problema passageiro são repetidas até 2 vezes; envios (como o pedido) **não** são repetidos automaticamente. A documentação do projeto diz que o reenvio do pedido deve reaproveitar a mesma tentativa, mas marca isso como "planejado".
- **Situação geral:** a fatia "pagamento e pedidos (idempotência, pendente/confirmado/recusado)" está marcada como não iniciada na documentação de arquitetura.

Resumo: o vocabulário e as regras estão decididos; o comportamento que protege o colecionador ainda não existe.

## 6. O que acontece se não resolvermos

- **Para o colecionador:** cobrança em dobro (de 4 a quase 50 ETH por incidente nos exemplos acima), perda de confiança, recusa falsa de uma compra que deu certo, ou confirmação falsa de uma compra que falhou. Depois de uma experiência dessas, ele não volta.
- **Para a escassez:** uma pessoa pode "comprar" duas vezes a mesma edição Limited ou Unique e tirar a peça de outro colecionador.
- **Para a avaliação do desafio:** a exigência aparece em seis seções (3, 4, 5, 6, 7, 9). O fluxo de compra pesa nos critérios "Fluxos e experiência de uso" (20 pontos), "Integração e estado" (15), "Tempo real" (10), "Simulação" (10) e "Testes" (10). Mostrar confirmação sem resposta da simulação é **eliminatório** (seção 11).

## 7. Fora do escopo

- Cobrança real, carteira real, blockchain real ou meio de pagamento real (README, seção 1: "Integrações reais com blockchain, extensões de carteira e gateways de pagamento estão fora do escopo").
- Estorno, reembolso ou cancelamento de pedido já confirmado: o README não pede e diz que confirmado é terminal (seção 7).
- Histórico/lista de pedidos do colecionador: o README pede "consulta do estado e recibo" (seção 5), não uma listagem.
- A revalidação da cotação (preço, disponibilidade, cupom, taxas) em si é outra dor, vizinha desta (E5). Aqui ela entra só porque uma cotação diferente é "conteúdo diferente" para a mesma tentativa.
- Expiração de sessão no meio do pagamento: dor própria (README, seção 3, "Conta e sessão"), tocada aqui só como pergunta em aberto.

## 8. Perguntas em aberto

Coisas que o README **não** responde e que não podem ser tratadas como fato:

1. **Quanto tempo esperar antes de considerar "timeout"?** O README fala em "reenvios após timeout" (seção 3) mas não dá um número. O projeto usa hoje 10 segundos para tudo; não se sabe se faz sentido o mesmo valor para enviar um pedido.
2. **O reenvio depois do timeout é automático ou depende de o colecionador clicar em "tentar de novo"?** O README só diz que não pode duplicar.
3. **Quando nasce uma nova tentativa de compra?** Se o colecionador volta ao carrinho, muda uma quantidade e envia de novo, é a mesma tentativa (e deve dar conflito) ou uma tentativa nova? E se a cotação mudou e ele reconfirmou? O README define o conflito (seção 5), mas não diz em que momento a tentativa "acaba".
4. **O que o colecionador vê quando há conflito de tentativa?** O README exige que a simulação gere o conflito, mas não diz qual mensagem ou caminho a pessoa recebe.
5. **Depois de um pedido recusado, tentar de novo é a mesma tentativa ou uma nova?** Recusado é terminal (seção 7); não está dito se a nova tentativa reaproveita algo.
6. **Por quanto tempo a tentativa de compra deve ser lembrada?** Só durante a aba aberta, depois de fechar e reabrir o navegador, em outro dispositivo? O README fala em "refresh ou reconexão" (seções 3 e 7), não em troca de aparelho.
7. **E se o colecionador abrir o pagamento em duas abas e enviar nas duas?** Não aparece no README.
8. **Quanto tempo um pedido pode ficar pendente?** O README não define prazo nem o que mostrar se o pendente durar minutos.
9. **A recusa do pagamento devolve um motivo** (saldo, carteira recusou, edição esgotou)? O README só fala em "pagamento recusado" (seção 6).
10. **Se a sessão expirar com um pedido pendente,** o colecionador, ao entrar de novo, deve cair direto no pedido pendente? O README pede preservar o contexto no checkout (seção 3, "Conta e sessão"), mas não fala do pedido.
11. **Qual é o valor da taxa de rede por rede?** Afeta o "quanto foi cobrado em dobro", e não está no README nem implementado ainda.
12. **Após confirmação, se a quantidade no carrinho tiver mudado em outra aba,** o que significa "remover apenas os itens e quantidades comprados" (seção 3)? Subtrair a quantidade comprada ou remover a linha?

## 9. Tamanho estimado (P / M / G) e por quê

**G (grande).**

- Toca quatro áreas que hoje estão vazias ou só reservadas: a tela de pagamento, a tela do pedido/recibo, a simulação de pedidos e pagamento, e o aviso em tempo real de estado do pedido.
- Precisa de pelo menos quatro cenários novos e reprodutíveis: pagamento confirmado, pagamento recusado, timeout depois de criar o pedido, e conexão caindo com pedido pendente (seções 6 e 7).
- Precisa sobreviver a refresh e reconexão sem criar outra compra (seções 3 e 7), o que mexe com o que o colecionador vê ao voltar para a página.
- Depende de outras dores ainda não resolvidas: a cotação (revalidação e reconfirmação) e o carrinho (remover só o que foi comprado).
- Exige testes ponta a ponta específicos para clique repetido, timeout e retomada de pendente (seção 9, itens 7 e 10).
- Erro aqui é eliminatório (seção 11).

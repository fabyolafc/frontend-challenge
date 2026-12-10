# Spec Delta

## Purpose

Permite que o colecionador aplique um cupom ao carrinho para obter desconto, veja o efeito no resumo de valores calculado pela cotação, mantenha o cupom após recarregar a página e o remova quando quiser; cupons expirados ou inválidos são recusados sem alterar a cotação.

## ADDED Requirements

### Requirement: Aplicar cupom válido

O sistema SHALL permitir que o colecionador aplique um cupom válido ao carrinho. Depois de aplicado, o resumo de valores MUST exibir subtotal, desconto, taxa de rede e total exatamente como a cotação devolve, e o cupom MUST aparecer como aplicado. O navegador MUST NOT calcular desconto nem total.

#### Scenario: Cupom válido reduz o total da cotação

- **GIVEN** o colecionador tem no carrinho 2 unidades da edição "Standard" do NFT "nft-001", com preço de 0.25 ETH
- **AND** a taxa de rede da cotação é 0.002 ETH
- **AND** o cupom "PDA10" é válido e dá 10% de desconto
- **WHEN** o colecionador aplica o cupom "PDA10"
- **THEN** o resumo de valores mostra subtotal 0.5 ETH, desconto 0.05 ETH, taxa de rede 0.002 ETH e total 0.452 ETH
- **AND** o cupom "PDA10" aparece como aplicado

### Requirement: Recusar cupom expirado

O sistema SHALL recusar um cupom expirado. A mensagem "Este cupom expirou" MUST aparecer junto ao campo do cupom, e o resumo de valores MUST permanecer igual ao de antes da tentativa.

#### Scenario: Cupom expirado não altera o total

- **GIVEN** o colecionador tem no carrinho 2 unidades da edição "Standard" do NFT "nft-001", com preço de 0.25 ETH
- **AND** a taxa de rede da cotação é 0.002 ETH
- **AND** nenhum cupom está aplicado
- **AND** o cupom "BLACKFRIDAY24" expirou
- **WHEN** o colecionador aplica o cupom "BLACKFRIDAY24"
- **THEN** a mensagem "Este cupom expirou" aparece junto ao campo do cupom
- **AND** o resumo de valores continua com desconto 0 ETH e total 0.502 ETH
- **AND** nenhum cupom aparece como aplicado

### Requirement: Recusar cupom inválido

O sistema SHALL recusar um código de cupom que não existe. Uma mensagem de cupom inválido, distinta da mensagem de cupom expirado, MUST aparecer junto ao campo do cupom, e o resumo de valores MUST permanecer igual ao de antes da tentativa.

#### Scenario: Cupom inexistente não altera o total

- **GIVEN** o colecionador tem no carrinho 2 unidades da edição "Standard" do NFT "nft-001", com preço de 0.25 ETH
- **AND** a taxa de rede da cotação é 0.002 ETH
- **AND** nenhum cupom está aplicado
- **AND** não existe cupom com o código "XYZ123"
- **WHEN** o colecionador aplica o cupom "XYZ123"
- **THEN** uma mensagem de cupom inválido aparece junto ao campo do cupom
- **AND** o resumo de valores continua com desconto 0 ETH e total 0.502 ETH

### Requirement: Cupom recusado não substitui o cupom aplicado

O carrinho SHALL ter no máximo um cupom aplicado. Quando o colecionador tenta aplicar outro cupom e ele é recusado, o cupom aplicado antes MUST continuar aplicado e o resumo de valores MUST permanecer igual.

#### Scenario: Cupom expirado com outro cupom já aplicado

- **GIVEN** o colecionador tem no carrinho 2 unidades da edição "Standard" do NFT "nft-001", com preço de 0.25 ETH
- **AND** a taxa de rede da cotação é 0.002 ETH
- **AND** o cupom "PDA10" está aplicado e o total é 0.452 ETH
- **WHEN** o colecionador aplica o cupom "BLACKFRIDAY24", que expirou
- **THEN** a mensagem "Este cupom expirou" aparece junto ao campo do cupom
- **AND** o cupom "PDA10" continua aplicado e o total continua 0.452 ETH

### Requirement: Cupom aplicado persiste após recarregar

O cupom aplicado SHALL fazer parte do carrinho guardado no servidor. Ao recarregar a página do carrinho, o cupom MUST continuar aplicado e o resumo de valores MUST mostrar a cotação com o desconto dele.

#### Scenario: Cupom continua aplicado depois do refresh

- **GIVEN** o colecionador tem no carrinho 2 unidades da edição "Standard" do NFT "nft-001", com preço de 0.25 ETH
- **AND** a taxa de rede da cotação é 0.002 ETH
- **AND** o cupom "PDA10" está aplicado e o total é 0.452 ETH
- **WHEN** o colecionador recarrega a página do carrinho
- **THEN** o cupom "PDA10" continua aplicado e o total continua 0.452 ETH

### Requirement: Remover cupom

O sistema SHALL permitir que o colecionador remova o cupom aplicado. Depois da remoção, nenhum cupom MUST aparecer como aplicado e o resumo de valores MUST mostrar a cotação sem desconto.

#### Scenario: Remover o cupom volta o total sem desconto

- **GIVEN** o colecionador tem no carrinho 2 unidades da edição "Standard" do NFT "nft-001", com preço de 0.25 ETH
- **AND** a taxa de rede da cotação é 0.002 ETH
- **AND** o cupom "PDA10" está aplicado e o total é 0.452 ETH
- **WHEN** o colecionador remove o cupom
- **THEN** o resumo de valores volta a desconto 0 ETH e total 0.502 ETH
- **AND** nenhum cupom aparece como aplicado

#### Scenario: Remoção continua valendo depois do refresh

- **GIVEN** o colecionador removeu o cupom "PDA10" e o total é 0.502 ETH
- **WHEN** o colecionador recarrega a página do carrinho
- **THEN** nenhum cupom aparece como aplicado e o total continua 0.502 ETH

### Requirement: Feedback acessível do cupom

A mensagem de recusa do cupom SHALL estar associada ao campo do cupom de forma acessível a leitores de tela, e o resultado de aplicar ou remover o cupom MUST ser anunciado sem depender apenas de cor.

#### Scenario: Mensagem de recusa associada ao campo

- **GIVEN** o colecionador está na página do carrinho com itens
- **WHEN** o colecionador aplica o cupom "BLACKFRIDAY24", que expirou
- **THEN** o campo do cupom é marcado como inválido e tem a mensagem "Este cupom expirou" como descrição acessível
- **AND** a mensagem é anunciada para leitores de tela

#### Scenario: Aplicação anunciada

- **GIVEN** o colecionador está na página do carrinho com itens
- **WHEN** o colecionador aplica o cupom "PDA10"
- **THEN** a aplicação do cupom e o novo total são anunciados para leitores de tela

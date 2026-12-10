# language: pt
# Escritos à mão, antes de abrir o agente, com os termos do GLOSSARIO.md.
# Contexto: Carrinho (src/modules/cart/). Feature: cupom no carrinho.

Funcionalidade: Cupom no carrinho
  Como colecionador
  Quero aplicar um cupom ao meu carrinho
  Para pagar menos no total da cotação

  Contexto:
    Dado que o colecionador tem no carrinho 2 unidades da edição "Standard" do NFT "nft-001", com preço de 0.25 ETH
    E a taxa de rede da cotação é 0.002 ETH

  Cenário: Cupom válido reduz o total da cotação
    Quando o colecionador aplica o cupom "PDA10", que dá 10% de desconto
    Então o resumo de valores mostra subtotal 0.5 ETH, desconto 0.05 ETH, taxa de rede 0.002 ETH e total 0.452 ETH
    E o cupom "PDA10" aparece como aplicado

  Cenário: Cupom expirado não altera o total
    Quando o colecionador aplica o cupom "BLACKFRIDAY24", que expirou
    Então a mensagem "Este cupom expirou" aparece junto ao campo do cupom
    E o resumo de valores continua com desconto 0 ETH e total 0.502 ETH

  Cenário: Cupom continua aplicado depois do refresh e pode ser removido
    Dado que o cupom "PDA10" está aplicado e o total é 0.452 ETH
    Quando o colecionador recarrega a página do carrinho
    Então o cupom "PDA10" continua aplicado e o total continua 0.452 ETH
    Quando o colecionador remove o cupom
    Então o resumo de valores volta a desconto 0 ETH e total 0.502 ETH

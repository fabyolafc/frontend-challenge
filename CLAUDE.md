# NFT Marketplace

Marketplace de NFTs (React + TypeScript) com backend simulado em `src/mock-server` (MSW REST + Socket.IO) e testes E2E em `e2e/`.

`AGENTS.md` traz as regras rígidas (imports entre contextos, mocks, `EthAmount`). Este arquivo define o fluxo de trabalho.

## Stack

- React 19, TypeScript, Vite, TanStack Router/Query, Tailwind + shadcn/ui, Zod
- Vitest (unit), Playwright (E2E), MSW 2 + Socket.IO (mock-server)
- pnpm 10, Node 24 (`.nvmrc`)

## Comandos

- Instalar: `pnpm install`
- Dev: `pnpm dev`
- Typecheck: `pnpm typecheck`
- Lint: `pnpm lint`
- Testes unit: `pnpm test:unit`
- Testes E2E: `pnpm test:e2e`
- Build: `pnpm build`

## Fluxo de trabalho (obrigatório)

1. Ler `AGENTS.md` e os docs relevantes antes de mexer em código: `docs/GUIDELINES.md`, `docs/DOMINIOS.md`, `docs/ARQUITETURA.md`, `ARCHITECTURE.md` e os ADRs em `docs/adr/`.
2. Tarefa não trivial: apresentar um plano e esperar aprovação (`/plan`).
3. Escrever o teste primeiro (TDD) quando houver regra de negócio.
4. Mudanças pequenas. Um commit = uma intenção.
5. Antes de finalizar: `pnpm typecheck && pnpm lint && pnpm test:unit && pnpm test:e2e`. Não declarar "pronto" sem rodar.

## Arquitetura e domínio

- Usar os termos de `docs/DOMINIOS.md` (linguagem ubíqua). Nunca inventar nomes de domínio.
- Decisões de arquitetura ficam em `docs/adr/` (template em `0000-template.md`). Não desfazer uma decisão sem um novo ADR.

## Regras

- NÃO instalar dependência nova sem justificar e pedir aprovação (verificar se o pacote existe).
- NÃO ler, imprimir ou commitar segredos (`.env*`).
- NÃO alterar testes só para fazê-los passar.
- NÃO refatorar código fora do escopo da tarefa.
- Se algo estiver ambíguo, perguntar em vez de assumir.

## Convenções

- Respostas e docs em português (pt-BR); código, identificadores e commits em inglês.
- Commits: Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`).
- Formatação: Prettier (`pnpm format`).

---

<!-- Glossário colado para a TLC (atividade semana 5) -->

# Glossário: Marketplace de NFTs (Desafio Frontend)

> LAB 1 da aula 9. O agente fez **só o levantamento** dos substantivos e das seções onde eles aparecem (ver `atividade/levantamento-glossario.md`). As definições, os contextos e as pastas abaixo foram decididos por mim.
> Fonte: o enunciado (`docs/CHALLENGE.md`, citado aqui como "README"). A pasta é a que **deveria existir**: `src/modules/<contexto>/`.

## Bounded contexts

| Contexto            | Pasta                    | Do que ele cuida                                                   |
| ------------------- | ------------------------ | ------------------------------------------------------------------ |
| Conta e sessão      | `src/modules/identity/`  | Cadastro, login, logout, sessão e expiração                        |
| Catálogo            | `src/modules/catalog/`   | NFTs, edições, disponibilidade, destaques, busca e filtros         |
| Favoritos           | `src/modules/favorites/` | NFTs marcados pelo colecionador                                    |
| Carrinho            | `src/modules/cart/`      | Itens, quantidades, cupom, carrinho do visitante                   |
| Cotação             | `src/modules/pricing/`   | Subtotal, desconto, taxa de rede, total e diferença entre cotações |
| Pagamento e pedidos | `src/modules/checkout/`  | Revisão, envio do pedido, estados do pedido, recibo                |
| Perfil              | `src/modules/collector/` | Dados, avatar e senha do colecionador                              |
| Carteiras           | `src/modules/wallets/`   | Carteira principal e secundária, rede, conexão simulada            |

## Termos

| Termo                            | Significa (neste projeto)                                                                                        | Não é / não confundir com                                                 | Contexto            | Pasta                    | Seções do README |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------- | ------------------------ | ---------------- |
| Colecionador                     | Pessoa **autenticada** que compra e coleciona NFTs                                                               | Visitante (sem sessão). Não usar "cliente" nem "comprador"                | Conta e sessão      | `src/modules/identity/`  | 1, 3             |
| Visitante                        | Quem navega sem sessão. Pode montar carrinho, não pode fazer checkout                                            | Colecionador                                                              | Conta e sessão      | `src/modules/identity/`  | 3                |
| Sessão                           | Colecionador atual + momento em que ela expira                                                                   | "Seção" do README; sessão de agente da aula                               | Conta e sessão      | `src/modules/identity/`  | 3, 5, 6, 7, 9    |
| NFT                              | Obra digital listada no catálogo. Tem uma ou mais edições                                                        | A edição comprável (o que vai pro carrinho é a edição, não o NFT)         | Catálogo            | `src/modules/catalog/`   | 3, 5, 7, 10      |
| Edição                           | Variante comprável de um NFT (Standard, Limited, Unique), com preço, disponibilidade e limite por pedido         | "Edição" no sentido de **alterar** (ver abaixo)                           | Catálogo            | `src/modules/catalog/`   | 3, 6             |
| Disponibilidade                  | Quantas unidades de uma edição ainda podem ser compradas. 0 = esgotada                                           | Supply (total emitido)                                                    | Catálogo            | `src/modules/catalog/`   | 3, 5, 7, 9       |
| Preço                            | Valor atual de uma edição no catálogo, em ETH                                                                    | Total da cotação (que soma desconto e taxa)                               | Catálogo            | `src/modules/catalog/`   | 3, 6, 7, 9       |
| Destaques                        | NFTs exibidos no topo do início                                                                                  | Favoritos                                                                 | Catálogo            | `src/modules/catalog/`   | 3                |
| Favorito                         | NFT que o colecionador marcou. Só existe com sessão                                                              | Destaque; item do carrinho                                                | Favoritos           | `src/modules/favorites/` | 3, 5, 6, 9       |
| Carrinho                         | Conjunto de itens que o colecionador ou o visitante pretende comprar                                             | Pedido (o carrinho ainda não foi enviado)                                 | Carrinho            | `src/modules/cart/`      | 3, 5, 6, 7, 9    |
| Item (linha)                     | Uma edição de um NFT + quantidade, dentro do carrinho                                                            | O NFT inteiro                                                             | Carrinho            | `src/modules/cart/`      | 3, 5             |
| Quantidade                       | Número inteiro ≥ 1 e ≤ menor valor entre disponibilidade e limite por pedido                                     | Disponibilidade                                                           | Carrinho            | `src/modules/cart/`      | 3, 9             |
| Cupom                            | Código de desconto aplicado ao carrinho. Pode ser válido, inválido ou expirado                                   | Desconto (o cupom é o código; o desconto é o valor que a cotação calcula) | Carrinho            | `src/modules/cart/`      | 3, 5, 6, 9       |
| Cotação                          | Resposta da API com subtotal, desconto, taxa de rede, total e problemas. **É a referência para fechar o pedido** | Preço do catálogo; resumo calculado no navegador                          | Cotação             | `src/modules/pricing/`   | 3, 5, 7          |
| Resumo de valores                | O que a tela mostra da cotação: subtotal, desconto, taxa de rede e total                                         | A cotação em si (o resumo só exibe)                                       | Cotação             | `src/modules/pricing/`   | 3, 7, 8          |
| Subtotal / Desconto / Total      | Partes da cotação. Total = subtotal − desconto + taxa de rede                                                    | Valores calculados no front                                               | Cotação             | `src/modules/pricing/`   | 3, 5             |
| Taxa de rede                     | Custo simulado da transação na rede escolhida                                                                    | Taxa do marketplace (não existe)                                          | Cotação             | `src/modules/pricing/`   | 3, 5             |
| Cotação desatualizada            | Cotação aceita pelo colecionador que não bate mais com a nova (preço, disponibilidade, cupom ou taxa mudou)      | Erro de rede                                                              | Cotação             | `src/modules/pricing/`   | 3, 7             |
| Carteira                         | Endereço do colecionador em uma rede; principal ou secundária                                                    | Saldo; extensão de navegador (fora do escopo)                             | Carteiras           | `src/modules/wallets/`   | 1, 3, 5, 6, 9    |
| Rede                             | Blockchain escolhida no pagamento (afeta a taxa de rede)                                                         | Rede de internet / condição de rede dos mocks                             | Carteiras           | `src/modules/wallets/`   | 3                |
| Checkout / Pagamento             | Fluxo de dados do colecionador → carteira e rede → revisão → envio do pedido                                     | Confirmação de pedido (tela posterior)                                    | Pagamento e pedidos | `src/modules/checkout/`  | 1, 3, 7, 8, 9    |
| Pedido                           | Compra criada a partir de uma cotação. Estados: pendente → confirmado ou recusado                                | Carrinho; tentativa                                                       | Pagamento e pedidos | `src/modules/checkout/`  | 3, 5, 6, 7, 9    |
| Tentativa de compra              | Um envio do pedido identificado por uma chave. Repetir a mesma tentativa devolve o mesmo pedido                  | Um novo pedido                                                            | Pagamento e pedidos | `src/modules/checkout/`  | 3, 5, 6, 9       |
| Pendente / Confirmado / Recusado | Estados do pedido. Confirmado e recusado são **terminais**: o pedido nunca sai deles                             | "Confirmar" do colecionador (ver abaixo)                                  | Pagamento e pedidos | `src/modules/checkout/`  | 3, 7             |
| Recibo                           | Retrato imutável do pedido confirmado: itens, preços, taxas, total, transação                                    | Cotação atual; catálogo atual                                             | Pagamento e pedidos | `src/modules/checkout/`  | 3, 5, 9          |
| Transação                        | Identificador simulado da compra na rede, com link de exploração simulado                                        | Pedido                                                                    | Pagamento e pedidos | `src/modules/checkout/`  | 3                |
| Perfil                           | Dados editáveis do colecionador (nome, avatar, senha)                                                            | Perfil de Lighthouse (mobile/desktop, seção 10)                           | Perfil              | `src/modules/collector/` | 3, 5, 6, 9       |

## Palavras que mudam de sentido

### Edição

- **Seção 3, "Detalhes do NFT"** e **seção 6**: _edição_ é a variante comprável de um NFT ("edição indisponível", "edição esgotada").
- **Seção 3, "Carrinho de NFTs" / "Perfil" / "Carteiras"**: _edição_ é o ato de alterar ("edição de quantidades", "edição dos dados", "cadastro e edição de carteiras").

Decisão: **Edição** só significa a variante do NFT. Para alterar, uso **alterar** ou **atualizar** ("alterar quantidade", "atualizar perfil"). No código, `Edition` nunca vira nome de ação.

### Confirmação

- **Seção 3, "Confirmação de pedido"** e **seção 7**: tela e estado do pedido que o servidor confirmou.
- **Seção 3, "Pagamento e confirmação"**: "mudanças devem exigir **nova confirmação do usuário**" — é o colecionador aceitando de novo uma cotação que mudou.

Decisão: **Confirmado** é estado do pedido, dito pelo servidor. O ato do colecionador se chama **reconfirmar a cotação**.

# Semana 8: Verificadores (CI + branch protection)

Material: `aula15-verificadores/` de `oliviasmim/pda-especializacao-ia`.

## 1. Os 4 scripts (Lab 1)

`package.json` tem `lint`, `typecheck`, `build` e `test`, mais o agregador `verify`:

| Script      | Comando                                                  |
| ----------- | -------------------------------------------------------- |
| `lint`      | `eslint .`                                               |
| `typecheck` | `tsc -b`                                                 |
| `build`     | `tsc -b && vite build`                                   |
| `test`      | `vitest run` (novo; antes só existia `test:unit`)        |
| `verify`    | `pnpm lint && pnpm typecheck && pnpm build && pnpm test` |

`pnpm verify` local: os 4 passam (33 testes unitários). Os 12 E2E também passam.

## 2. Workflow `.github/workflows/ci.yml`

Copiado do starter, com os mesmos jobs e os mesmos nomes de check: `Lint`, `Type check`, `Build`, `Test`, `Dependency check: vulnerabilidade conhecida (npm audit)` e `Dependency check: revisão do PR (dependency-review-action)`. A branch continua `main`.

Ajustes:

- **npm → pnpm.** O projeto usa `pnpm-lock.yaml` e não tem `package-lock.json`, então `npm ci` falharia em todos os jobs. Cada job instala o pnpm (versão do `packageManager`) e roda `pnpm install --frozen-lockfile`.
- **Jobs antigos mantidos.** E2E (Playwright), Conventional commits e Secrets scan (gitleaks) já existiam no CI anterior. Eles continuam rodando, mas não estão entre os checks obrigatórios.

## 3. Dependency check: o que o audit achou e o tratamento

O primeiro `pnpm audit --audit-level high` local deu **12 high + 1 critical**. Tratamento:

| Pacote (caminho)                              | Severidade | Tratamento                              |
| --------------------------------------------- | ---------- | --------------------------------------- |
| `cross-spawn` (eslint)                        | critical   | override → `^7.1.2`                     |
| `follow-redirects` (axios, **produção**)      | high       | override → `^1.16.3`                    |
| `ws` 7 e 8 (@lhci/cli → lighthouse/puppeteer) | high       | override → `^7.5.15` / `^8.23.2`        |
| `body-parser` (@lhci/cli → express)           | high       | override → `^1.20.9`                    |
| `basic-ftp` (@lhci/cli → proxy-agent)         | high       | override → `^6.2.6`                     |
| `tmp` (@lhci/cli → inquirer)                  | high       | override → `^0.2.7`                     |
| `extract-zip` 2.0.1 (@lhci/cli → puppeteer)   | high       | **ignorado com justificativa** (abaixo) |
| `zod` 3.25.76 (@lhci/cli → chromium-bidi)     | high       | **ignorado com justificativa** (abaixo) |

Exceções em `package.json > pnpm.auditConfig.ignoreGhsas`:

- **GHSA-jmr9-qjv8-65gv e GHSA-7pqw-9j4j-h8q3 (`extract-zip`)**: não existe versão corrigida; a 2.0.1 é a última publicada. O pacote só é usado pelo puppeteer dentro do `@lhci/cli` para descompactar o Chromium baixado do servidor oficial, na máquina de quem roda `pnpm audit:lighthouse`. Não entra no build publicado.
- **GHSA-mrhx-c7xc-m3w5 (`zod` 3.x dentro do `chromium-bidi`)**: a correção só existe no zod 4, que muda a API. Forçar o 4 quebraria o Lighthouse. O zod que a aplicação usa é o 4.6.7, que já está corrigido. O afetado roda só no Lighthouse local e valida mensagens do próprio Chrome, não dados de usuário.

Depois do tratamento: `9 vulnerabilities found — 6 moderate | 3 high (3 ignored)`, ou seja, nenhuma high ou critical sem tratamento. Lint, typecheck, build, testes unitários e E2E continuam passando com os overrides.

## 4. Branch protection: seção 0 do guia

O repositório `fabyolafc/frontend-challenge` é um **fork de um repositório público**, portanto é **público**. Branch protection e rulesets são gratuitos em repositório público, então não precisa de Student Pack. A configuração segue `starter/branch-protection-guia.md` do passo 1 ao 5 (ruleset `proteger-main`, Active, default branch, PR obrigatório e os 5 checks obrigatórios).

## 5. Evidências

- Aba Actions: https://github.com/fabyolafc/frontend-challenge/actions
- Primeira execução do CI (push no `main`, commit `a9e7d43`): **verde**, com os 8 jobs aplicáveis passando (Lint, Type check, Build, Test, Dependency check audit, E2E, Secrets scan; Conventional commits e dependency-review só rodam em PR): https://github.com/fabyolafc/frontend-challenge/actions/runs/48446546631
- Ruleset `proteger-main` (Active, default branch, PR obrigatório e 5 status checks obrigatórios: Lint, Type check, Build, Test e Dependency check: vulnerabilidade conhecida (npm audit)):

  ![Ruleset com os 5 status checks obrigatórios](prints/branch-protection-ruleset.png)

### Prova de que a trava está ativa

Tentativa de push direto no `main` depois de configurar o ruleset:

```text
$ git push origin HEAD:main
remote: - 5 of 5 required status checks are expected.
 ! [remote rejected] HEAD -> main (push declined due to repository rule violations)
error: failed to push some refs to 'https://github.com/fabyolafc/frontend-challenge.git'
```

O GitHub recusou. A partir de agora, mudanças só entram no `main` por Pull Request, e com os 5 checks verdes. Este próprio documento entrou por PR.

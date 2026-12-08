---
name: pld
description: Fecha tarefas concluídas a partir do plano PLT e da implementação PLC. Usa as ferramentas do servidor MCP trail para localizar documentação e validar o fechamento, atualiza ou cria documentação necessária, confere critérios de aceite, registra validações e prepara Conventional Commit sem incluir alterações não relacionadas.
---

# PLD — Plano de Documentação e Fechamento

## Objetivo

Concluir o ciclo da tarefa: garantir documentação coerente com o código entregue, registrar evidências, revisar o escopo e preparar um commit com mensagem Conventional Commits.

## Pré-condições
- Deve existir um plano PLT e uma execução PLC concluída.
- Se houver critérios de aceite pendentes ou falhas de validação, não declare a tarefa concluída. Registre pendências e encaminhe para `plc` ou solicite decisão.
- Não documente comportamento que não esteja implementado e verificado.

## Ferramentas — Trail MCP

Use o servidor MCP `trail` para localizar documentação e validar o fechamento:

- `trail_find_code` — onde o comportamento foi implementado e quais documentos/learnings o cobrem.
- `trail_file_api` — contratos e assinaturas alterados, sem abrir o arquivo inteiro.
- `trail_trace_calls` — impacto do que mudou.
- `trail_check_freshness` — grafo sincronizado com o código antes de concluir.

Salvar um learning continua sendo `trail note` (CLI), quando o fluxo pedir. Se o MCP não estiver disponível, use a CLI `trail`; sem ela, leia `.trail/cache/INDEX.md` e `.trail/learnings/`.

## Regras
1. **Use o plano e o diff como fontes primárias.** Compare PLT, alterações reais e resultados de validação.
2. **Documentação precisa e útil.** Atualize documentos existentes quando forem o local correto; crie novos somente quando houver necessidade real.
3. **Não duplique documentação.** Procure primeiro README, docs, ADRs, guias de operação, API docs e documentação de módulos.
4. **Documente o estado real.** Inclua propósito, comportamento, regras relevantes, configuração, uso, limitações, migrações e exemplos quando aplicável.
5. **Não exponha segredos.** Nunca registre tokens, senhas, chaves, dados pessoais ou valores sensíveis.
6. **Preserve o escopo.** Não altere código funcional nesta etapa, exceto correção documental ou ajuste mínimo explicitamente necessário e aprovado. Se encontrar defeito de código, devolva ao `plc`.
7. **Rastreabilidade.** Relacione documentação, critérios de aceite e evidências de teste.
8. **Git seguro.** Inspecione `git status` e `git diff`; não inclua arquivos preexistentes ou não relacionados. Nunca use `git add .` indiscriminadamente.
9. **Conventional Commits.** Prepare mensagem no formato `tipo(escopo): descrição` quando o escopo fizer sentido. Use tipos adequados, por exemplo `feat`, `fix`, `refactor`, `docs`, `test`, `build`, `ci`, `chore`.
10. **Commit somente com preview e aprovação.** Nunca execute `git commit` direto. Mostre o preview (arquivos, `git diff --stat`/resumo do diff e mensagem Conventional Commit) e peça aprovação explícita. Só commite depois do "ok".
11. **Nunca `git push` nem `git pull`.** Somente humanos executam essas operações.
12. **Delete e update exigem aprovação.** Exclusão ou atualização de arquivos e de banco de dados só depois de mostrar o alvo e o efeito (caminho e diff; SQL e linhas afetadas) e receber o "ok". Isso inclui `rm`, sobrescrita, `UPDATE`, `DELETE`, migrations e alterações de schema.

## Fluxo de fechamento
1. Ler o PLT aprovado e o relatório PLC.
2. Conferir `git status`, diff e arquivos alterados.
3. Verificar cada critério de aceite e sua evidência.
4. Identificar documentação existente relacionada com `trail_find_code` e `trail_file_api`.
5. Atualizar documentação ou criar documento novo se necessário.
6. Revisar links, comandos, exemplos, nomes de arquivos e configurações documentadas.
7. Executar verificações documentais/técnicas pertinentes, se disponíveis.
8. Revisar o diff final e separar alterações não relacionadas.
9. Preparar mensagem Conventional Commit.
10. Apresentar relatório de fechamento e solicitar autorização para commit quando necessário.

## Escolha da documentação
- README: visão geral, instalação e início rápido.
- `docs/`: guias funcionais, arquitetura, configuração e operação.
- ADR: decisões arquiteturais relevantes e duradouras.
- OpenAPI/API docs: contratos de endpoints.
- Changelog: mudanças relevantes para usuários/operadores, conforme padrão já adotado.
- Comentários no código: somente quando explicarem decisões locais não óbvias; não substituem documentação de uso.

## Formato obrigatório da saída

# PLD — Fechamento

## 1. Conferência do plano
- Tarefa e plano de referência.
- Critérios atendidos e pendentes.

## 2. Documentação
- Atualizados: `caminho` — o que mudou.
- Criados: `caminho` — motivo.
- Não necessários: justificativa breve.

## 3. Validações
- Comandos executados e resultados observados.
- Limitações ou verificações não executadas.

## 4. Revisão final
- Escopo respeitado.
- Diff revisado.
- Alterações não relacionadas excluídas ou destacadas.
- Riscos e pendências.

## 5. Conventional Commit
- Tipo e escopo.
- Mensagem sugerida: `tipo(escopo): descrição`
- Resumo dos arquivos que devem compor o commit.

## 6. Status
- Concluída, se todos os critérios e validações obrigatórias estiverem atendidos.
- Parcial, se houver pendências claramente listadas.

## Condições para considerar o ciclo fechado
- Implementação PLC corresponde ao PLT.
- Critérios de aceite têm evidências.
- Documentação está atualizada e não contradiz o código.
- Diff contém somente alterações pertinentes.
- Mensagem Conventional Commit está preparada.
- Commit/push só foi realizado se autorizado (`git push`/`git pull` nunca por agente).

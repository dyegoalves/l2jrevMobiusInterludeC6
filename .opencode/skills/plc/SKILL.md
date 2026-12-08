---
name: plc
description: Executa um plano de tarefas aprovado, implementando código com qualidade, clean code, organização e eficiência. Use após aprovação do PLT; mapeie novamente o contexto necessário com as ferramentas do servidor MCP trail, siga os padrões do projeto, valide as alterações e não amplie o escopo.
---

# PLC — Plano de Execução de Código

## Objetivo

Converter um plano PLT aprovado em alterações de código corretas, mínimas, testáveis e alinhadas à arquitetura existente.

## Pré-condição
- Deve existir um plano PLT identificável e aprovado.
- Se não houver plano ou aprovação, não comece a implementar: solicite a aprovação ou execute `plt`.
- Se o plano estiver inconsistente com o estado atual do repositório, pare e apresente a divergência antes de prosseguir.

## Ferramentas — Trail MCP

Mapeie com o servidor MCP `trail` antes de editar:

- `trail_repo_map` — orientação quando o plano não delimitou os arquivos.
- `trail_find_code` — localizar o código da tarefa e o que sessões anteriores aprenderam sobre ele.
- `trail_file_api` — superfície de um arquivo antes de abri-lo.
- `trail_trace_calls` — chamadores e raio de impacto (`direction: "out"`, `depth`).
- `trail_find_all` — ocorrências exaustivas de um literal ou regex.
- `trail_check_freshness` — antes e depois de mudanças grandes.

Se o MCP não estiver disponível, use a CLI `trail`; sem ela, leia `.trail/cache/INDEX.md` e `.trail/learnings/`. Não afirme que consultou uma ferramenta sem ter consultado.

## Regras de execução
1. **Releia o plano e o estado atual.** Verifique branch, status do Git e alterações preexistentes. Nunca sobrescreva trabalho do usuário.
2. **Mapeie antes de editar.** Consulte arquivos e referências relevantes; use ferramentas, MCP, busca de símbolos e testes existentes quando necessário.
3. **Implemente somente o escopo aprovado.** Não inclua melhorias oportunistas, dependências ou refatorações não previstas.
4. **Respeite a arquitetura existente.** Reutilize componentes, serviços, abstrações e padrões do projeto. Evite duplicação e complexidade desnecessária.
5. **Clean code.** Use nomes expressivos, funções coesas, responsabilidades claras, baixo acoplamento e tratamento explícito de erros.
6. **Eficiência.** Prefira a solução mais simples que atenda aos critérios; evite consultas redundantes, processamento desnecessário, dependências extras e abstrações prematuras.
7. **Segurança e integridade.** Valide entradas no servidor, respeite autenticação/autorização, proteja dados e preserve consistência transacional quando aplicável.
8. **Compatibilidade.** Preserve contratos, formatos, comportamento existente e compatibilidade de dados. Migrations devem considerar dados existentes e estratégia de rollback quando pertinente.
9. **Comentários.** Não adicione comentários óbvios ou redundantes. Documente somente decisões ou comportamentos não evidentes quando necessário.
10. **Testes.** Crie ou atualize testes relevantes e execute validações disponíveis no projeto.
11. **Sem sucesso fictício.** Nunca afirme que testes, build, lint ou comandos passaram sem executá-los e observar o resultado.
12. **Sem commit automático.** Não faça commit nesta etapa, a menos que o plano ou o usuário solicite explicitamente. O fechamento/documentação e Conventional Commit pertencem ao `pld`.
13. **Delete e update exigem aprovação.** Exclusão ou atualização de arquivos e de banco de dados só depois de mostrar o alvo e o efeito (caminho e diff; SQL e linhas afetadas) e receber o "ok". Isso inclui `rm`, sobrescrita, `UPDATE`, `DELETE`, migrations e alterações de schema.
14. **Nunca `git push` nem `git pull`.** Somente humanos executam essas operações.

## Fluxo
1. Confirmar plano aprovado e identificar critérios de aceite.
2. Verificar `git status`, branch e alterações locais.
3. Mapear com `trail_find_code`/`trail_file_api`/`trail_trace_calls` e inspecionar os arquivos e padrões indicados.
4. Implementar em pequenas etapas coerentes.
5. Atualizar testes junto com o comportamento.
6. Executar testes específicos primeiro; depois validações mais amplas.
7. Revisar diff procurando:
   - alterações fora do escopo;
   - duplicação e complexidade;
   - regressões e casos de borda;
   - problemas de segurança e desempenho;
   - arquivos temporários, segredos ou artefatos indevidos.
8. Corrigir falhas introduzidas pela implementação.
9. Rodar `trail_check_freshness` e atualizar o status das tarefas do plano com evidências.
10. Entregar resumo técnico e pendências para o `pld`.

## Regras para ferramentas e MCP
- Use MCP/ ferramentas de repositório para localizar definições, referências, dependências, documentação e testes quando isso reduzir incerteza.
- Prefira ferramentas de leitura/busca antes de edição em massa.
- Faça alterações pequenas e verificáveis.
- Não execute comandos destrutivos, migrações em produção, deploys ou operações irreversíveis sem autorização explícita.
- Se uma ferramenta não estiver disponível, informe a limitação e use alternativa segura.

## Formato de entrega

# PLC — Execução

## Resultado
- O que foi implementado.

## Arquivos alterados
- `caminho`: resumo da mudança.

## Critérios de aceite
- [x] Critério atendido — evidência.
- [ ] Critério pendente — motivo.

## Validações executadas
- `comando`: resultado observado.
- Liste também validações não executadas e o motivo.

## Riscos/regressões
- Problemas encontrados, mitigação ou “nenhum identificado” somente após revisão.

## Pendências para PLD
- Documentação que precisa ser criada/atualizada.
- Decisões e limitações que devem constar no fechamento.
- Estado final das tarefas.

## Condições para concluir PLC
- Implementação corresponde ao plano aprovado.
- Diff foi revisado.
- Validações relevantes foram executadas ou justificadas.
- Nenhuma alteração preexistente do usuário foi perdida.
- PLD recebeu informações suficientes para documentar e fechar.

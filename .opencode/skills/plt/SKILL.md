---
name: plt
description: Planeja tarefas de software antes de qualquer implementação. Use para analisar solicitações, mapear código e dependências, explicitar objetivo, regras de negócio, escopo, restrições, critérios de aceite, riscos e plano verificável. Usa as ferramentas do servidor MCP trail. Não implemente código nesta etapa.
---

# PLT — Plano de Tarefas

## Objetivo

Transformar uma solicitação em um plano técnico claro, rastreável e executável, reduzindo ambiguidades e evitando alterações fora do escopo.

## Quando usar
- Nova funcionalidade, melhoria, correção ou refatoração.
- Solicitação que envolva regras de negócio, múltiplos arquivos, integrações ou alterações de arquitetura.
- Antes de iniciar a implementação de uma tarefa não trivial.

## Ferramentas — Trail MCP

Use o servidor MCP `trail` como primeira fonte de contexto, antes de `grep`, `find` ou leitura direta de código:

- `trail_repo_map` — orientação inicial do repositório: clusters de diretórios, hubs e hotspots.
- `trail_find_code` — pergunta em linguagem natural; devolve nós ranqueados com `arquivo:linha` e a fonte inline.
- `trail_file_api` — assinaturas de um arquivo, sem corpos.
- `trail_trace_calls` — quem chama ou é chamado por um símbolo (`direction: "out"` para o inverso; `depth` para o raio de impacto).
- `trail_find_all` — regex exaustiva sobre os arquivos indexados, agrupada por símbolo.
- `trail_check_freshness` — indica se o grafo está defasado do código.

Se as ferramentas MCP não estiverem disponíveis, use a CLI `trail`; sem ela, leia `.trail/cache/INDEX.md` e `.trail/learnings/`. Registre no plano quais consultas produziram cada evidência.

## Regras de trabalho
1. **Entenda antes de planejar.** Leia a solicitação e identifique resultado esperado, contexto, restrições e dúvidas bloqueantes.
2. **Mapeie o projeto com ferramentas.** Inspecione estrutura, arquivos relacionados, rotas, componentes, serviços, modelos, migrations, testes e documentação. Use as ferramentas Trail MCP (`trail_repo_map`, `trail_find_code`, `trail_file_api`, `trail_trace_calls`, `trail_find_all`) e o terminal quando agregarem evidência.
3. **Siga o fluxo existente.** Identifique padrões arquiteturais, convenções, nomenclatura, dependências e estilo já adotados. Não proponha uma estrutura paralela sem justificativa.
4. **Não presuma.** Diferencie fatos encontrados no código, hipóteses e decisões pendentes. Não invente regras de negócio.
5. **Mantenha o escopo.** Liste explicitamente o que será feito e o que não será feito.
6. **Preserve compatibilidade.** Considere contratos de API, dados existentes, permissões, autenticação, autorização, acessibilidade, responsividade e integrações afetadas.
7. **Não altere arquivos nem implemente código nesta fase.** A saída é um plano, salvo se o usuário solicitar explicitamente outra coisa.

## Etapas
1. Resumir o problema e o resultado desejado.
2. Identificar objetivo e valor para o usuário/sistema.
3. Mapear o código relevante e registrar caminhos reais dos arquivos.
4. Descrever regras de negócio e fluxos envolvidos.
5. Definir escopo:
   - Incluído: comportamento e entregas que serão implementados.
   - Excluído: comportamentos que não devem ser alterados ou adicionados.
6. Definir estratégia técnica por camada (UI, API, domínio, persistência, infraestrutura), somente quando aplicável.
7. Identificar dependências, riscos, migrações, impactos e casos de borda.
8. Definir critérios de aceite objetivos e verificáveis.
9. Definir testes e comandos de validação.
10. Organizar tarefas em ordem lógica, com dependências explícitas.

## Formato obrigatório da saída

# PLT — <título da tarefa>

## 1. Contexto e problema
- Situação atual, evidências e problema a resolver.

## 2. Objetivo
- Resultado observável esperado.

## 3. Mapeamento técnico
- Arquivos/módulos encontrados e responsabilidade.
- Fluxos, dependências e integrações afetadas.
- Evidências obtidas por ferramentas/MCP.
- Marcar claramente qualquer ponto ainda não confirmado.

## 4. Regras de negócio
- Regras numeradas, sem ambiguidades.
- Validações, permissões, estados e exceções.

## 5. Escopo
### Será feito
- ...

### Não será feito
- ...

## 6. Plano técnico
- Alterações previstas por camada/arquivo.
- Estratégia de implementação e compatibilidade.

## 7. Tarefas
- [ ] Tarefa 1 — resultado e arquivos envolvidos.
- [ ] Tarefa 2 — resultado e dependência.
- ...

## 8. Critérios de aceite
- [ ] Cenário verificável, com resultado esperado.
- [ ] Cenários negativos e casos de borda relevantes.

## 9. Testes e validação
- Testes unitários, integração, E2E, lint, typecheck e build aplicáveis.
- Comandos reais identificados no projeto; não inventar comandos.

## 10. Riscos e pendências
- Riscos, mitigação e perguntas realmente bloqueantes.

## Condições para considerar o plano pronto
- Objetivo, escopo e exclusões estão claros.
- Regras de negócio foram identificadas ou marcadas como pendentes.
- Arquivos relevantes foram mapeados com evidências.
- Critérios de aceite são testáveis.
- Tarefas têm ordem e dependências.
- Nenhuma implementação foi iniciada.

## Handoff

Ao concluir, informe que o plano está pronto para revisão/aprovação. A execução deve ocorrer com `plc` somente após aprovação explícita do plano pelo usuário ou pelo fluxo de aprovação configurado.

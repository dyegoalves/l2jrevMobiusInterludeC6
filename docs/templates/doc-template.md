# Template de Documentação

Template padrão dos documentos deste projeto. Copie a estrutura, troque os valores e mantenha as seções na mesma ordem — a ordem fixa é o que deixa o documento previsível para leitura humana e para busca automática.

## Regras para quem escreve (e para a IA)

1. **Sempre comece pelo `h1`**, seguido do bloco de badges, da linha de status e dos tópicos. Nada antes disso.
2. **Use apenas `##` para seções**, sempre desta lista e nesta ordem: Descrição, Funcionalidades, Regras de negócio, Implementação, Pré-requisitos, Como rodar, Casos de uso, Tarefas em aberto, Referências, Licença. Não pule nível nem invente seção fora da lista; se precisar de subtítulo, use `###`. Seções sem conteúdo aplicável são omitidas — nunca deixadas vazias (`Pré-requisitos` e `Como rodar` são as mais comuns de omitir).
3. **Uma regra, um dono.** Cada regra ou assunto tem um único arquivo de referência; os demais documentos linkam para a seção dele em vez de repetir o texto. Antes de escrever, busque a regra em `docs/` (`grep -rn "<termo>" docs/`) e referencie se já existir.
4. **Centralize antes de dividir.** Prefira um arquivo por assunto com seções; só crie ou desdobre em outro arquivo quando o conteúdo **sair do assunto** do documento — nunca por tamanho ou contagem de linhas. Mudança de uma regra deve tocar o menor número de arquivos possível.
5. **Nada de quebra manual de linha na prosa**: escreva o parágrafo em uma linha só e deixe o editor quebrar.
6. **Tabelas para dados, listas para passos.** Toda tabela começa com cabeçalho e usa `|` alinhado.
7. **Números, códigos e caminhos exatos** (`AVRECUP`, `modulos/cursos.php:1068`) — nunca "o arquivo de recursos".
8. **Não use emoji fora dos marcadores do template** (`:small_blue_diamond:`, `:heavy_check_mark:`, `:warning:`). Tarefas usam checkbox GFM: `- [ ]` para aberta e `- [x]` para concluída.
9. **Status sempre explícito**: `concluído`, `em desenvolvimento`, `em elaboração` ou `obsoleto`.

---

# Título do Projeto ou Assunto

<p align="center">
  <img src="https://img.shields.io/static/v1?label=taurus&message=sapien&color=blue&style=for-the-badge"/>
  <img src="https://img.shields.io/static/v1?label=m%C3%B3dulo&message=cursos&color=green&style=for-the-badge"/>
  <img src="https://img.shields.io/static/v1?label=vers%C3%A3o&message=1.0&color=lightgrey&style=for-the-badge"/>
  <img src="https://img.shields.io/static/v1?label=atualizado&message=03%2F11%2F2026&color=informational&style=for-the-badge"/>
</p>

<table width="100%">
<tr><td><b>Título</b></td><td>Título do Projeto ou Assunto</td></tr>
<tr><td><b>Módulo</b></td><td>Cursos</td></tr>
<tr><td><b>Domínio</b></td><td>Assunto curto do documento</td></tr>
<tr><td><b>Versão</b></td><td>1.0</td></tr>
<tr><td><b>Data</b></td><td>03/11/2026</td></tr>
<tr><td><b>Status</b></td><td>em elaboração</td></tr>
</table>

### Tópicos

:small_blue_diamond: [Descrição](#descrição)

:small_blue_diamond: [Funcionalidades](#funcionalidades)

:small_blue_diamond: [Regras de negócio](#regras-de-negócio)

:small_blue_diamond: [Implementação](#implementação)

:small_blue_diamond: [Pré-requisitos](#pré-requisitos)

:small_blue_diamond: [Como rodar](#como-rodar)

:small_blue_diamond: [Casos de uso](#casos-de-uso)

:small_blue_diamond: [Tarefas em aberto](#tarefas-em-aberto)

:small_blue_diamond: [Referências](#referências)

## Descrição

<p align="justify">
O que é, para que serve e qual problema resolve. Um ou dois parágrafos, sem jargão desnecessário.
</p>

## Funcionalidades

:heavy_check_mark: Funcionalidade 1

:heavy_check_mark: Funcionalidade 2

## Regras de negócio

- Regra objetiva, uma por linha.
- O que é proibido também entra aqui.

## Implementação

| Arquivo / símbolo | Papel |
| ----------------- | ----- |
| `caminho/arquivo.php` | o que faz |

```text
Saída literal, comando ou estrutura de dados.
```

## Pré-requisitos

:warning: Dependência obrigatória e onde baixar.

## Como rodar

```bash
comando exato
```

## Casos de uso

Descrição do cenário e do resultado esperado. Use tabela quando houver mais de dois casos.

## Tarefas em aberto

- [ ] Tarefa 1

- [ ] Tarefa 2

## Referências

- Documento relacionado e caminho relativo.
- Trecho de código de origem (`arquivo:linha`).

## Licença

Uso interno — Taurus (Sapien).

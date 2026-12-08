## Templates HTML — Flowbite (referência local)

Componentes de UI devem seguir os **componentes do Flowbite**, espelhados offline em `/home/dyegoalves/projetos/flowbite/` (clone do flowbite.com; não é dependência do projeto, é só referência de markup):

- Componentes: `site/docs/components/<nome>/index.html` — 44 páginas (`tables`, `card`, `dropdowns`, `modal`, `forms`, `list-group`, `badge`, `alerts`, `pagination`, `timeline`, `spinner`, `tooltips`, `tabs`, …). O markup de cada exemplo está no HTML renderizado.
- Ícones: `site/icons/index.html` (751 ícones, app Next.js).
- Ver rodando: `python3 -m http.server 8000 -d /home/dyegoalves/projetos/flowbite/site` → `http://localhost:8000/docs/`.
- Índice do clone e regras de navegação: `/home/dyegoalves/projetos/flowbite/README.md`.

**Ao usar no Taurus:** o projeto usa Tailwind v4 com prefixo `tw:` (`tw:flex`, `tw:bg-white`), então o markup do Flowbite entra com o prefixo (`class="tw:rounded-lg tw:shadow-sm"`) — sem preflight (o reset continua `src/frontend/reset.css`) e com a paleta `brand` do projeto.

Build do CSS (já fiado): entrada `tailwind` no `src/webpack.config.js` a partir de `src/frontend/tailwind.css` (`@import "tailwindcss/theme.css"|"utilities.css" layer(...) prefix(tw)` + `@theme` + `@source "./"`), via `postcss-loader`/`@tailwindcss/postcss` (`src/postcss.config.js`). `cd src && npm run build-prd` gera `/tailwind.min.css`, carregado por `src/frontend/index.html`. Node ≥ 20. Classe `tw:` nova só aparece depois desse build.

O JS do Flowbite não está no projeto: comportamento (dropdown/modal/select) fica com Bootstrap + helpers do SPA (`SPA.showApp`, `data-toggle="dropdown"`, `.form-control`).

## Documentação — centralizar antes de dividir

Ao criar ou alterar `docs/`, estas regras são obrigatórias:

- **Uma regra, um dono.** Cada regra/assunto tem um único arquivo de referência. Nos demais documentos, linke a seção (`[texto](arquivo.md#seção)`) em vez de repetir o texto.
- **Centralize em menos arquivos.** Prefira um arquivo por assunto/domínio com seções; só crie ou desdobre arquivo quando o conteúdo **sair do assunto** do documento — não por tamanho, contagem de linhas ou seção longa. Alterar uma regra deve mexer no menor número de arquivos possível.
- **Antes de escrever, busque:** `grep -rn "<termo>" docs/`. Se a regra já existe, referencie — não copie.
- Template e estrutura obrigatória: `docs/templates/doc-template.md`.

Vale também para specs de feature (ex.: `docs/importacao-cursos/`): o critério fica no doc do domínio e os outros apontam para ele.

## Git — commit com preview e aprovação

Nunca execute `git commit` direto. Antes de commitar, mostre o preview (arquivos alterados, resumo do diff e mensagem proposta) e peça aprovação explícita do usuário. Só commite depois do "ok".

`git push` e `git pull` são expressamente proibidos: somente humanos executam essas operações.

## Delete e update — aprovação obrigatória

Exclusão ou atualização de arquivos e de banco de dados exige aprovação explícita antes da execução. Mostre o alvo e o efeito (caminho e resumo/diff para arquivos; SQL e linhas afetadas para banco) e aguarde o "ok". Isso inclui `rm`, sobrescrita, `UPDATE`, `DELETE`, migrations e alterações de schema.

# Distribuicao

O conteudo de `servidorl2/` esta versionado direto no git.

## O que entra

- `servidorl2/game/data/` — scripts, stats, html, spawns, configs de jogo
- `servidorl2/game/config/` — configuracao do GameServer
- `servidorl2/libs/`, `servidorl2/login/`, `servidorl2/images/`
- `servidorl2/db_installer/` — dump que cria o banco + `.my.cnf`
- `readme.txt`, `start_servers.sh`

## O que fica fora (`.gitignore`)

| Caminho | Motivo |
|---|---|
| `servidorl2/game/log/` | runtime (logs do GameServer) |
| `mysql/` | dados do MySQL (volume local) |

## Fluxo de versao

Editar `servidorl2/` → `git add` → commitar.

Clonando em outra maquina, `docker compose up --build` ja funciona
(o `Dockerfile` le de `servidorl2/` direto).

> Obsoleto: `create_zip.sh` e `servidor-interludel2.zip` sao o mecanismo
> antigo de versao (zip). Mantidos por enquanto.

# Segurança — mudanças aplicadas em 24/12/2026 e 26/12/2026

Este documento registra as alterações de segurança feitas no servidor que afetam este projeto. Nenhum segredo é reproduzido aqui; credenciais ficam em `.env` com permissão `600`.

Referências globais:
- Relatório completo: `/root/projetos/relatorio-seguranca-2026-12-24.md`
- Inventário de portas/serviços: `/root/projetos/inventario-portas-servicos.md`
- Backups das configurações anteriores: `/root/backup-seguranca-20261224/`

## Portas e rede

- MySQL `3306` deixou de responder em `0.0.0.0` e passou a `127.0.0.1:${DB_PORT:-3306}`.
- `l2docker-server`: portas `2106`, `7777` e `9014` vinculadas a `192.168.18.144` (somente interface LAN).
- `manager-web`: porta `8090` vinculada a `127.0.0.1` (acesso por túnel SSH: `ssh -L 8090:127.0.0.1:8090 dyegolinux@192.168.18.144`).
- Novo serviço `docker-actions`: porta interna `8092`, sem `ports:` publicados.
- Firewall do servidor: UFW com `default deny incoming` + chain `DOCKER-USER` persistente (`/usr/local/sbin/docker-user-hardening.sh`, `docker-hardening.service`). SSH e portas do jogo somente da LAN `192.168.18.0/24`.

## Credenciais do MySQL

- Senhas dos usuários `lineage` e `root` rotacionadas (40 caracteres aleatórios).
- Atualizados: `.env`, `servidorl2/login/config/LoginServer.ini`, `servidorl2/game/config/Server.ini`, `servidorl2/db_installer/.my.cnf` e `.env.example`.
- `docker-compose.yml` não usa mais senhas padrão: exige `MYSQL_PASSWORD` e `MYSQL_ROOT_PASSWORD` via `.env` (`:?`).
- Permissões: `.env` e `.my.cnf` em `600`; arquivos `.ini` em `640`.
- Os arquivos `servidorl2/db_installer/.my.cnf`, `servidorl2/login/config/LoginServer.ini` e `servidorl2/game/config/Server.ini` deixaram de ser versionados (removidos do índice do git e adicionados ao `.gitignore`) por conterem credenciais. Eles continuam presentes no servidor; em um clone novo é preciso recriá-los/configurá-los com as senhas do `.env`.

## `manager-web` sem socket Docker

- Criado `docker-actions/`:
  - API HTTP interna na porta `8092`, autenticada por `DOCKER_ACTIONS_TOKEN` (`x-actions-token`).
  - Allowlist fixa de containers: `l2docker-server`, `l2docker-db`.
  - Operações permitidas: `inspect`, `logs`, `start`, `stop`, `restart`.
  - Container sem portas publicadas, `cap_drop: ALL`, rootfs `read_only`, `no-new-privileges`.
- `manager-web`:
  - Removido o volume `/var/run/docker.sock`.
  - Removido `docker-cli` da imagem; adicionado `mysql2` (`package.json`) para acesso direto ao MySQL.
  - `npm` e `corepack` removidos do runtime da imagem.
  - Novas variáveis: `MYSQL_HOST`, `MYSQL_USER`, `MYSQL_PASSWORD`, `DOCKER_ACTIONS_URL`, `DOCKER_ACTIONS_TOKEN`.
  - Endpoints preservados: login, sessão, status, logs, contas, personagens e ações de container.

## `docker-guard` sem expor o socket ao `docker-actions` (26/12/2026)

- `docker-actions` não monta mais `/var/run/docker.sock`; passou a usar `DOCKER_HOST=tcp://docker-guard:2375` (redes `ntw` e `dockersock`).
- Novo serviço `docker-guard` (`docker-guard/guard.js`, `docker-guard/Dockerfile`):
  - Único serviço com `/var/run/docker.sock` montado (`:ro`), somente na rede interna `dockersock` (`internal: true`), sem portas publicadas, `cap_drop: ALL`, rootfs `read_only`, `no-new-privileges`.
  - Proxy HTTP mínimo com allowlist exata: `HEAD/GET /_ping`; `GET /v*/containers/{l2docker-server|l2docker-db}/(json|logs)`; `POST /v*/containers/{l2docker-server|l2docker-db}/(start|stop|restart)`.
  - Aceita nome ou ID real do container (ID validado contra o daemon via socket); qualquer outra rota/container recebe `403`.
- A imagem `tecnativa/docker-socket-proxy` foi descartada: com `CONTAINERS=1` + `POST=1` (necessários para logs e start/stop/restart) o template libera também `containers/create`, `containers/*/exec` e `DELETE`, não entregando menor privilégio.

## Imagens

- `mysql:8.4` fixada por digest e atualizada para `sha256:40cbe63f35f4ebcf8261d4bf3eceabce8a7d0043fef38b36315206a0c91a60ea`.
- `Dockerfile` do `l2docker-server`: base `eclipse-temurin:21-jdk` fixada em `sha256:a23dfdaf46f0fed2a5332565fe504fc02cfe0149ca68f6a58722ab96020cf68d` com `apt-get update && apt-get upgrade -y`.
- `manager-web` e `docker-actions`: build com `apk upgrade --no-cache`.

## Arquivos alterados/criados

- `.env` (não versionado), `.env.example`
- `docker-compose.yml`
- `Dockerfile`
- `servidorl2/login/config/LoginServer.ini`
- `servidorl2/game/config/Server.ini`
- `servidorl2/db_installer/.my.cnf`
- `manager-web/server.js`, `manager-web/Dockerfile`, `manager-web/package.json`
- `docker-actions/server.js`, `docker-actions/Dockerfile`
- `docker-guard/guard.js`, `docker-guard/Dockerfile`

## Validação executada

- `l2docker-db` healthy; login `lineage` e `root` com senhas novas; senha antiga rejeitada.
- `l2docker-server` iniciou, carregou e registrou no login; portas `2106/7777/9014` ativas na LAN.
- Painel: login, `/api/status`, `/api/logs/l2docker-server`, `/api/accounts`, `/api/accounts/admin/chars` e restart do `l2docker-server` OK.
- `docker-actions`: token inválido retorna 401; container fora da allowlist e rota inexistente retornam 404.
- `docker-guard` (26/12/2026): `inspect`, `logs` e `restart` do `l2docker-server` via `docker-actions` retornaram 200; `ps`, `exec`, `images`, `run` e `inspect` de outro container (por nome e por ID) retornaram 403; `docker-actions` sem mount do socket.
- Trivy: `manager-web` e `docker-actions` com 0 HIGH / 0 CRITICAL; `l2docker-server` com 5 HIGH (stdlib Go embutido); `mysql:8.4` com 2 CRITICAL + 42 HIGH.

## Correções Trivy — 28/12/2026

- `l2docker-db` passou a usar imagem derivada `l2docker-mysql:8.4-patched` (`mysql-image/Dockerfile`), com `gosu` reconstruído com Go 1.25.14 (CVE-2025-68121) e remoção do `mysql-shell`/Python/certifi (CVE-2026-144304).
- Container `l2docker-db` recriado e healthy; dados em `./mysql` preservados.
- Trivy: `mysql:8.4` 2 → 0 CRITICAL.
- Validação: `manager-web` HTTP 200 em `127.0.0.1:8090`; demais containers permanecem up.
- Imagens com nomes padronizados (`<projeto>-<serviço>:<versão>`): `l2docker-mysql:8.4-patched`, `l2docker-server:1.0.0`, `l2docker-manager-web:1.0.0`, `l2docker-docker-actions:1.0.0` e `l2docker-docker-guard:1.0.0`. Containers também com prefixo do projeto: `l2docker-db`, `l2docker-server`, `l2docker-manager-web`, `l2docker-docker-actions`, `l2docker-docker-guard`; recriados e validados (manager-web HTTP 200; serviços internos conectam via rede `ntw`; `l2docker-db` healthy).
- Arquivos alterados/criados: `mysql-image/Dockerfile`, `docker-compose.yml`, `SEGURANCA.md`. Relatório completo: `/root/projetos/seguranca/trivy/l2docker/2026-12-28/RELATORIO.md`. Rebuild: `docker compose build && docker compose up -d`; rollback do banco: usar `mysql:8.4@sha256:40cbe63f35f4ebcf8261d4bf3eceabce8a7d0043fef38b36315206a0c91a60ea`.

## Pendências

- Restam 5 HIGH no `l2docker-server` e HIGH de base/imagem no MySQL (reavaliar em atualização futura).
- Reboot do servidor pendente para carregar kernel/libc atualizados.
- Backups diários em `/var/backups/servidor` (03:30, retenção 7 dias); falta copiar para destino externo.

# Manager web

Painel proprio em `manager-web/` (Node 24 + `mysql2`) para operar o servidor.

## Acesso

```
http://<IP_DO_HOST>:8090
```

Credenciais definidas em `.env`:

```bash
MANAGER_WEB_USER=admin
MANAGER_WEB_PASSWORD=troque-esta-senha
MANAGER_WEB_PORT=8090
docker compose up -d --build manager-web
```

Login por usuario e senha; a sessao fica em cookie `HttpOnly` assinado pelo servidor,
valida por 12 horas. Sem `MANAGER_WEB_PASSWORD` o servico nao inicia. Apos 5 tentativas
erradas o IP fica bloqueado por 5 minutos.

## Recursos

Menu lateral separa as areas: Servidor (servicos + logs) e Contas.

Dialogos de confirmacao, prompt, formulario e modais sao componentes reutilizaveis em
`manager-web/public/dialog.js` (criar conta, editar conta, parar/reiniciar e remover conta).
Notificacoes (sucesso/erro) sao exibidas tanto no toast global quanto diretamente no topo do modal ativo (`.modal-notice`).

| Area      | O que faz                                                        |
|-----------|------------------------------------------------------------------|
| Servidor  | estado/health/portas, iniciar-parar-reiniciar, botao Logs por servico; acao do painel aparece em destaque por 10s e o log volta ao normal |
| Contas    | listar/buscar, criar, editar em modal unico (login, access level, nova senha, personagens com desconectar, alterar nivel e renomear) e remover em um clique |

Containers gerenciados: `l2docker-server` e `l2docker-db`. Senha de conta e gravada como
`Base64(SHA1(senha))`, formato do LoginServer Interlude.

## Variaveis

| Variavel               | Padrao                | Uso                              |
|------------------------|-----------------------|-----------------------------------|
| `MANAGER_WEB_USER`     | `admin`               | usuario do painel                 |
| `MANAGER_WEB_PASSWORD` | (obrigatoria)         | senha do painel                   |
| `MANAGER_WEB_PORT`     | `8090`                | porta publicada no host           |
| `MYSQL_DATABASE`       | `l2servidor`          | banco usado para contas           |
| `MANAGER_API_URL`      | `http://l2docker-server:8091` | API interna do GameServer (`ManagerApi.java`) |
| `MANAGER_API_PORT`     | `8091`                | porta que o GameServer escuta (interna, nao exposta) |
| `MANAGER_API_TOKEN`    | `l2manager-internal-token` | token compartilhado com `l2docker-server` (troque em `.env`) |
| `DOCKER_ACTIONS_URL`   | `http://docker-actions:8092` | API interna de acoes de container |
| `DOCKER_ACTIONS_TOKEN` | (obrigatoria)         | token enviado em `x-actions-token` para `docker-actions` |
| `TZ`                   | `America/Sao_Paulo`   | fuso do container                 |

## API

Rotas usam o cookie de sessao criado em `/api/login`.

| Metodo | Rota                                    | Uso                         |
|--------|-----------------------------------------|-----------------------------|
| POST   | `/api/login`                            | `{user, password}`          |
| POST   | `/api/logout`                           | encerra a sessao            |
| GET    | `/api/session`                          | usuario logado              |
| GET    | `/api/status`                           | containers + portas         |
| POST   | `/api/containers/<name>/<action>`       | `start`, `stop`, `restart`  |
| GET    | `/api/logs/<name>?lines=200`            | logs + acoes do painel      |
| GET    | `/api/accounts?q=`                      | contas                      |
| POST   | `/api/accounts`                         | `{login, password, accessLevel}` |
| PATCH  | `/api/accounts/<login>`                 | `{password?, accessLevel?, login?}` (login renomeia conta + `characters.account_name`) |
| GET    | `/api/accounts/<login>/chars`           | personagens da conta (`charId`, nome, level, access, online) |
| PATCH  | `/api/chars/<charId>`                   | `{name?, level?}` altera nome (1-16 letras/numeros) e/ou nivel (`1..80` com `exp`); se online, desconecta antes |
| POST   | `/api/chars/<charId>/kick`              | desconecta o personagem online via API interna do GameServer |
| DELETE | `/api/accounts/<login>`                 | remove conta (exceto a propria; sem personagens) |

## Seguranca

O painel **nao monta `/var/run/docker.sock`**. As acoes de container passam por duas camadas internas:

- `docker-actions` (porta interna `8092`, sem publish): API autenticada por `DOCKER_ACTIONS_TOKEN` (`x-actions-token`), com allowlist fixa dos containers `l2docker-server` e `l2docker-db` para `inspect`, `logs`, `start`, `stop` e `restart`.
- `docker-guard` (porta interna `2375`, sem publish, apenas na rede interna `dockersock`): unico servico que monta `/var/run/docker.sock` (somente leitura). Aceita apenas as rotas exatas usadas pelo `docker-actions`; qualquer outra rota ou container retorna `403`.

Assim, um comprometimento do `docker-actions` nao da acesso root ao host. Ainda assim:

- mantenha a `8090` em loopback/tunel SSH ou VPN; nao exponha na internet;
- use senha longa e unica (`openssl rand -hex 16`) e troque periodicamente;
- firewall: `8090` apenas de IPs administrativos (a porta fica publicada em `127.0.0.1`).

Detalhes da implantacao e validacao: [SEGURANCA.md](../SEGURANCA.md).

## Limitacoes

- Remover conta exige que ela nao tenha personagens (evita orfaos) e nao permite
  excluir o usuario logado.
- Editar conta de player online pode ser sobrescrito pelo cache do servidor.
- Alterar nome ou nivel de personagem online desconecta o jogador automaticamente via API interna do GameServer (`servidorl2/game/data/scripts/custom/ManagerApi/ManagerApi.java`, porta `8091` nao exposta no host). Se o `l2docker-server` estiver parado, a operacao falha sem alterar o banco.
- Alterar nivel atualiza `characters.level` e `characters.exp` conforme `experience.xml`; nao altera `character_subclasses`, `sp` ou skills aprendidas (stats base sao recalculados ao entrar no jogo).
- O login renomeado atualiza `accounts.login` e `characters.account_name` na mesma operacao.
- Nao gerencia bans, itens ou eventos; isso fica nos comandos GM in-game.
- Acoes ficam registradas no stdout do container (`docker compose logs manager-web`) e no
  historico em memoria retornado por `/api/logs`; a acao aparece por 10s no painel e os logs
  voltam ao conteudo normal do `l2docker-server`/`l2docker-db`.

## Windows

Mesmo container; Docker Desktop expoe `8090` no host. Use `Test-NetConnection
localhost -Port 8090` para validar. O acesso ao Docker continua restrito a
`docker-actions`/`docker-guard` (Linux containers).

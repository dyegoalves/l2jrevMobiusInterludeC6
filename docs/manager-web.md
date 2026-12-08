# Manager web

Painel proprio em `manager-web/` (Node 24, sem dependencias) para operar o servidor.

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
| Contas    | listar/buscar, criar, editar em modal unico (login, access level, nova senha, personagens com renomear) e remover em um clique |

Containers gerenciados: `servidorl2` e `db`. Senha de conta e gravada como
`Base64(SHA1(senha))`, formato do LoginServer Interlude.

## Variaveis

| Variavel               | Padrao                | Uso                              |
|------------------------|-----------------------|-----------------------------------|
| `MANAGER_WEB_USER`     | `admin`               | usuario do painel                 |
| `MANAGER_WEB_PASSWORD` | (obrigatoria)         | senha do painel                   |
| `MANAGER_WEB_PORT`     | `8090`                | porta publicada no host           |
| `MYSQL_DATABASE`       | `l2servidor`          | banco usado para contas           |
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
| PATCH  | `/api/chars/<charId>`                   | `{name}` renomeia o personagem (1-16 letras/numeros, precisa estar offline) |
| DELETE | `/api/accounts/<login>`                 | remove conta (exceto a propria; sem personagens) |

## Seguranca

O container monta `/var/run/docker.sock`, equivalente a root no host. Portanto:

- nao exponha a 8090 na internet sem HTTPS e auth adicional;
- prefira Tailscale/WireGuard ou tunel SSH;
- senha longa e unica (`openssl rand -hex 16`) e troca periodica;
- firewall: 8090 apenas de IPs administrativos.

## Limitacoes

- Remover conta exige que ela nao tenha personagens (evita orfaos) e nao permite
  excluir o usuario logado.
- Editar conta de player online pode ser sobrescrito pelo cache do servidor.
- Renomear personagem exige ele **offline** (o servidor regrava o nome a partir da
  memoria a cada save). O login renomeado atualiza `accounts.login` e
  `characters.account_name` na mesma operacao.
- Nao gerencia bans, itens ou eventos; isso fica nos comandos GM in-game.
- Acoes ficam registradas no stdout do container (`docker compose logs manager-web`) e no
  historico em memoria retornado por `/api/logs`; a acao aparece por 10s no painel e os logs
  voltam ao conteudo normal do `servidorl2`/`db`.

## Windows

Mesmo container; Docker Desktop expoe `8090` no host. Use `Test-NetConnection
localhost -Port 8090` para validar. O socket funciona via WSL2.

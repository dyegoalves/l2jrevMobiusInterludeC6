# Docker: subir o servidor (passo a passo)

Guia completo para deixar o servidor funcionando do clone ao cliente. Funciona
em Linux, macOS e Windows (Docker Desktop com WSL2).

## Visao geral

Três containers na rede interna `ntw`:

| Container     | Service       | O que roda                          | Porta no host |
|---------------|---------------|-------------------------------------|---------------|
| `db`          | `db`          | MySQL 5.7 + `database.sql`          | `${DB_PORT}` (padrao `3306`) -> `3306` |
| `servidorl2`  | `servidorl2`  | LoginServer (2106/9014) + GameServer (7777) | `2106`, `7777`, `9014` |
| `manager-web` | `manager-web` | Painel web (containers, logs, contas) | `${MANAGER_WEB_PORT}` (padrao `8090`) |

O LoginServer e o GameServer dividem o mesmo container. O `servidorl2` so
inicia depois que o `db` responde ao healthcheck. Nomes internos (`db`,
`servidorl2`) sao fixos pela rede Docker e nao mudam com dominio.

### Host x rede interna

| Porta | Rede Docker | Host (padrao) | Quem usa |
|-------|-------------|---------------|----------|
| `2106` | `servidorl2:2106` | `2106` | LoginServer: conexao inicial do cliente |
| `7777` | `servidorl2:7777` | `7777` | GameServer: conexao do jogo apos o login |
| `9014` | `servidorl2:9014` | `9014` | Registro do GS no LoginServer (`LoginHost`/`LoginPort`); **nao e porta de cliente** |
| `3306` | `db:3306` | — | MySQL interno; destino de `jdbc:mysql://db:3306/...` nos `.ini` |
| `3306` | `db:3306` | `3306` | MySQL: mesma porta dentro e fora, configuravel por `DB_PORT` |
| `8090` | `manager-web:8090` | `8090` | Painel; configuravel por `MANAGER_WEB_PORT` |

O MySQL escuta `3306` dentro da rede **e** no host (padrao). `DB_PORT` no
`.env` permite trocar a porta externa se `3306` estiver ocupada por outro
servico; dentro dos containers o destino continua sendo `db:3306`.

## 0. Pre-requisitos

- Docker 24+ com Compose v2 (`docker compose version`)
- Git
- `unzip` (Linux/macOS) ou PowerShell/7-Zip (Windows)
- Portas `2106` e `7777` livres no host (fixas, usadas pelo cliente)
- `3306` e `8090` livres se usar os padroes (ambas mudaveis no `.env`)

```bash
docker --version
docker compose version

# Linux/macOS: conferir portas ocupadas (3306/8090 se usar os padroes)
ss -lntp | grep -E ':(2106|7777|3306|8090)\b'   # nao deve imprimir nada
```

Windows PowerShell:

```powershell
netstat -ano | findstr ":2106 :7777 :3306 :8090"
```

## 1. Clonar e extrair o servidor

```bash
git clone https://github.com/dyegoalves/l2jrevMobiusInterludeC6.git
cd l2jrevMobiusInterludeC6

unzip servidor-interludel2.zip -d servidorl2
```

Windows PowerShell:

```powershell
Expand-Archive -Path servidor-interludel2.zip -DestinationPath servidorl2
# Alternativa (mais rapida): 7z x servidor-interludel2.zip -oservidorl2
```

O zip traz o conteudo direto (`game/`, `login/`, `libs/`, `db_installer/`,
`start_servers.sh`), por isso `-d servidorl2` recria a pasta esperada pelo
compose. Conferir os arquivos criticos:

```bash
ls servidorl2/start_servers.sh
ls servidorl2/db_installer/sql/database.sql
ls servidorl2/game/config/AccessLevels.xml
```

Se o `servidorl2/` nao existir, o `db` nao sobe: o compose monta
`database.sql` e `.my.cnf` de dentro dele.

## 2. Configurar o `.env`

```bash
cp .env.example .env
```

Edite o `.env` antes de subir. Gerar uma senha forte para o painel:

```bash
openssl rand -hex 16
```

Windows PowerShell:

```powershell
-join (1..16 | ForEach-Object { '{0:x2}' -f (Get-Random -Max 256) })
```

```ini
MANAGER_WEB_USER=admin
MANAGER_WEB_PASSWORD=<cole-aqui-a-senha-gerada>
MANAGER_WEB_PORT=8090
```

| Variavel              | Padrao              | Uso                                      |
|-----------------------|---------------------|------------------------------------------|
| `TZ`                  | `America/Sao_Paulo` | fuso dos tres containers                 |
| `MYSQL_DATABASE`      | `l2servidor`        | banco do servidor                        |
| `MYSQL_USER`          | `lineage`           | usuario da aplicacao                     |
| `MYSQL_PASSWORD`      | `142536`            | senha do usuario                         |
| `MYSQL_ROOT_PASSWORD` | `142536`            | senha do root                            |
| `DB_PORT`             | `3306`              | MySQL no host (3306 ocupada por sapien-mysql) |
| `MANAGER_WEB_USER`    | `admin`             | login do painel                          |
| `MANAGER_WEB_PASSWORD`| (obrigatoria)       | senha do painel; vazia impede o servico  |
| `MANAGER_WEB_PORT`    | `8090`              | porta do painel no host                  |

Regras importantes:

- `MYSQL_DATABASE`, `MYSQL_USER` e `MYSQL_PASSWORD` devem ser iguais aos de
  `servidorl2/game/config/Server.ini` e `servidorl2/login/config/LoginServer.ini`
  (secao `[Database]`, linhas `URL`/`Password`).
- `MYSQL_ROOT_PASSWORD` e usada pelo healthcheck e pelo backup.
- Trocar qualquer `MYSQL_*` depois da primeira subida exige recriar o volume
  (ver [banco.md](banco.md)).
- `.env` esta no `.gitignore`: nunca versionar.

## 3. Subir

Na raiz do repositorio:

```bash
docker compose up --build -d
```

Mesmo comando no Windows PowerShell. Na primeira subida o MySQL demora cerca
de 40 s criando o banco e importando `database.sql`; o `servidorl2` espera
automaticamente.

Servicos avulsos, se precisar subir separado:

```bash
docker compose up --build -d db
docker compose up --build -d servidorl2
docker compose up --build -d manager-web
```

## 4. Verificar que ficou funcional

```bash
docker compose ps
```

Esperado: `db` com status `healthy`, `servidorl2` e `manager-web` `Up`.
Confirmar o healthcheck de forma explicita:

```bash
docker inspect --format '{{.State.Health.Status}}' db    # healthy
```

Acompanhar a inicializacao (o GameServer leva ~13 s):

```bash
docker compose logs -f servidorl2
```

Marcadores de sucesso no log:

```text
GameServer: Server loaded in 13 seconds.
LoginServerThread: Connecting to login on servidorl2:9014
LoginServerThread: Registered on login as Server 2: Sieghardt
```

Conferir portas e conectividade TCP:

```bash
ss -lntp | grep -E ':(2106|7777|9014|3306|8090)\b'

timeout 3 bash -c 'cat < /dev/null > /dev/tcp/127.0.0.1/2106' && echo '2106 OK'
timeout 3 bash -c 'cat < /dev/null > /dev/tcp/127.0.0.1/7777' && echo '7777 OK'
```

Windows PowerShell:

```powershell
Test-NetConnection localhost -Port 2106
Test-NetConnection localhost -Port 7777
Test-NetConnection localhost -Port 8090
```

Painel web:

```bash
curl -I http://127.0.0.1:8090     # HTTP/1.1 200 OK
```

Abra `http://<IP_DO_HOST>:8090`, entre com `MANAGER_WEB_USER` e
`MANAGER_WEB_PASSWORD`. Detalhes em [manager-web.md](manager-web.md).

Banco (confere que o SQL inicial importou):

```bash
set -a; . ./.env; set +a
docker compose exec -T db mysql -uroot -p"$MYSQL_ROOT_PASSWORD" \
  -e 'SELECT COUNT(*) FROM l2servidor.accounts;'
```

No Windows, use as variaveis do `.env` diretamente ou o cliente MySQL na
porta `3306`.

## 5. Liberar para o cliente

Por padrao `servidorl2/game/config/ipconfig.xml` tem `address="127.0.0.1"`,
util para teste local. Para jogar de outra maquina:

1. Edite `servidorl2/game/config/ipconfig.xml`: atribute `address` da tag
   `<gameserver>` com o IP publico do host (o Mobius usa IP, nao hostname).
   Ajuste os `<define>` com as subnets da sua LAN.
2. Reinicie: `docker compose restart servidorl2`.
3. Firewall/roteador: liberar `2106` e `7777` TCP/UDP para os jogadores.
   **Nao** expor `9014`. `3306` e `8090` apenas para IPs administrativos.
4. Cliente Interlude: apontar `l2.ini`/`system` para `login.<dominio>` (ou IP)
   na porta `2106`; a porta do game vem do LoginServer.

Detalhes de DNS, subdominios e `ipconfig.xml`: [dominios.md](dominios.md).

## 6. Operacao do dia a dia

```bash
docker compose ps                              # estado
docker compose logs -f servidorl2              # logs do jogo
docker compose logs -f db                      # logs do MySQL
docker compose logs -f manager-web             # acoes do painel

docker compose stop servidorl2                 # parar jogo (mantem db)
docker compose start servidorl2                # subir jogo
docker compose restart servidorl2              # reiniciar jogo
```

Configs em `servidorl2/` sao bind mount: edite no host e reinicie o
`servidorl2`. Depois de alterar `.env` ou qualquer `Dockerfile`, refaca:

```bash
docker compose up --build -d
```

O painel web faz start/stop/restart e mostra logs sem precisar de SSH:
[manager-web.md](manager-web.md).

## 7. Parar e reinicializar

```bash
docker compose down        # para os containers; mantem ./mysql/
docker compose down -v     # tambem nao apaga ./mysql/ (e bind mount, nao volume nomeado)
```

Para recriar o banco do zero, mova o diretorio (nao apague sem backup) e
suba de novo. Passo a passo em [banco.md](banco.md).

## 8. Problemas comuns

| Sintoma | Causa provavel | Acao |
|---------|----------------|------|
| `servidorl2` preso em `Waiting for db healthy` | MySQL nao iniciou ou senha errada | `docker compose logs db`; conferir `MYSQL_*` no `.env` |
| `bind mount source ... does not exist` | `servidorl2/` nao extraido | rodar `unzip servidor-interludel2.zip -d servidorl2` |
| `GameServer` falha ao conectar em `servidorl2:9014` | LoginServer ainda subindo ou porta ocupada | `docker compose logs servidorl2`, `docker compose restart servidorl2` |
| Cliente nao conecta | IP errado no `ipconfig.xml` ou firewall | ver secao 5 e [dominios.md](dominios.md) |
| Painel nao inicia / 401 | `MANAGER_WEB_PASSWORD` vazia ou errada | gerar nova senha no `.env` e `docker compose up -d --build manager-web` |
| Data/hora errada nos logs | `TZ` diferente do host | ajustar `TZ` no `.env` e `docker compose up -d` |
| Porta ja em uso | outro processo ocupa `3306`/`8090`/... | trocar `DB_PORT`/`MANAGER_WEB_PORT` ou liberar a porta |

## 9. Notas por sistema operacional

- **Linux**: `docker compose` via CLI; usar `ss -lntp` para portas.
- **macOS**: mesmo fluxo; Docker Desktop necessario.
- **Windows**: Docker Desktop com backend WSL2; rodar os comandos na raiz do
  repo (o compose usa caminhos relativos `./servidorl2` e `./mysql`).
  `Test-NetConnection localhost -Port <porta>` substitui o teste via `/dev/tcp`.
  O socket do Docker e montado pelo painel via WSL2 sem configuracao extra.

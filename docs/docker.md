# Docker: subir o servidor (passo a passo)

Guia completo para deixar o servidor funcionando do clone ao cliente. Funciona
em Linux, macOS e Windows (Docker Desktop com WSL2).

## Visao geral

Três containers na rede interna `ntw`:

| Container     | Service       | O que roda                          | Porta no host |
|---------------|---------------|-------------------------------------|---------------|
| `db`          | `db`          | MySQL 5.7 + `database.sql`          | `3306`        |
| `servidorl2`  | `servidorl2`  | LoginServer (2106/9014) + GameServer (7777) | `2106`, `7777`, `9014` |
| `manager-web` | `manager-web` | Painel web (containers, logs, contas) | `8090`        |

O LoginServer e o GameServer dividem o mesmo container. O `servidorl2` so
inicia depois que o `db` responde ao healthcheck. Nomes internos (`db`,
`servidorl2`) sao fixos pela rede Docker e nao mudam com dominio.

### Host x rede interna

| Porta | Rede Docker | Host (padrao) | Quem usa |
|-------|-------------|---------------|----------|
| `2106` | `servidorl2:2106` | `2106` | LoginServer: conexao inicial do cliente |
| `7777` | `servidorl2:7777` | `7777` | GameServer: conexao do jogo apos o login |
| `9014` | `servidorl2:9014` | `9014` | Registro do GS no LoginServer (`LoginHost`/`LoginPort`); **nao e porta de cliente** |
| `3306` | `db:3306` | `3306` | MySQL: mesma porta dentro e fora; `DB_PORT` altera so o host |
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
```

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
| `DB_PORT`             | `3306`              | porta MySQL no host                      |
| `MANAGER_WEB_PORT`    | `8090`              | porta do painel no host                  |

## 3. Subir os containers

```bash
docker compose up -d
```

Aguardar o db ficar saudavel (`docker compose ps`). Logo em seguida:

```bash
docker compose up -d servidorl2 manager-web
```

## 4. Verificar conexoes

```bash
# Porta 2106: LoginServer cliente
timeout 3 bash -c 'cat < /dev/null > /dev/tcp/127.0.0.1/2106' && echo '2106 OK'

# Porta 7777: GameServer cliente
timeout 3 bash -c 'cat < /dev/null > /dev/tcp/127.0.0.1/7777' && echo '7777 OK'

# MySQL
docker compose exec -T db mysql -uroot -p"$MYSQL_ROOT_PASSWORD" -e "SHOW DATABASES;"
```

## 5. Cliente

- Ajuste `ipconfig.xml` com o IP do host
- Porta do game vem do LoginServer (7777)
- Painel: `http://localhost:8090` (usuario `admin` + senha do `.env`)

## 6. Troubleshooting

- **Porta em uso**: troque `DB_PORT`/`MANAGER_WEB_PORT` ou libere a porta
- **Painel nao inicia**: verify `MANAGER_WEB_PASSWORD` no `.env`
- **Data/hora errada**: ajuste `TZ` no `.env`
- **Cliente nao conecta**: verifique `ipconfig.xml` e firewall
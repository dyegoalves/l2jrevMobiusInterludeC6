# Guia Completo: Instalação e Configuração do Servidor L2J com Docker

## Visão Geral

Três containers na rede interna `ntw`:

| Container     | Service       | O que roda                          | Porta no host |
|---------------|---------------|-------------------------------------|---------------|
| `db`          | `db`          | MySQL 5.7 + `database.sql`          | `3306`        |
| `servidorl2`  | `servidorl2`  | LoginServer (2106/9014) + GameServer (7777) | `2106`, `7777`, `9014` |
| `manager-web` | `manager-web` | Painel web (containers, logs, contas) | `8090`        |

O LoginServer e o GameServer dividem o mesmo container. O `servidorl2` inicia depois que o `db` responde ao healthcheck. Nomes internos (`db`, `servidorl2`) são fixos pela rede Docker e não mudam com domínio.

### Host x Rede Interna

| Porta | Rede Docker | Host (padrão) | Quem usa |
|-------|-------------|---------------|----------|
| `2106` | `servidorl2:2106` | `2106` | LoginServer: conexão inicial do cliente |
| `7777` | `servidorl2:7777` | `7777` | GameServer: conexão do jogo após o login |
| `9014` | `servidorl2:9014` | `9014` | Registro do GS no LoginServer (`LoginHost`/`LoginPort`); **não é porta de cliente** |
| `3306` | `db:3306` | `3306` | MySQL: mesma porta dentro e fora; `DB_PORT` altera só o host |
| `8090` | `manager-web:8090` | `8090` | Painel; configurável por `MANAGER_WEB_PORT` |

O MySQL escuta `3306` dentro da rede **e** no host (padrão). `DB_PORT` no `.env` permite trocar a porta externa se `3306` estiver ocupada por outro serviço; dentro dos containers o destino continua sendo `db:3306`.

---

## 0. Pré-requisitos

- Docker 24+ com Compose v2 (`docker compose version`)
- Git
- `unzip` (Linux/macOS) ou PowerShell/7-Zip (Windows)
- Portas `2106` e `7777` livres no host (fixas, usadas pelo cliente)
- `3306` e `8090` livres se usar os padrões (ambas variáveis no `.env`)

```bash
docker --version
docker compose version

# Linux/macOS: conferir portas ocupadas (3306/8090 se usar os padrões)
ss -lntp | grep -E ':(2106|7777|3306|8090)\b'   # não deve imprimir nada
```

Windows PowerShell:

```powershell
netstat -ano | findstr ":2106 :7777 :3306 :8090"
```

---

## 1. Clonar e Extrair o Servidor

```bash
git clone https://github.com/dyegoalves/l2jrevMobiusInterludeC6.git
cd l2jrevMobiusInterludeC6

unzip servidor-interludel2.zip -d servidorl2
```

Windows PowerShell:

```powershell
Expand-Archive -Path servidor-interludel2.zip -DestinationPath servidorl2
```

Conferir arquivos críticos:

```bash
ls servidorl2/start_servers.sh
ls servidorl2/db_installer/sql/database.sql
ls servidorl2/game/config/AccessLevels.xml
```

Se a pasta `servidorl2/` não existir, o `db` não sobe: o compose monta `database.sql` e `.my.cnf` de dentro dela.

---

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

| Variável              | Padrão              | Uso                                      |
|-----------------------|---------------------|------------------------------------------|
| `TZ`                  | `America/Sao_Paulo` | fuso dos três containers                 |
| `MYSQL_DATABASE`      | `l2servidor`        | banco do servidor                        |
| `MYSQL_USER`          | `lineage`           | usuário da aplicação                     |
| `MYSQL_PASSWORD`      | `142536`            | senha do usuário                         |
| `MYSQL_ROOT_PASSWORD` | `142536`            | senha do root                            |
| `DB_PORT`             | `3306`              | porta MySQL no host                      |
| `MANAGER_WEB_PORT`    | `8090`              | porta do painel no host                  |

---

## 3. Subir os Containers

```bash
docker compose up -d
```

Aguardar o db ficar saudável (`docker compose ps`). Logo em seguida:

```bash
docker compose up -d servidorl2 manager-web
```

---

## 4. Verificar Conexões

```bash
# Porta 2106: LoginServer cliente
timeout 3 bash -c 'cat < /dev/null > /dev/tcp/127.0.0.1/2106' && echo '2106 OK'

# Porta 7777: GameServer cliente
timeout 3 bash -c 'cat < /dev/null > /dev/tcp/127.0.0.1/7777' && echo '7777 OK'

# MySQL
docker compose exec -T db mysql -uroot -p"$MYSQL_ROOT_PASSWORD" -e "SHOW DATABASES;"
```

---

## 5. Cliente

- Ajuste `ipconfig.xml` com o IP do host
- Porta do game vem do LoginServer (7777)
- Painel: `http://localhost:8090` (usuário `admin` + senha do `.env`)

---

## 6. Troubleshooting

- **Porta em uso**: troque `DB_PORT`/`MANAGER_WEB_PORT` ou libere a porta
- **Painel não inicia**: verify `MANAGER_WEB_PASSWORD` no `.env`
- **Data/hora errada**: ajuste `TZ` no `.env`
- **Cliente não conecta**: verifique `ipconfig.xml` e firewall

---

## 7. Operação do Dia a Dia

```bash
docker compose ps                              # estado
docker compose logs -f servidorl2              # logs do jogo
docker compose logs -f db                      # logs do MySQL
docker compose logs -f manager-web             # ações do painel

docker compose stop servidorl2                 # parar jogo (mantém db)
docker compose start servidorl2                # subir jogo
docker compose restart servidorl2              # reiniciar jogo
```

Configs em `servidorl2/` são bind mount: edite no host e reinicie o `servidorl2`. Depois de alterar `.env` ou qualquer `Dockerfile`, refaça:

```bash
docker compose up --build -d
```

O painel web faz start/stop/restart e mostra logs sem precisar de SSH: [manager-web.md](manager-web.md).

---

## 8. Parar e Reinicializar

```bash
docker compose down        # para os containers; mantém ./mysql/
docker compose down -v     # também não apaga ./mysql/ (e bind mount, não volume nomeado)
```

Para recriar o banco do zero, mova o diretório (não apague sem backup) e suba de novo.

---

## 9. DNS e Domínio (Publicação)

### Subdomínios Separados (Recomendado)

Dois subdomínios apontando para o mesmo IP público, separando login e game:

| Subdomínio          | Tipo | Valor (exemplo) | Porta | Uso                   |
|---------------------|------|-----------------|-------|-----------------------|
| `login.<dominio>`   | A    | `203.0.113.10`  | 2106  | LoginServer (cliente) |
| `game.<dominio>`    | A    | `203.0.113.10`  | 7777  | GameServer (cliente)  |

Alternativa com domínio único: `jogar.<dominio>` com portas `2106` e `7777`.
O cliente Interlude aceita um host de login; a porta do game vem do login server.

### Registros DNS

```
login.<dominio>.  3600  IN  A  <IP_PUBLICO>
game.<dominio>.   3600  IN  A  <IP_PUBLICO>
```

IPv6 opcional:

```
login.<dominio>.  3600  IN  AAAA  <IPV6_PUBLICO>
game.<dominio>.   3600  IN  AAAA  <IPV6_PUBLICO>
```

### Firewall (Host)

Liberar apenas o que o cliente precisa:

| Porta | Protocolo | Origem | Destino        |
|-------|-----------|--------|----------------|
| 2106  | TCP/UDP   | internet | LoginServer  |
| 7777  | TCP/UDP   | internet | GameServer   |
| 9014  | —         | não expor | rede Docker |
| 3306  | TCP       | IPs admin | MySQL no host (interno: 3306) |

### Checklist de Publicação

1. Criar registros A/AAAA `login` e `game`.
2. Preencher `ipconfig.xml` com o IP público.
3. Liberar 2106 e 7777 no firewall/roteador (port forwarding se host local).
4. Subir com `docker compose up -d`.
5. Testar conexão do cliente em `login.<dominio>:2106`.
6. Conferir logs: `docker compose logs -f servidorl2`.

---

## 10. Configurações do Servidor

### Arquivos de Configuração

- `servidorl2/game/config/ipconfig.xml`: `address` da tag `<gameserver>` deve ser o IP público (Mobius usa IP, não hostname). Redes internas em `<internal>`.
- `servidorl2/game/config/Server.ini` e `servidorl2/login/config/LoginServer.ini`: `LoginHost`/`GameserverHostname` continuam `servidorl2` (nome Docker).
- Cliente Interlude: `l2.ini`/`system` aponta para `login.<dominio>` (ou IP) na porta 2106. Clientes antigos podem exigir IP literal em vez de domínio.

### Painel Web

- Acesso: `http://<IP_DO_HOST>:8090` ou `http://login.<dominio>:8090`
- Usuário: `admin`
- Senha: definida no `.env` (`MANAGER_WEB_PASSWORD`)
- Caso a senha esteja vazia ou errada: gere nova senha no `.env` e rode `docker compose up -d --build manager-web`

### Tabela de Portas Resumo

| Porta | Uso Padrão | Variável de Ambiente | Observação |
|-------|------------|---------------------|-----------|
| 2106 | LoginServer cliente | fixa | Porta de entrada do cliente |
| 7777 | GameServer cliente | fixa | Porta do jogo após login |
| 9014 | Registro GS no Login | fixa | Não expor para clientes |
| 3306 | MySQL | `DB_PORT` (padrão: 3306) | Dentro e fora do container; externa configurável |
| 8090 | Painel Web | `MANAGER_WEB_PORT` (padrão: 8090) | Acesso administrativo |

---
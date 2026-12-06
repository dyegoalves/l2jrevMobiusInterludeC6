# Guia Completo: Instalação e Configuração do Servidor L2J com Docker
# Focado em comandos Linux

## Visão Geral

Três containers na rede interna `ntw`:

| Container     | Service       | O que roda                          | Porta no host |
|---------------|---------------|-------------------------------------|---------------|
| `db`          | `db`          | MySQL 5.7 + `database.sql`          | `3306`        |
| `servidorl2`  | `servidorl2`  | LoginServer (2106/9014) + GameServer (7777) | `2106`, `7777`, `9014` |
| `manager-web` | `manager-web` | Painel web (containers, logs, contas) | `8090`        |

O LoginServer e o GameServer dividem o mesmo container. O `servidorl2` inicia depois que o `db` responde ao healthcheck. Nomes internos (`db`, `servidorl2`) são fixos pela rede Docker e não mudam com domínio.

### Host x Rede Interna (Linux)

No Linux, as portas são conferidas via `ss` ou `netstat`:

| Porta | Rede Docker | Host (padrão) | Quem usa |
|-------|-------------|---------------|----------|
| `2106` | `servidorl2:2106` | `2106` | LoginServer: conexão inicial do cliente |
| `7777` | `servidorl2:7777` | `7777` | GameServer: conexão do jogo após o login |
| `9014` | `servidorl2:9014` | `9014` | Registro do GS no LoginServer (`LoginHost`/`LoginPort`); **não é porta de cliente** |
| `3306` | `db:3306` | `3306` | MySQL: mesma porta dentro e fora; `DB_PORT` altera só o host |
| `8090` | `manager-web:8090` | `8090` | Painel; configurável por `MANAGER_WEB_PORT` |

O MySQL escuta `3306` dentro da rede **e** no host (padrão). `DB_PORT` no `.env` permite trocar a porta externa se `3306` estiver ocupada por outro serviço; dentro dos containers o destino continua sendo `db:3306`.

---

## 0. Pré-requisitos (Linux)

No Linux, utilize o CLI (`bash`/`zsh`) e ferramentas nativas:

- Docker 24+ com Compose v2 (`docker compose version`)
- Git
- `unzip` para extrair o servidor
- Cliente MySQL opcional (DBeaver, Workbench, Navicat)
- Permissões adequadas para executar Docker (`sudo` ou grupo `docker`)

```bash
# Verificar versão do Docker e Compose
docker --version
docker compose version

# Verificar permissões do Docker
docker ps
# Se pedir sudo, adicione seu usuário ao grupo docker:
# sudo usermod -aG docker $USER
```

---

## 1. Clonar e Extrair o Servidor (Linux)

No Linux, o `unzip` deve ser instalado se não existir:

```bash
# Instalar unzip se necessário (Debian/Ubuntu)
sudo apt-get install unzip

# Instalar unzip se necessário (Red Hat/CentOS)
sudo yum install unzip

# Clonar o repositório
git clone https://github.com/dyegoalves/l2jrevMobiusInterludeC6.git
cd l2jrevMobiusInterludeC6

# Extrair o servidor: o zip traz game/, login/, db_installer/, start_servers.sh
unzip servidor-interludel2.zip -d servidorl2
```

Windows PowerShell (apenas referência):

```powershell
# NOTA: Este guia foca em Linux. No Windows, use Docker Desktop com WSL2.
Expand-Archive -Path servidor-interludel2.zip -DestinationPath servidorl2
```

Conferir arquivos críticos (Linux):

```bash
ls -l servidorl2/start_servers.sh
ls -l servidorl2/db_installer/sql/database.sql
ls -l servidorl2/game/config/AccessLevels.xml
```

Se a pasta `servidorl2/` não existir, o `db` não sobe: o compose monta `database.sql` e `.my.cnf` de dentro dela.

---

## 2. Configurar o `.env` (Linux)

```bash
# Copiar exemplo e editar
cp .env.example .env
```

Gerar senha forte para o painel (Linux):

```bash
openssl rand -hex 16
```

Windows PowerShell (apenas referência):

```powershell
# NOTA: Este guia foca em Linux. Use openssl no Linux/macOS.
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

## 3. Subir os Containers (Linux)

```bash
# Na raiz do repositório
docker compose up -d
```

Aguardar o db ficar saudável (`docker compose ps`). Logo em seguida:

```bash
docker compose up -d servidorl2 manager-web
```

---

## 4. Verificar Conexões (Linux)

No Linux, teste de porta via `/dev/tcp`:

```bash
# Porta 2106: LoginServer cliente
timeout 3 bash -c 'cat < /dev/null > /dev/tcp/127.0.0.1/2106' && echo '2106 OK'

# Porta 7777: GameServer cliente
timeout 3 bash -c 'cat < /dev/null > /dev/tcp/127.0.0.1/7777' && echo '7777 OK'

# MySQL
docker compose exec -T db mysql -uroot -p"$MYSQL_ROOT_PASSWORD" -e "SHOW DATABASES;"
```

Alternativa usando `ss` (Linux):

```bash
# Verificar se porta 2106 está ouvindo
ss -lntp | grep ':2106'

# Verificar conectividade
timeout 3 bash -c 'cat < /dev/null > /dev/tcp/127.0.0.1/2106' && echo '2106 OK'
```

---

## 5. Cliente

- Ajuste `ipconfig.xml` com o IP do host (edite no Linux com `nano ipconfig.xml` ou `vim ipconfig.xml`)
- Porta do game vem do LoginServer (7777)
- Painel: `http://localhost:8090` (usuário `admin` + senha do `.env`)
- Para acessar de outra máquina da LAN, use o IP local do servidor

---

## 6. Troubleshooting (Linux)

No Linux, verifique logs e permissões:

```bash
# Verificar estado dos containers
docker compose ps

# Ver logs do jogo
docker compose logs -f servidorl2

# Ver logs do MySQL
docker compose logs -f db

# Verificar se porta está em uso
ss -lntp | grep -E ':(2106|7777|3306|8090)\b'

# Se porta ocupada, identificar processo
sudo ss -tulpn | grep :3306
# ou
sudo lsof -i :3306
```

Problemas comuns e soluções no Linux:

- **Porta em uso**: `troque DB_PORT/MaNAGER_WEB_PORT ou libere a porta` (use `sudo fuser -k 3306/tcp`)
- **Painel não inicia**: `verify MANAGER_WEB_PASSWORD no .env`
- **Data/hora errada**: `ajuste TZ no .env e execute `docker compose up -d``
- **Cliente não conecta**: `verifique ipconfig.xml e firewall (iptables)`

---

## 7. Operação do Dia a Dia (Linux)

```bash
# Estado dos containers
docker compose ps

# Logs em tempo real
docker compose logs -f servidorl2    # logs do jogo
docker compose logs -f db             # logs do MySQL
docker compose logs -f manager-web    # ações do painel

# Controles
docker compose stop servidorl2        # parar jogo (mantém db)
docker compose start servidorl2       # subir jogo
docker compose restart servidorl2     # reiniciar jogo
```

Após alterações no `.env` ou Dockerfiles:

```bash
docker compose up --build -d
```

O painel web faz start/stop/restart e mostra logs sem precisar de SSH: [manager-web.md](manager-web.md).

---

## 8. Parar e Reinicializar (Linux)

```bash
# Para containers, mantendo volume MySQL
docker compose down

# Parar TUDO, incluindo volumes nomeado
docker compose down -v
```

Para recriar o banco do zero, mova o diretório (não apague sem backup) e suba de novo:

```bash
# Mover diretório antigo (backup)
mv mysql "mysql.bak-$(date +%F-%H%M)"

# Subir novamente
docker compose up -d
```

---

## 9. DNS e Domínio (Publicação em Linux)

### Registros DNS

No Linux, pode usar `dig` ou `nsupdate` para gerenciar DNS:

```bash
# Verificar resolução DNS
dig login.meudominio.com.br

# Adicionar registro (exemplo com nsupdate - requer configuração)
```

### Subdomínios Separados (Recomendado para Linux)

Dois subdomínios apontando para o mesmo IP público:

| Subdomínio          | Tipo | Porta | Uso                   |
|---------------------|------|-------|-----------------------|
| `login.<dominio>`   | A    | 2106  | LoginServer (cliente) |
| `game.<dominio>`    | A    | 7777  | GameServer (cliente)  |

### Firewall (Linux - iptables/nftables)

No Linux, use `iptables` ou `nft` para liberar portas:

```bash
# Com iptables (exemplo)
sudo iptables -A INPUT -p tcp --dport 2106 -j ACCEPT
sudo iptables -A INPUT -p tcp --dport 7777 -j ACCEPT
sudo iptables -A INPUT -p tcp --dport 3306 -s <IP_ADMIN> -j ACCEPT

# Ou com nft (mais moderno)
sudo nft add rule ip filter INPUT tcp dport 2106 accept
sudo nft add rule ip filter INPUT tcp dport 7777 accept
sudo nft add rule ip filter INPUT tcp dport 3306 ip saddr <IP_ADMIN> accept
```

### Checklist de Publicação (Linux)

1. Criar registros A/AAAA `login` e `game` no DNS
2. Preencher `ipconfig.xml` com o IP público (edite com `nano` ou `vim`)
3. Liberar 2106 e 7777 no firewall/roteador (usando `iptables` ou interface do roteador)
4. Subir com `docker compose up -d`
5. Testar conexão do cliente em `login.<dominio>:2106`
6. Conferir logs: `docker compose logs -f servidorl2`

---

## 10. Configurações do Servidor (Linux)

### Arquivos de Configuração

- `servidorl2/game/config/ipconfig.xml`: `address` da tag `<gameserver>` deve ser o IP público (Mobius usa IP, não hostname). Redes internas em `<internal>`.
- `servidorl2/game/config/Server.ini` e `servidorl2/login/config/LoginServer.ini`: `LoginHost`/`GameserverHostname` continuam `servidorl2` (nome Docker).
- Cliente Interlude: `l2.ini`/`system` aponta para `login.<dominio>` (ou IP) na porta 2106. Clientes antigos podem exigir IP literal em vez de domínio.

### Painel Web (Linux)

- Acesso: `http://<IP_DO_HOST>:8090` ou `http://login.<dominio>:8090`
- Usuário: `admin`
- Senha: definida no `.env` (`MANAGER_WEB_PASSWORD`)
- Caso a senha esteja vazia ou errada: gere nova senha no `.env` e rode `docker compose up -d --build manager-web`

### Tabela de Portas Resumo (Linux)

| Porta | Uso Padrão | Variável de Ambiente | Observação |
|-------|------------|---------------------|-----------|
| 2106 | LoginServer cliente | fixa | Porta de entrada do cliente |
| 7777 | GameServer cliente | fixa | Porta do jogo após login |
| 9014 | Registro GS no Login | fixa | Não expor para clientes |
| 3306 | MySQL | `DB_PORT` (padrão: 3306) | Dentro e fora do container; externa configurável |
| 8090 | Painel Web | `MANAGER_WEB_PORT` (padrão: 8090) | Acesso administrativo |

---
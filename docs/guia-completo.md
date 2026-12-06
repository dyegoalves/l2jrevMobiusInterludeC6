# Guia L2J Mobius - Linux: Instalação e Configuração Docker

## Visão Rápida

Três containers Docker na rede `ntw`:

| Container | Service | Portas Host |
|-----------|---------|-------------|
| `db` | MySQL 5.7 | `3306` |
| `servidorl2` | LoginServer + GameServer | `2106`, `7777`, `9014` |
| `manager-web` | Painel Web | `8090` |

**MySQL:** `3306` dentro e fora do container. `DB_PORT` no `.env` muda apenas a porta externa.

## 0.Pré-requisitos (Linux)

```bash
sudo apt-get install unzip docker-compose git  # Debian/Ubuntu
# ou: sudo yum install unzip docker-compose git  # RedHat/CentOS
```

## 1.Clonar e Extrair

```bash
git clone https://github.com/dyegoalves/l2jrevMobiusInterludeC6.git
cd l2jrevMobiusInterludeC6

unzip servidor-interludel2.zip -d servidorl2
```

Verifique: `ls servidorl2/start_servers.sh`

## 2.Configurar .env

```bash
cp .env.example .env
# Gere a senha do painel:
openssl rand -hex 16
# Edite MANAGER_WEB_PASSWORD no .env
```

## 3.Subir

```bash
docker compose up -d
# Aguarde db ficar saudável: docker compose ps
docker compose up -d servidorl2 manager-web
```

## 4.Verificar

```bash
# Teste de porta 2106 (LoginServer)
timeout 3 bash -c 'cat < /dev/null > /dev/tcp/127.0.0.1/2106' && echo '2106 OK'

# Teste de porta 7777 (GameServer)
timeout 3 bash -c 'cat < /dev/null > /dev/tcp/127.0.0.1/7777' && echo '7777 OK'

# MySQL
docker compose exec -T db mysql -uroot -p"$MYSQL_ROOT_PASSWORD" -e "SHOW DATABASES;"
```

## 5.Cliente

- Ajuste `ipconfig.xml` com o IP do host
- Painel: `http://localhost:8090` (admin + senha do .env)
- Porta do game = 7777 (vinda do LoginServer)

## 6.Troubleshooting (Linux)

```bash
# Se porta ocupada:
ss -lntp | grep -E ':(2106|7777|3306|8090)\b'

# Identificar processo:
sudo ss -tulpn | grep :3306
# ou: sudo lsof -i :3306

# Reiniciar após .env change:
docker compose up --build -d
```

## 7.Parar/Reiniciar

```bash
docker compose down          # mantém ./mysql/
docker compose down -v       # remove volumes
```

## 8.Resumo de Portas

| Porta | Uso | Variável |
|-------|-----|----------|
| 2106 | LoginServer cliente | fixa |
| 7777 | GameServer cliente | fixa |
| 3306 | MySQL | `DB_PORT` (padrão: 3306) |
| 8090 | Painel Web | `MANAGER_WEB_PORT` (padrão: 8090) |
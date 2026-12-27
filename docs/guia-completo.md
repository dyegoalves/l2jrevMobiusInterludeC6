# Guia L2J Mobius - Linux: Instalação e Configuração Docker

## Visão Rápida

Três containers Docker na rede `ntw`:

| Container     | Service                  | Portas Host            |
| ------------- | ------------------------ | ---------------------- |
| `l2docker-db`          | MySQL 8.4                | `3306`                 |
| `l2docker-server`  | LoginServer + GameServer | `2106`, `7777`, `9014` |
| `manager-web` | Painel Web               | `8090`                 |

**MySQL:** `3306` dentro e fora do container. `DB_PORT` no `.env` muda apenas a porta externa.

## 0.Pré-requisitos (Linux)

```bash
sudo apt-get install docker-compose git  # Debian/Ubuntu
# ou: sudo yum install docker-compose git  # RedHat/CentOS
```

## 1.Clonar

```bash
git clone https://github.com/dyegoalves/l2jrevMobiusInterludeC6.git l2docker
cd l2docker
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
# Aguarde l2docker-db ficar saudável: docker compose ps
docker compose up -d l2docker-server manager-web
```

## 4.Verificar

```bash
# Teste de porta 2106 (LoginServer)
timeout 3 bash -c 'cat < /dev/null > /dev/tcp/127.0.0.1/2106' && echo '2106 OK'

# Teste de porta 7777 (GameServer)
timeout 3 bash -c 'cat < /dev/null > /dev/tcp/127.0.0.1/7777' && echo '7777 OK'

# MySQL
docker compose exec -T l2docker-db mysql -uroot -p"$MYSQL_ROOT_PASSWORD" -e "SHOW DATABASES;"
```

### Logs: confirmar que LoginServer e GameServer subiram

Os dois processos rodam no mesmo container `l2docker-server`, então um unico `docker compose logs` mostra os dois. Marcadores de sucesso:

```text
Listening for GameServers on l2docker-server:9014
LoginServer: is now listening on: l2docker-server:2106
GameServer: Server loaded in 13 seconds.
LoginServerThread: Connecting to login on l2docker-server:9014
LoginServerThread: Registered on login as Server 2: Sieghardt
```

LoginServer (escuta do cliente na 2106 e registro de GameServers na 9014):

```bash
docker compose logs l2docker-server | grep -E 'Listening for GameServers|LoginServer: is now listening'
```

GameServer (inicio, carregamento e registro no LoginServer):

```bash
docker compose logs l2docker-server | grep -E 'GameServer: (Started|Server loaded)|LoginServerThread: (Connecting|Registered)'
```

Ao vivo, os dois juntos (com erros):

```bash
docker compose logs -f l2docker-server | grep --line-buffered -E 'is now listening|Listening for GameServers|Server loaded|Registered on login|ERROR|Exception'
```

Se aparecer `Server loaded` mas nao `Registered on login`, o GameServer subiu porem nao registrou no LoginServer: verifique `l2docker-server:9014` e os erros no log.

## 5.L2 Manager (painel web)

O **L2 Manager** e o painel em `manager-web/` (Node 24, sem dependencias), rodando no container `manager-web` na porta `8090`. Ele substitui comandos Docker para as tarefas do dia a dia.

Acesso: `http://<IP_DO_HOST>:8090`, com `MANAGER_WEB_USER` e `MANAGER_WEB_PASSWORD` definidos no `.env`. A sessao fica em cookie `HttpOnly` por 12 horas; apos 5 tentativas erradas o IP fica bloqueado por 5 minutos.

Menu lateral com duas areas:

| Area     | O que faz                                                                                                                                      |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Servidor | cards de estado/health/portas de `l2docker-server` e `l2docker-db`; botoes iniciar, parar e reiniciar; Logs por servico com atualizacao manual ou automatica |
| Contas   | listar e buscar contas, criar, trocar senha, alterar access level (-1 a 100) e remover                                                         |

Pontos importantes:

- A acao feita no painel aparece em destaque por 10s no log e depois o log volta ao conteudo normal do servico.
- Senha de conta e gravada como `Base64(SHA1(senha))`, formato do LoginServer Interlude.
- Nao da para excluir a propria conta logada nem contas que tenham personagens.
- Os access levels vem de `servidorl2/game/config/AccessLevels.xml` (ver [access-levels.md](access-levels.md)).
- Nao gerencia bans, itens ou eventos: isso fica nos comandos GM in-game.

Seguranca: o painel nao monta `/var/run/docker.sock`; as acoes de container passam por `docker-actions` (token + allowlist) e `docker-guard` (unico servico com o socket, somente leitura e allowlist exata de rotas). Nao exponha a 8090 na internet; use tunel SSH/VPN, senha forte (`openssl rand -hex 16`) e firewall apenas para IPs administrativos. Detalhes: [manager-web.md](manager-web.md#seguranca).

Referencia completa: [manager-web.md](manager-web.md).

## 6.Cliente

- Ajuste `ipconfig.xml` com o IP do host
- Painel: `http://localhost:8090` (admin + senha do .env)
- Porta do game = 7777 (vinda do LoginServer)
- Downloads de clients (Interlude e outras cronologias): [clientes.md](clientes.md)

## 7.Troubleshooting (Linux)

```bash
# Se porta ocupada:
ss -lntp | grep -E ':(2106|7777|3306|8090)\b'

# Identificar processo:
sudo ss -tulpn | grep :3306
# ou: sudo lsof -i :3306

# Reiniciar após .env change:
docker compose up --build -d
```

## 8.Parar/Reiniciar

```bash
docker compose down          # para e remove containers/rede; mantem os dados
docker compose down -v       # CUIDADO: remove volumes e seus dados
```

`down -v` (ou `--volumes`) apaga permanentemente os volumes nomeados declarados na secao `volumes:` do compose e os volumes anonimos criados automaticamente pelos containers. Nao ha confirmacao, lixeira ou rollback: um banco em volume nomeado some sem backup. O perigo e o comando parecer inofensivo e costumar aparecer em scripts de limpeza.

Neste projeto o MySQL usa `./mysql/` (bind mount), entao `-v` **nao** apaga o banco. Mesmo assim evite: se o bind mount virar volume nomeado, ou se um servico passar a usar volume anonimo, o mesmo comando apaga tudo. Para recriar o banco de proposito, siga [banco.md](banco.md) (mover o diretorio com backup) em vez de `-v`. Antes de usar `-v`, inspecione `docker compose config` (secao `volumes:`) e `docker volume ls`.

# Requisitos do L2 Docker

<p align="center">
  <img src="https://img.shields.io/static/v1?label=projeto&message=l2docker&color=blue&style=for-the-badge"/>
  <img src="https://img.shields.io/static/v1?label=stack&message=docker&color=green&style=for-the-badge"/>
  <img src="https://img.shields.io/static/v1?label=vers%C3%A3o&message=1.0&color=lightgrey&style=for-the-badge"/>
  <img src="https://img.shields.io/static/v1?label=atualizado&message=10%2F12%2F2026&color=informational&style=for-the-badge"/>
</p>

<table width="100%">
<tr><td><b>Título</b></td><td>Requisitos do L2 Docker</td></tr>
<tr><td><b>Módulo</b></td><td>Infraestrutura</td></tr>
<tr><td><b>Domínio</b></td><td>Servidor Lineage 2 Interlude (L2J Mobius) em Docker</td></tr>
<tr><td><b>Versão</b></td><td>1.0</td></tr>
<tr><td><b>Data</b></td><td>10/12/2026</td></tr>
<tr><td><b>Status</b></td><td>em elaboração</td></tr>
</table>

### Tópicos

:small_blue_diamond: [Descrição](#descrição)

:small_blue_diamond: [Funcionalidades](#funcionalidades)

:small_blue_diamond: [Regras de negócio](#regras-de-negócio)

:small_blue_diamond: [Implementação](#implementação)

:small_blue_diamond: [Pré-requisitos](#pré-requisitos)

:small_blue_diamond: [Como rodar](#como-rodar)

:small_blue_diamond: [Casos de uso](#casos-de-uso)

:small_blue_diamond: [Tarefas em aberto](#tarefas-em-aberto)

:small_blue_diamond: [Referências](#referências)

## Descrição

<p align="justify">
O l2docker empacota um servidor Lineage 2 Interlude (L2J Mobius) completo em Docker Compose: banco MySQL, LoginServer e GameServer no mesmo container e um painel web próprio para operação. O problema que resolve é subir, operar e publicar o servidor com poucos comandos, sem instalar JDK, MySQL ou dependências do painel no host, mantendo o conteúdo do servidor versionado no git e os dados persistidos fora dele.
</p>

<p align="justify">
Este documento consolida os requisitos verificáveis do projeto. O detalhe operacional de cada assunto continua nos documentos donos citados nas <a href="#referências">Referências</a>; aqui ficam apenas os requisitos e o vínculo com cada fonte.
</p>

## Funcionalidades

### Requisitos funcionais

:heavy_check_mark: **RF-01** Subir a stack completa com um único `docker compose up --build -d`, criando os três serviços: `l2docker-db`, `l2docker-server` e `manager-web`.

:heavy_check_mark: **RF-02** Inicializar o banco automaticamente no primeiro boot com volume vazio: criar database e usuário a partir do `.env` e importar `servidorl2/db_installer/sql/database.sql`.

:heavy_check_mark: **RF-03** Executar LoginServer e GameServer no mesmo container `l2docker-server`, com LoginServer atendendo clientes na porta `2106`, GameServer na `7777` e registro do GameServer no LoginServer na `9014`.

:heavy_check_mark: **RF-04** Encerrar os dois servidores juntos: se LoginServer ou GameServer cair, o container termina e o Compose o reinicia.

:heavy_check_mark: **RF-05** Autenticar o acesso ao painel por usuário e senha, manter sessão em cookie `HttpOnly` por 12 horas, encerrar sessão no logout e bloquear o IP por 5 minutos após 5 tentativas inválidas.

:heavy_check_mark: **RF-06** Exibir no painel estado, health e portas de `l2docker-server` e `l2docker-db`, permitir iniciar, parar e reiniciar cada container e consultar logs por serviço (50 a 2000 linhas) com histórico das ações do painel.

:heavy_check_mark: **RF-07** Listar e buscar contas, criar conta, alterar senha, access level e login, e remover conta, tudo pelo painel.

:heavy_check_mark: **RF-08** Listar os personagens de uma conta e, por personagem, alterar nome e nível ou desconectar o jogador online.

:heavy_check_mark: **RF-09** Desconectar personagem online via API HTTP interna do GameServer (`POST /api/chars/kick`), autenticada por token e restrita à rede interna Docker.

:heavy_check_mark: **RF-10** Configurar a operação por `.env`: fuso, banco e credenciais, porta externa do MySQL, porta do painel e token da API interna.

:heavy_check_mark: **RF-11** Persistir os dados do MySQL em `./mysql/` e os logs de runtime do servidor em `servidorl2/game/log/` e `servidorl2/login/log/`, sem versioná-los.

:heavy_check_mark: **RF-12** Versionar o conteúdo do servidor (scripts, configs, libs, dump de instalação), de modo que um clone novo suba sem passos manuais de build do servidor.

:heavy_check_mark: **RF-13** Publicar o servidor na internet com DNS e firewall documentados: cliente em `login.<dominio>:2106` e game em `<dominio>:7777`, com `ipconfig.xml` preenchido com o IP público.

### Requisitos não funcionais

:heavy_check_mark: **RNF-01** Operar com Docker Engine e Docker Compose v2 no host; guia focado em Linux, com suporte a Windows via Docker Desktop/WSL2.

:heavy_check_mark: **RNF-02** Usar imagens fixas: `eclipse-temurin:21-jdk` (servidor), `node:24-alpine` (painel `manager-web`, `docker-actions` com `docker-cli` e `docker-guard`) e `mysql:8.4` LTS (banco).

:heavy_check_mark: **RNF-03** Manter o painel sem build/frontend npm: em runtime apenas Node.js 24 e `mysql2` (sem `npm`/`corepack` na imagem).

:heavy_check_mark: **RNF-04** Considerar o banco pronto antes de subir o servidor: healthcheck `mysqladmin ping`, `start_period` de 40s e `depends_on` com `condition: service_healthy`.

:heavy_check_mark: **RNF-05** Reiniciar serviços automaticamente (`restart: unless-stopped`) e usar `init: true` no container do servidor para tratar sinais e processos filhos.

:heavy_check_mark: **RNF-06** Limitar o crescimento dos logs Docker a 10 MB por arquivo, mantendo 3 arquivos por serviço.

:heavy_check_mark: **RNF-07** Usar `America/Sao_Paulo` como fuso padrão, configurável por `TZ`.

:heavy_check_mark: **RNF-08** Proteger o painel: comparação de segredos em tempo constante, cookie `SameSite=Strict`, limite de payload de 10 KB, proteção contra path traversal nos estáticos e bloqueio por tentativas.

:heavy_check_mark: **RNF-09** Permitir trocar a porta externa do MySQL (`DB_PORT`) e a porta do painel (`MANAGER_WEB_PORT`) sem alterar o código.

:heavy_check_mark: **RNF-10** Ser compatível com client Interlude C6, incluindo o formato de senha `Base64(SHA1(senha))` do LoginServer.

:heavy_check_mark: **RNF-11** Expor a API interna do GameServer somente na rede `ntw`, sem publicar a porta `8091` no host.

## Regras de negócio

- **RN-01** Conta: login de 4 a 16 caracteres alfanuméricos, senha de 4 a 32 caracteres e access level inteiro de `-1` a `100`.
- **RN-02** Senha de conta é gravada como `Base64(SHA1(senha))`, formato do LoginServer Interlude.
- **RN-03** O painel não permite remover a própria conta logada.
- **RN-04** O painel não permite remover conta que possua personagens; os personagens devem ser removidos antes.
- **RN-05** Renomear o login atualiza `accounts.login` e `characters.account_name` na mesma operação.
- **RN-06** Alterar o access level da conta atualiza `accounts.accessLevel` e `characters.accesslevel`; o GameServer usa o nível do personagem.
- **RN-07** Nome de personagem tem 1 a 16 caracteres alfanuméricos e deve ser único; nível é inteiro de 1 a 80 e a alteração grava também o `exp` correspondente em `experience.xml`.
- **RN-08** Editar personagem online exige desconectá-lo antes; o painel aguarda `online=0` e, se o GameServer estiver parado, a operação falha sem alterar o banco.
- **RN-09** A API interna fica desabilitada se `MANAGER_API_TOKEN` não estiver definido; o token é compartilhado entre `l2docker-server` e `manager-web`.
- **RN-10** O painel não inicia sem `MANAGER_WEB_PASSWORD` e recusa `MYSQL_DATABASE` fora do padrão `[A-Za-z0-9_]`.
- **RN-11** `MYSQL_DATABASE`, `MYSQL_USER` e `MYSQL_PASSWORD` do `.env` devem ser iguais aos de `servidorl2/game/config/Server.ini` e `servidorl2/login/config/LoginServer.ini`.
- **RN-12** O `database.sql` só é importado automaticamente quando o volume `mysql/` está vazio; restore e backup são manuais.
- **RN-13** O painel não monta `/var/run/docker.sock`: as ações de container passam por `docker-actions` (porta interna `8092`, token `x-actions-token` e allowlist `l2docker-server`/`l2docker-db`) e por `docker-guard` (único serviço com o socket, montado `:ro`, rede interna `dockersock`, allowlist exata de rotas; demais requisições retornam `403`). Não expor a `8090` na internet sem HTTPS, VPN ou túnel SSH e firewall administrativo.
- **RN-14** O client deve ser Interlude C6; clients de outras cronologias não conectam.
- **RN-15** Visualizar, criar, alterar e remover contas/personagens exige sessão válida do painel; a API interna exige o token.

## Implementação

| Arquivo / símbolo | Papel |
| ----------------- | ----- |
| `docker-compose.yml` | Define `l2docker-db`, `l2docker-server`, `manager-web`, `docker-actions`, `docker-guard`, redes `ntw` e `dockersock` (interna), portas, volumes, healthcheck e restart |
| `Dockerfile` | Imagem do servidor (`eclipse-temurin:21-jdk`) e entrypoint `start_servers.sh` |
| `servidorl2/start_servers.sh` | Sobe LoginServer e GameServer em paralelo e encerra os dois juntos |
| `manager-web/server.js` | HTTP server do painel: auth, sessão, contas, personagens (SQL via `mysql2`) e ações de container via `docker-actions` |
| `manager-web/public/` | UI do painel (`index.html`, `app.js`, `dialog.js`, `style.css`) |
| `manager-web/Dockerfile` | Imagem `node:24-alpine` com `mysql2` (sem `npm`/`corepack` em runtime) |
| `docker-actions/server.js` | API interna `8092`: token `x-actions-token`, allowlist `l2docker-server`/`l2docker-db` (`inspect`, `logs`, `start`, `stop`, `restart`) |
| `docker-actions/Dockerfile` | Imagem `node:24-alpine` com `docker-cli` (cliente do `docker-guard` via `DOCKER_HOST`) |
| `docker-guard/guard.js` | Proxy HTTP mínimo sobre `/var/run/docker.sock` (`:ro`) com allowlist exata de rotas/containers; `403` para o resto |
| `docker-guard/Dockerfile` | Imagem `node:24-alpine` sem dependências externas |
| `servidorl2/game/data/scripts/custom/ManagerApi/ManagerApi.java` | API interna `POST /api/chars/kick` na porta `8091` |
| `servidorl2/db_installer/sql/database.sql` | Dump que cria o schema do servidor no primeiro boot |
| `servidorl2/game/config/Server.ini` | URL do banco, `GameserverPort=7777`, `LoginHost=l2docker-server` |
| `servidorl2/login/config/LoginServer.ini` | URL do banco, `LoginserverPort=2106`, `AutoCreateAccounts=True` |
| `servidorl2/game/config/ipconfig.xml` | IP público que o GameServer anuncia ao cliente |
| `.env.example` | Modelo das variáveis de ambiente |
| `docs/` | Guia, banco, painel, domínios, access levels, comandos, clients e distribuição |

```text
l2docker-db       mysql:8.4                 host:127.0.0.1:${DB_PORT} -> 3306
l2docker-server   eclipse-temurin:21-jdk    host:9014,2106,7777 ; interno:8091
manager-web       node:24-alpine            host:127.0.0.1:${MANAGER_WEB_PORT} -> 8090
docker-actions    node:24-alpine            interno:8092 (redes ntw + dockersock) -> DOCKER_HOST=docker-guard:2375
docker-guard      node:24-alpine            interno:2375 (rede dockersock interna; socket /var/run/docker.sock :ro)
rede              ntw (bridge) ; dockersock (bridge, internal: true)
```

## Pré-requisitos

:warning: Docker Engine com Docker Compose v2 e Git no host.

:warning: Client Lineage 2 Interlude C6 para conectar; ver [clientes.md](clientes.md).

:warning: Para publicar na internet: domínio/IP público, liberação de `2106` e `7777` e `ipconfig.xml` ajustado; ver [dominios.md](dominios.md).

## Como rodar

```bash
git clone https://github.com/dyegoalves/l2jrevMobiusInterludeC6.git l2docker
cd l2docker
cp .env.example .env
# edite .env: MANAGER_WEB_PASSWORD (openssl rand -hex 16) e MANAGER_API_TOKEN
docker compose up --build -d
docker compose ps
docker compose logs -f l2docker-server
```

## Casos de uso

| Cenário | Resultado esperado |
| ------- | ------------------ |
| Operador sobe a stack do zero | `l2docker-db` healthy, `l2docker-server` e `manager-web` Up, schema importado |
| Administrador cria conta no painel | Conta disponível e jogador autentica no client Interlude |
| Administrador altera nível de personagem online | Personagem é desconectado, `level`/`exp` atualizados e jogador pode voltar ao jogo |
| Administrador reinicia o GameServer pelo painel | Container reinicia e status/logs refletem a ação |
| Operador publica o servidor | DNS de login/game ativo, portas `2106`/`7777` liberadas e cliente conecta em `login.<dominio>:2106` |
| Administrador perde a senha do painel | Senha é trocada no `.env` e `manager-web` é recriado com `docker compose up -d --build manager-web` |

## Tarefas em aberto

- [ ] Não há suíte de testes automatizados para `manager-web/server.js` nem para a API interna; as validações são manuais.

- [ ] O Compose publica `9014` no host embora a porta seja de registro interno entre GameServer e LoginServer; avaliar remover a publicação.

- [x] Migrado de MySQL `5.7` (EOL) para `mysql:8.4` LTS em 10/12/2026: banco recriado pelo `database.sql`, collation preservada (`utf8mb3_unicode_ci`) e driver `mariadb-java-client-2.7.5` validado com `allowPublicKeyRetrieval=true`.

- [ ] O painel não traz HTTPS/reverse proxy embutido; a segurança depende de VPN, túnel SSH ou proxy externo.

## Referências

- [Guia completo](guia-completo.md) — subir, verificar, jogar, operar e troubleshooting.
- [Banco de dados](banco.md) — inicialização, acesso, backup e restore.
- [Manager web](manager-web.md) — recursos, variáveis, API, segurança e limitações.
- [Domínios e subdomínios](dominios.md) — DNS, firewall e `ipconfig.xml`.
- [Access level](access-levels.md) — níveis de conta e GM.
- [Comandos do jogador](comandos.md) — `/gocity`, `/unstuck` e patch do client.
- [Clients Lineage 2](clientes.md) — download e configuração do client Interlude.
- [Distribuição](distribuicao.md) — o que é versionado e o que fica fora.
- Código: `docker-compose.yml`, `manager-web/server.js`, `servidorl2/start_servers.sh`, `servidorl2/game/data/scripts/custom/ManagerApi/ManagerApi.java`.

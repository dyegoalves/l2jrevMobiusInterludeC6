# L2J Mobius Interlude C6

Servidor Lineage 2 Interlude (L2J Mobius) em Docker: LoginServer, GameServer e MySQL.

## Inicio rapido

```bash
git clone https://github.com/dyegoalves/l2jrevMobiusInterludeC6.git
cd l2jrevMobiusInterludeC6

unzip servidor-interludel2.zip -d servidorl2
cp .env.example .env
# edite .env: troque MANAGER_WEB_PASSWORD (openssl rand -hex 16)
docker compose up --build -d

docker compose ps              # db healthy, servidorl2 e manager-web Up
docker compose logs -f servidorl2
```

Guia completo, verificacao e troubleshooting:
[Docker passo a passo](docs/docker.md).

## Estrutura

```
docker-compose.yml            # orquestra db + servidorl2
Dockerfile                    # imagem do servidor (JDK 21 + entrypoint)
.env.example                  # credenciais do banco (copie para .env)
servidor-interludel2.zip      # conteudo do servidor (versionado)
servidorl2/                   # extraido do zip (ignorado no git)
mysql/                        # dados do MySQL (gerado, ignorado no git)
manager-web/                    # painel web (containers, logs, contas)
docs/                         # documentacao
```

## Documentacao

- [Instalacao](docs/instalacao.md) — requisitos, clone, extrair, `.env`
- [Docker](docs/docker.md) — subir, logs, portas, containers
- [Banco de dados](docs/banco.md) — credenciais, init, backup e restore
- [Dominios e subdominios](docs/dominios.md) — DNS, firewall, `ipconfig.xml`
- [Access level do servidor](docs/access-levels.md) — niveis de conta e GM
- [Manager web](docs/manager-web.md) — containers, logs e contas
- [Distribuicao](docs/distribuicao.md) — gerar o zip de versao

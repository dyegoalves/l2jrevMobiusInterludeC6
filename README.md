# l2docker

Servidor Lineage 2 Interlude (L2J Mobius) em Docker: LoginServer, GameServer e MySQL.

## Inicio rapido

```bash
git clone https://github.com/dyegoalves/l2jrevMobiusInterludeC6.git l2docker
cd l2docker

cp .env.example .env
# edite .env: troque MANAGER_WEB_PASSWORD (openssl rand -hex 16)
docker compose up --build -d

docker compose ps              # l2docker-db healthy, l2docker-server e manager-web Up
docker compose logs -f l2docker-server
```

Guia completo, verificacao e troubleshooting (focado em Linux):
- [Guia L2J Mobius - Linux](docs/guia-completo.md)
- [Painel Web](docs/manager-web.md)

## Estrutura

```
docker-compose.yml            # orquestra l2docker-db + l2docker-server + manager-web
Dockerfile                    # imagem do servidor (JDK 21 + entrypoint)
.env.example                  # variaveis de ambiente (copie para .env)
servidorl2/                   # conteudo do servidor (versionado no git)
mysql/                        # dados do MySQL (gerado, ignorado no git)
manager-web/                  # painel web (containers, logs, contas)
docs/                         # documentacao
```

## Documentacao

Indice completo: [docs/README.md](docs/README.md)

- [Guia L2J Mobius - Linux](docs/guia-completo.md) — instalacao, configuracao, portas, troubleshooting (focado em comandos Linux)
- [Clients Lineage 2](docs/clientes.md) — downloads por cronologia e setup do client Interlude
- [Painel Web](docs/manager-web.md) — containers, logs e contas
- [Dominios e subdominios](docs/dominios.md) — DNS, firewall, `ipconfig.xml`
- [Access level do servidor](docs/access-levels.md) — niveis de conta e GM
- [Comandos do jogador](docs/comandos.md) — `/gocity`, `/unstuck` e patch do `commandname-e.dat`
- [Distribuicao](docs/distribuicao.md) — o que e versionado e o que fica fora
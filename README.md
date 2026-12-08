# L2J Mobius Interlude C6

Servidor Lineage 2 Interlude (L2J Mobius) em Docker: LoginServer, GameServer e MySQL.

## Inicio rapido

```bash
git clone https://github.com/dyegoalves/l2jrevMobiusInterludeC6.git
cd l2jrevMobiusInterludeC6

cp .env.example .env
# edite .env: troque MANAGER_WEB_PASSWORD (openssl rand -hex 16)
docker compose up --build -d

docker compose ps              # db healthy, servidorl2 e manager-web Up
docker compose logs -f servidorl2
```

Guia completo, verificacao e troubleshooting (focado em Linux):
- [Guia L2J Mobius - Linux](docs/guia-completo.md)
- [Painel Web](docs/manager-web.md)

## Estrutura

```
docker-compose.yml            # orquestra db + servidorl2
Dockerfile                    # imagem do servidor (JDK 21 + entrypoint)
.env.example                  # credenciais do banco (copie para .env)
servidorl2/                   # conteudo do servidor (versionado no git)
servidor-interludel2.zip      # zip de versao antigo (obsoleto, ver docs/distribuicao.md)
mysql/                        # dados do MySQL (gerado, ignorado no git)
manager-web/                    # painel web (containers, logs, contas)
docs/                         # documentacao
```

## Documentacao

- [Guia L2J Mobius - Linux](docs/guia-completo.md) — instalacao, configuracao, portas, troubleshooting (focado em comandos Linux)
- [Clients Lineage 2](docs/clientes.md) — downloads por cronologia e setup do client Interlude
- [Painel Web](docs/manager-web.md) — containers, logs e contas
- [Dominios e subdominios](docs/dominios.md) — DNS, firewall, `ipconfig.xml`
- [Access level do servidor](docs/access-levels.md) — niveis de conta e GM
- [Comandos do jogador](docs/comandos.md) — `/gocity`, `/unstuck` e patch do `commandname-e.dat`
- [Distribuicao](docs/distribuicao.md) — o que e versionado e o que fica fora
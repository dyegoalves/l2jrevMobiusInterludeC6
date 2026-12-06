# Instalacao

## Requisitos

- Docker e Docker Compose
- Git
- `unzip` para extrair o servidor
- `zip` apenas para gerar o pacote de distribuicao
- Cliente MySQL opcional (DBeaver, Workbench, Navicat)

## Clonar e extrair

```bash
git clone https://github.com/dyegoalves/l2jrevMobiusInterludeC6.git
cd l2jrevMobiusInterludeC6

unzip servidor-interludel2.zip -d servidorl2
```

O zip contem o conteudo direto (`game/`, `login/`, `libs/`, ...), por isso `-d servidorl2`
recria a pasta esperada pelo compose.

## Credenciais

```bash
cp .env.example .env
```

Variaveis do `.env`:

| Variavel              | Padrao        | Uso                          |
|-----------------------|---------------|------------------------------|
| `TZ`                  | `America/Sao_Paulo` | fuso dos containers    |
| `MYSQL_DATABASE`      | `l2servidor`  | banco do servidor            |
| `MYSQL_USER`          | `lineage`     | usuario da aplicacao         |
| `MYSQL_PASSWORD`      | `142536`      | senha do usuario             |
| `MYSQL_ROOT_PASSWORD` | `142536`      | senha do root (admin)        |
| `DB_PORT`             | `3306`              | porta MySQL no host (interno: `3306`) |

`MYSQL_DATABASE`, `MYSQL_USER` e `MYSQL_PASSWORD` devem ser iguais aos de
`servidorl2/game/config/Server.ini` e `servidorl2/login/config/LoginServer.ini`
(secao Database).

Proximo passo: [Docker](docker.md).

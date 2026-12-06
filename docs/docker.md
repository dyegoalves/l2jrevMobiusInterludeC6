# Docker

## Servicos

| Servico     | Container  | Interno | Host   | Exposicao          |
|-------------|------------|---------|--------|--------------------|
| LoginServer | servidorl2 | 2106    | 2106   | publica (cliente)  |
| GameServer  | servidorl2 | 7777    | 7777   | publica (cliente)  |
| Registro GS | servidorl2 | 9014    | 9014   | apenas interno     |
| MySQL       | db         | 3306    | 3307   | acesso administrativo |

Rede interna: `ntw`. O GameServer conecta no LoginServer por `servidorl2:9014`; os dois
conectam no MySQL por `db:3306`. O `.env` permite mudar a porta do host (`DB_PORT`).

Fuso horario: `TZ` no `.env` (padrao `America/Sao_Paulo`) aplicado aos tres containers.
O MySQL roda com `--log-timestamps=SYSTEM`, entao log e `NOW()` seguem o fuso do host.

## Subir

```bash
docker compose up --build -d
```

O container `servidorl2` so inicia depois que o MySQL responde ao healthcheck.

Servicos separados:

```bash
docker compose up --build -d db
docker compose up --build -d servidorl2
```

## Estado e logs

```bash
docker compose ps
docker compose logs -f servidorl2
docker compose logs -f db
```

Logs Java tambem ficam em `servidorl2/game/log/` e `servidorl2/login/log/`
(rotacionados por data pelo `*Task.sh`).

## Parar

```bash
docker compose down       # mantem volumes/dados
docker compose down -v    # nao remove dados aqui: mysql/ e bind mount
```

## Atualizar apos editar configs

Configs em `servidorl2/` sao bind mount: reinicie o container.

```bash
docker compose restart servidorl2
```

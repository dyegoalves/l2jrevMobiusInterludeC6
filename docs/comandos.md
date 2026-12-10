# Comandos do jogador (/gocity, /unstuck)

Como funciona e como foi feito o comando `/gocity` (teleporte para a cidade em 5s).

## Resumo

| Comando | Onde vive | Tempo | Id |
|---|---|---|---|
| `/gocity` | client (`System/commandname-e.dat`) + servidor | 5s | 114 |
| `/cmdmenu` | client + servidor (abre janela HTML) | — | 115 |
| `/unstuck` | client (mesma tabela) | 5s | 52 |

O `/gocity` e um comando **novo**: adiciona uma entrada na tabela do client e um
handler de user command no servidor. O `/unstuck` original continua funcionando,
apenas com o tempo reduzido (`UnstuckInterval = 5`).

## Por que o nome do comando fica no client

O servidor **nunca recebe o texto** digitado para comandos de jogador: o client
reconhece o nome em `System/commandname-e.dat` e envia apenas o numero do comando
(pacote `BypassUserCmd`). Por isso criar/renomear comandos com `/` exige alterar o client.

Comandos com `//` sao outra coisa: vao como texto (`SendBypassBuildCmd`), passam por
`useAdminCommand` (exigem `isGM`) e sao validados em `config/AdminCommands.xml`.
Comandos com `.` sao voiced commands, interceptados no servidor (`ChatGeneral`).

## Servidor

- `servidorl2/game/data/scripts/handlers/usercommandhandlers/GoCity.java`
  - id **114**, espera 5s (gauge de SoE), teleporta para `TeleportWhereType.TOWN`;
  - bloqueia evento ativo, jail, olympiad, cast/movimento/mudo/morto/observer.
- `handlers/MasterHandler.java` -> registra `GoCity.class` em User Command Handlers.
- `servidorl2/game/config/Character.ini` -> `UnstuckInterval = 5` (afeta `/unstuck`).

### Janela de comandos (`/cmdmenu`)

- `handlers/usercommandhandlers/CmdMenu.java` (id **115**): envia a janela HTML
  `data/html/cmdmenu.htm` via `NpcHtmlMessage`.
- `handlers/bypasshandlers/CmdMenuBypass.java`: botoes `bypass -h cmdmenu_*`
  (`cmdmenu`, `cmdmenu_gocity`, `cmdmenu_unstuck`, `cmdmenu_loc`, `cmdmenu_time`,
  `cmdmenu_partyinfo`) que disparam os user commands pelo id.
- `servidorl2/game/data/html/cmdmenu.htm`: lista de comandos com botao "Usar" em cada linha.
- Registrar `CmdMenu.class` (user commands) e `CmdMenuBypass.class` (bypass) no `MasterHandler`.
- Log esperado: `UserCommandHandler: Loaded 17 handlers` e `BypassHandler: Loaded 44 handlers`.

### Macros do client

Macros (Alt+M) enviam o texto como **chat**, nao como user command. Por isso o
`ChatGeneral` tambem aceita comandos digitados/enviados como texto:

- com barra: `/cmdmenu` (115), `/gocity` (114), `/unstuck` (52);
- **sem barra**: `cmdmenu` e `gocity` (o editor de macro do client marca linha com
  `/` como "macro invalido", entao no macro use o nome puro).

Assim um macro com a linha `cmdmenu` abre a janela normalmente.

Requer reinicio do servidor (`docker compose restart l2docker-server`): os scripts sao
compilados na inicializacao. Conferir no log: `UserCommandHandler: Loaded 16 handlers.`

## Client: adicionar `gocity`

### Ferramenta

[open-l2encdec](https://github.com/ritsuwastaken/open-l2encdec) (C++, nativo no Linux):

```bash
git clone --depth 1 https://github.com/ritsuwastaken/open-l2encdec
cd open-l2encdec
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build -j4
# binario: build/cli/l2encdec
```

Alternativas: [L2ClientDat](https://github.com/MobiusDevelopment/l2clientdat) (Java/GUI)
e [l2-editor](https://github.com/RumDum3/l2-editor) (Rust).

### Formato do `commandname-e.dat` (protocolo 413)

Depois de decodificar:

```
int32 count
por entrada:
  int32 id      (1..count)
  int32 index   <- numero enviado no pacote (id do handler no servidor)
  uint8 len     (inclui o \0)
  char  nome[len]
tail: "SafePackage\0" (13 bytes, manter igual)
```

Estado atual: `index 52 = "unstuck"`, `index 114 = "gocity"` e `index 115 = "cmdmenu"`.

### Passos executados

```bash
cd /tmp
cp <client>/system/commandname-e.dat .

l2encdec -c decode -o cmdname.dec commandname-e.dat

# editar (python): append da entrada (id=115, index=114, "gocity\0")
#   e/ou trocar o nome do index 52; manter o tail
l2encdec -c encode -p 413 -o commandname-new.dat cmdname.new

cd <client>/system
cp -p commandname-e.dat "commandname-e.dat.bak-$(date +%F-%H%M)"
cp /tmp/commandname-new.dat commandname-e.dat
```

O arquivo reencodado mantem 1328 bytes. Confirmar com decode de novo e procurar
`gocity` / `unstuck`.

### Reverter

```bash
cd <client>/system
cp commandname-e.dat.bak-<data> commandname-e.dat
```

### Distribuicao

Cada jogador precisa do `commandname-e.dat` novo no `System/` do client. O servidor
nao distribui esse arquivo — entregar junto com o client (launcher/patch).

## Testes feitos (2026-12-08)

- `/gocity` no client patchado: teleporta para a cidade em 5s.
- `/unstuck`: tambem 5s (mesmo client).
- `/cmdmenu`: abre a janela com os botoes de acao.

# Access level do servidor

Niveis definidos pelo servidor em `servidorl2/game/config/AccessLevels.xml`.
O nivel 20 chama-se `Test GM` no proprio arquivo do servidor, mas e um nivel real
de acesso (nao e dado de teste).

| Level | Nome | GM? |
|---|---|---|
| -1 | Banned | não |
| 0 | User | não |
| 10 | Chat Moderator | não |
| 20 | Test GM | não |
| 30 | General GM | não |
| 40 | Support GM | não |
| 50 | Event GM | não |
| 60 | Head GM | não |
| 70 | Admin | sim |
| 100 | Master | sim |

## Observacoes

- `childAccess`: cada nivel herda os comandos do anterior (70 herda 60, 60 herda 50, ...).
- Existem duas colunas: `accounts.accessLevel` (conta) e `characters.accesslevel`
  (personagem). **O GameServer usa a do personagem** (`SELECT * FROM characters` no
  login), entao as duas precisam estar iguais. O painel `manager-web` atualiza as duas.
  Ao criar um personagem novo ele nasce com `accesslevel=0`; reaplique o nivel pela
  conta no painel depois de cria-lo.
- `127` so e usado se `EverybodyHasAdminRights = True` no `General.ini` (padrao `False`).
- O dashboard (`manager-web`) oferece todos os niveis acima no select, incluindo `-1`.

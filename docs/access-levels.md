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
- O access level fica em `accounts.accessLevel` (conta), nao por personagem.
- `127` so e usado se `EverybodyHasAdminRights = True` no `General.ini` (padrao `False`).
- O dashboard (`manager-web`) oferece todos os niveis acima no select, incluindo `-1`.

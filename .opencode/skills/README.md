# DeepSeek — Skills PLT, PLC e PLD

Skills no formato Agent Skills (`SKILL.md`), organizadas em três etapas:

1. **plt** — planejar e mapear antes de implementar.
2. **plc** — executar um plano aprovado com clean code e validações.
3. **pld** — documentar, revisar o fechamento e preparar Conventional Commit.

## Instalação no OpenCode

Copie as três pastas para o diretório de skills do projeto:

```text
.opencode/skills/
├── plt/SKILL.md
├── plc/SKILL.md
└── pld/SKILL.md
```

Ou para instalação global, use o diretório de skills global reconhecido pela sua versão do OpenCode.

## Fluxo recomendado

```text
Solicitação
   ↓
plt — mapear e planejar
   ↓
Revisão / aprovação
   ↓
plc — implementar e validar
   ↓
pld — documentar e fechar
   ↓
Autorização para commit
```

## Uso

- “Use `plt` para planejar esta tarefa.”
- “O plano foi aprovado. Use `plc` para implementar.”
- “A implementação terminou. Use `pld` para atualizar a documentação e preparar o Conventional Commit.”

As skills não presumem que MCPs específicos estejam instalados. Elas orientam o agente a descobrir e usar ferramentas disponíveis quando forem úteis.

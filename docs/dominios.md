# Dominios e subdominios

Documento de referencia para publicar o servidor na internet. Substitua
`<dominio>` pelo dominio real (ex.: `meul2.com.br`).

## Padrao recomendado

Dois subdominios apontando para o mesmo IP publico, separando login e game:

| Subdominio          | Tipo | Valor (exemplo) | Porta | Uso                   |
|---------------------|------|-----------------|-------|-----------------------|
| `login.<dominio>`   | A    | `203.0.113.10`  | 2106  | LoginServer (cliente) |
| `game.<dominio>`    | A    | `203.0.113.10`  | 7777  | GameServer (cliente)  |

Alternativa com dominio unico: `jogar.<dominio>` com portas `2106` e `7777`.
O cliente Interlude aceita um host de login; a porta do game vem do login server.

## Registros DNS

```
login.<dominio>.  3600  IN  A  <IP_PUBLICO>
game.<dominio>.   3600  IN  A  <IP_PUBLICO>
```

IPv6 opcional:

```
login.<dominio>.  3600  IN  AAAA  <IPV6_PUBLICO>
game.<dominio>.   3600  IN  AAAA  <IPV6_PUBLICO>
```

## Firewall (host)

Liberar apenas o que o cliente precisa:

| Porta | Protocolo | Origem | Destino        |
|-------|-----------|--------|----------------|
| 2106  | TCP/UDP   | internet | LoginServer  |
| 7777  | TCP/UDP   | internet | GameServer   |
| 9014  | —         | registro GS no Login, nao e do cliente | interno (o compose ainda publica no host) |
| 3306  | TCP       | IPs admin | MySQL no host (interno: 3306) |

## Configuracao do servidor

O compose mantem os servicos na rede `ntw`. Nomes internos (`l2docker-db`,
`l2docker-server`) nao mudam com o dominio.

- `servidorl2/game/config/ipconfig.xml`: `address` do `<gameserver>` deve ser o
  IP publico (Mobius usa IP, nao hostname). Redes internas em `<internal>`.
- `servidorl2/game/config/Server.ini` e `servidorl2/login/config/LoginServer.ini`:
  `LoginHost`/`GameserverHostname` continuam `l2docker-server` (nome Docker).
- Cliente Interlude: `l2.ini`/`system` aponta para `login.<dominio>` (ou IP) na
  porta 2106. Clientes antigos podem exigir IP literal em vez de dominio.

## Checklist de publicacao

1. Criar registros A/AAAA `login` e `game`.
2. Preencher `ipconfig.xml` com o IP publico.
3. Liberar 2106 e 7777 no firewall/roteador (port forwarding se host local).
4. Subir com `docker compose up -d`.
5. Testar conexao do cliente em `login.<dominio>:2106`.
6. Conferir logs: `docker compose logs -f l2docker-server`.

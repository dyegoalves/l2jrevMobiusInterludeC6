# Clients Lineage 2 (download)

Lista de clients por cronologia, extraida de [Lineage2 Clients / HotServers](https://hotservers.org/lineage-2/download-lineage-2-files).

**Este servidor e Interlude C6: use o client `Interlude` (2.7 Gb).** Os demais clients servem apenas para servidores das respectivas cronologias e nao conectam neste servidor.

| Cronologia | Tamanho | Download |
|------------|---------|----------|
| C1 Harbingers of War | 1.2 Gb | [RAR](https://download.hotservers.org/Client%20Lineage%202%20C1%20Harbingers%20of%20War.rar) |
| C2 Age of Splendor | 1.5 Gb | [RAR](https://download.hotservers.org/Client%20Lineage%202%20C2%20Age%20Of%20Splendor.rar) |
| C3 Rise of Darkness | 2.1 Gb | [RAR](https://download.hotservers.org/Client%20Lineage%202%20%D0%A13%20Rise%20of%20Darkness.rar) |
| C4 | 2.1 Gb | [RAR](https://download.hotservers.org/Client%20Lineage%202%20C4.rar) |
| C5 Oath of Blood | 2.5 Gb | [RAR](https://download.hotservers.org/Client%20Lineage%202%20%D0%A15%20Oath%20Of%20Blood.rar) |
| **Interlude** | **2.7 Gb** | [ZIP](https://download.hotservers.org/Lineage2_Interlude_Client.zip) |
| Hellbound | 3.4 Gb | [RAR](https://download.hotservers.org/Hellbound.rar) |
| Gracia Final | 4.1 Gb | [RAR](https://download.hotservers.org/Lineage%202%20Gracia%20Final.rar) |
| Gracia Epilogue | 5.1 Gb | [RAR](https://download.hotservers.org/Client%20Lineage%202%20Gracia%20Epilogue.rar) |
| Freya | 4.7 Gb | [RAR](https://download.hotservers.org/Freya.rar) |
| High Five | 5.5 Gb | [ZIP](https://download.hotservers.org/Lineage2_High_Five_Client.zip) |
| Classic | 11.2 Gb | [ZIP](https://download.hotservers.org/Lineage_2_Classic.zip) |
| Grand Crusade | 10 Gb | [RAR](https://download.hotservers.org/Client%20Lineage%202%20Grand%20Crusade.rar) |
| Orfen | 10.2 Gb | [RAR](https://download.hotservers.org/Client%20Lineage%202%20Orfen.rar) |
| Fafurion | 10.5 Gb | [RAR](https://download.hotservers.org/Client%20Lineage%202%20Fafurion.rar) |

## Configurar o `system` do client para o seu IP

Extraia o ZIP em uma pasta simples, sem espacos e fora de `Program Files` ou pastas sincronizadas (OneDrive/Dropbox). O arquivo de conexao fica em `System\l2.ini` dentro do cliente.

1. Feche o cliente antes de editar.
2. Abra `System\l2.ini` com um editor de arquivos do cliente (L2FileEdit ou L2ClientDat Editor). O arquivo e encoded; salvar direto no Bloco de Notas pode corromper a configuracao.
3. Ajuste as linhas:

```ini
ServerAddr=<IP_DO_HOST>
Port=2106
```

4. Salve e confirme a substituicao feita pelo editor.
5. Inicie pelo launcher/patcher (nao por `L2.exe` direto) e entre com a conta criada no L2 Manager.

Use `127.0.0.1` se o servidor estiver na mesma maquina, o IP da LAN (`192.168.x.x`) se estiver na rede local, e o IP publico ou `login.<dominio>` pela internet. Clients antigos podem exigir IP literal em vez de dominio; nesse caso use o IP publico.

A porta do GameServer (`7777`) nao entra no `l2.ini`: ela vem do LoginServer. Os IPs de game que o cliente recebe vem do `ipconfig.xml` do servidor; se o login funciona mas o cliente nao entra no mundo, confira esse arquivo e o firewall.

No servidor, o `servidorl2/game/config/ipconfig.xml` precisa ter o IP publico no atributo `address` da tag `<gameserver>`, e o firewall/roteador precisa liberar `2106` e `7777`. Veja [dominios.md](dominios.md) e a secao Cliente do [guia-completo.md](guia-completo.md).

Apos editar `ipconfig.xml`, reinicie com `docker compose restart l2docker-server` e teste o login com uma conta criada no [L2 Manager](manager-web.md).

## Seguranca

Os downloads sao de um site de terceiros: confira a extensao, o tamanho e rode um antivirus antes de executar qualquer launcher. Nao use clients de cronologias diferentes neste servidor, pois a versao do protocolo nao corresponde.

## Comandos do jogador

Os nomes dos comandos digitados com `/` ficam no client (`System/commandname-e.dat`), nao no servidor. Como criar um comando novo (ex.: `/gocity`) esta em [comandos.md](comandos.md).

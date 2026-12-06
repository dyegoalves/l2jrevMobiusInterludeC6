# Distribuicao

O conteudo de `servidorl2/` e versionado como `servidor-interludel2.zip`, porque a pasta
tem milhares de arquivos e ficaria pesada no historico do git.

## Requisito

```bash
# Arch
sudo pacman -S --needed zip

# Ubuntu/Debian
sudo apt install zip
```

## Gerar

```bash
./create_zip.sh
```

O script:

1. remove o zip anterior;
2. compacta o conteudo de `servidorl2/` na raiz do zip (sem pasta intermediaria);
3. exclui `game/log/*` e `login/log/*`.

Fluxo de versao: editar `servidorl2/` → `./create_zip.sh` → commitar o zip.

Uso em outra maquina:

```bash
unzip servidor-interludel2.zip -d servidorl2
```

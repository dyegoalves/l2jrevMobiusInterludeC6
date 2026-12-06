#!/bin/bash
set -e

ZIP_NAME="servidor-interludel2.zip"

rm -f "$ZIP_NAME"

# Compacta o conteudo de servidorl2/ direto na raiz do zip (sem a pasta).
(cd servidorl2 && zip -r "../$ZIP_NAME" . -x "game/log/*" "login/log/*")

echo "Arquivo ZIP criado: $ZIP_NAME"

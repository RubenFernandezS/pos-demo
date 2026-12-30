#!/bin/bash
# Genera pos-api.tar.gz y pos-app.tar.gz para instalar.sh
# Uso, en Git Bash o Linux:  bash despliegue/empaquetar.sh <carpeta de salida>
set -euo pipefail
[ $# = 1 ] || { echo "Falta la carpeta de salida"; exit 1; }
RAIZ=$(cd "$(dirname "$0")/.." && pwd)
mkdir -p "$1"; SALIDA=$(cd "$1" && pwd)
TMP=$(mktemp -d "$SALIDA/tmp.XXXX"); trap 'rm -rf "$TMP"' EXIT

# Autocontenida: el servidor no necesita tener .NET 10
cd "$RAIZ/MiDeleite-API/pos/mideleite-api"
dotnet publish -c Release -r linux-x64 --self-contained true -o "$TMP/api"

cd "$RAIZ/MiDeleite-App/mideleite_app"
[ -d node_modules ] || npm ci
# Git Bash convertiría /pos/ en una ruta de Windows; por eso la salida va relativa
MSYS_NO_PATHCONV=1 npx ng build --configuration production --base-href /pos/
APP=$(dirname "$(find dist -name index.html | head -1)")

tar czf "$SALIDA/pos-api.tar.gz" -C "$TMP/api" .
tar czf "$SALIDA/pos-app.tar.gz" -C "$APP" .
cp "$RAIZ/despliegue/instalar.sh" "$RAIZ/despliegue/nginx-pos.py" "$SALIDA/"
ls -lh "$SALIDA"

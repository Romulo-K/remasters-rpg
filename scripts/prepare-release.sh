#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

VERSION="${1:-$(node -e "const fs=require('fs'); const m=JSON.parse(fs.readFileSync('system.json','utf8')); process.stdout.write(String(m.version||''));")}"
if [[ -z "$VERSION" ]]; then
  echo "Unable to resolve version from system.json."
  exit 1
fi

TAG="v${VERSION}"
RELEASE_DIR="release/${TAG}"
ZIP_NAME="remasters-rpg-${VERSION}.zip"
ZIP_PATH="${RELEASE_DIR}/${ZIP_NAME}"

rm -rf "$RELEASE_DIR"
mkdir -p "$RELEASE_DIR"

# Manifesto e pacote servidos direto do repositório (raw.githubusercontent.com): o "download" do
# system.json aponta para packages/remasters-rpg-<versão>.zip, que é commitado junto.
RAW_BASE="https://raw.githubusercontent.com/Romulo-K/remasters-rpg/main"
node -e "
const fs = require('fs');
const m = JSON.parse(fs.readFileSync('system.json', 'utf8'));
m.manifest = '${RAW_BASE}/system.json';
m.download = '${RAW_BASE}/packages/${ZIP_NAME}';
fs.writeFileSync('system.json', JSON.stringify(m, null, 2) + '\\n');
"

npm run build

cp system.json "${RELEASE_DIR}/system.json"
zip -r "$ZIP_PATH" \
  assets \
  compendia \
  dist \
  lang \
  templates \
  system.json \
  -x "*.DS_Store" \
  -x "__MACOSX/*"

# Só o pacote da versão atual fica em packages/ (o Foundry baixa sempre o da versão do manifesto).
mkdir -p packages
rm -f packages/remasters-rpg-*.zip
cp "$ZIP_PATH" "packages/${ZIP_NAME}"

echo "Pacote criado:"
echo " - packages/${ZIP_NAME}"
echo ""
echo "Para publicar: commit de system.json e packages/${ZIP_NAME} e push na main."
echo "Manifesto: ${RAW_BASE}/system.json"

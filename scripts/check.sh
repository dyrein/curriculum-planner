#!/usr/bin/env bash
# 합친 파일(artifact/dist)이 원본과 같은지 확인한다. 다르면 build.py를 다시 돌린다.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
python3 artifact/build.py "$tmp" >/dev/null
cmp "$tmp/index.html" artifact/dist/index.html
echo "dist 최신"

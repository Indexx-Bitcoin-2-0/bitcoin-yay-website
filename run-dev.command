#!/bin/zsh -l
cd "$(dirname "$0")" || exit 1
echo "== bitcoin-yay-website dev server"
[ -d node_modules ] || npm install --legacy-peer-deps || exit 1
(sleep 8; open "http://localhost:3000") &
npx next dev -p 3000

#!/bin/zsh
cd -- "${0:A:h}" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null || ! node -e 'require("node:sqlite")' >/dev/null 2>&1; then
  print "ShipNest requires Node.js 22.13 or newer."
  read -r "?Press Return to close."
  exit 1
fi
SHIPNEST_PORT=4173 node server.mjs --open
launch_status=$?
if (( launch_status != 0 )); then
  read -r "?Press Return to close."
fi
exit "$launch_status"

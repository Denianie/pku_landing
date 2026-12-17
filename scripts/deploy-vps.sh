#!/usr/bin/env bash
# Deploys dist/ to a VPS that serves it with nginx (docs/DEPLOYMENT.md § VPS propio).
# Each deploy is a new folder in /var/www/unite-spin/releases; `current` is switched atomically
# (no nginx reload needed) and the last 5 releases are kept for instant rollback.
#
#   npm run build
#   DEPLOY_HOST=root@<server> bash scripts/deploy-vps.sh
#
# Auth is SSH-key only (BatchMode): DEPLOY_KEY defaults to ~/.ssh/id_ed25519_unitespin.
set -euo pipefail
: "${DEPLOY_HOST:?Set DEPLOY_HOST, e.g. DEPLOY_HOST=root@203.0.113.10}"
KEY="${DEPLOY_KEY:-$HOME/.ssh/id_ed25519_unitespin}"
SSH_OPTS=(-i "$KEY" -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=20)
cd "$(dirname "$0")/.."
test -f dist/index.html || { echo "dist/ is missing: run npm run build first" >&2; exit 1; }
# 3D figures whose shape licence limits where they may be shown (e.g. Hunyuan3D-2: not in the EU,
# UK or South Korea) are never published: ASSET_LICENSES.md § Figura completa de Psyduck
if grep -l '"restricted":true' dist/pokemon/3d/*.fig >/dev/null 2>&1; then
  echo "refusing to deploy: restricted 3D figure(s) in dist/pokemon/3d:" >&2
  grep -l '"restricted":true' dist/pokemon/3d/*.fig >&2
  echo "regenerate the shape with an MIT model (TRELLIS) or remove the file, then rebuild" >&2
  exit 1
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
tar --force-local -czf "$TMP/dist.tgz" -C dist .
scp -q "${SSH_OPTS[@]}" "$TMP/dist.tgz" "$DEPLOY_HOST:/tmp/unite-spin-dist.tgz"
ssh "${SSH_OPTS[@]}" "$DEPLOY_HOST" 'set -e
R=/var/www/unite-spin/releases/$(date +%Y%m%d-%H%M%S)
mkdir -p "$R"
tar -xzf /tmp/unite-spin-dist.tgz -C "$R"
rm -f /tmp/unite-spin-dist.tgz
find "$R" -type d -exec chmod 755 {} +
find "$R" -type f -exec chmod 644 {} +
ln -sfn "$R" /var/www/unite-spin/current
ls -1dt /var/www/unite-spin/releases/* | tail -n +6 | xargs -r rm -rf
echo "live: $R"
curl -s -o /dev/null -w "check http://127.0.0.1:8080/ -> %{http_code}\n" http://127.0.0.1:8080/'

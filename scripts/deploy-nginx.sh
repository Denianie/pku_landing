#!/usr/bin/env bash
# Installs deploy/nginx/unite-spin.conf on the VPS (headers, CSP, redirect of the numeric address).
# Only needed when that file changes; the site itself goes with scripts/deploy-vps.sh.
# Keeps a backup, checks with `nginx -t` before reloading and restores the backup if anything fails.
#
#   DEPLOY_HOST=root@<server> PUBLIC_ORIGIN=http://<name>:8080 bash scripts/deploy-nginx.sh
#
# PUBLIC_ORIGIN must be a name, not an IP address: YouTube refuses many broadcasts on bare IPs.
# Auth is SSH-key only (BatchMode): DEPLOY_KEY defaults to ~/.ssh/id_ed25519_unitespin.
set -euo pipefail
: "${DEPLOY_HOST:?Set DEPLOY_HOST, e.g. DEPLOY_HOST=root@203.0.113.10}"
: "${PUBLIC_ORIGIN:?Set PUBLIC_ORIGIN, e.g. PUBLIC_ORIGIN=http://unite.example.com:8080}"
[[ "$PUBLIC_ORIGIN" =~ ^https?://[a-z0-9.-]*[a-z][a-z0-9.-]*(:[0-9]+)?$ ]] \
  || { echo "PUBLIC_ORIGIN must be http(s)://name[:port], without a path: $PUBLIC_ORIGIN" >&2; exit 1; }
KEY="${DEPLOY_KEY:-$HOME/.ssh/id_ed25519_unitespin}"
SSH_OPTS=(-i "$KEY" -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=20)
cd "$(dirname "$0")/.."

tr -d '\r' < deploy/nginx/unite-spin.conf \
  | sed "s#return 302 __PUBLIC_ORIGIN__#return 302 $PUBLIC_ORIGIN#" \
  | ssh "${SSH_OPTS[@]}" "$DEPLOY_HOST" 'set -e
CONF=/etc/nginx/sites-available/unite-spin.conf
BAK=/root/unite-spin.conf.bak-$(date +%Y%m%d-%H%M%S)
cp "$CONF" "$BAK"
cat > "$CONF"
if grep -q "return 302 __PUBLIC" "$CONF" || ! nginx -t; then
  cp "$BAK" "$CONF"
  echo "rejected: the previous configuration is back" >&2
  exit 1
fi
systemctl reload nginx
echo "installed (backup: $BAK)"'

IP_HOST="${DEPLOY_HOST#*@}"
echo "by number: $(curl -s -o /dev/null -w '%{http_code} -> %{redirect_url}' --max-time 20 "http://$IP_HOST:8080/?check=1")"
echo "by name:   $(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$PUBLIC_ORIGIN/")"

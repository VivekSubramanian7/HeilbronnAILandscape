#!/usr/bin/env bash
# Uploads the built site (out/) to the IONOS web space over SFTP. Used by .github/workflows/deploy-ionos.yml.
# Needs SFTP_HOST, SFTP_USER, SFTP_PASSWORD and SFTP_DIR (the web space folder the domain points to).
# It only adds and overwrites files, never deletes. It stops if SFTP_DIR has no index.html, i.e. is not the site's folder.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${SFTP_HOST:?}" "${SFTP_USER:?Secret IONOS_SFTP_USER is missing}" "${SFTP_PASSWORD:?Secret IONOS_SFTP_PASSWORD is missing}" "${SFTP_DIR:?}"
[ -f out/index.html ] || { echo "out/index.html missing – run npm run build first"; exit 1; }

# ssh asks this helper for the password, so it never appears in a command line or a file.
askpass=$(mktemp)
trap 'rm -f "$askpass"' EXIT
printf '#!/bin/sh\nprintf "%%s\\n" "$SFTP_PASSWORD"\n' > "$askpass"
chmod 700 "$askpass"
export SFTP_PASSWORD SSH_ASKPASS="$askpass" SSH_ASKPASS_REQUIRE=force

# BatchMode=no must come before -b, which would otherwise switch password sign-in off.
sftp -oBatchMode=no -oNumberOfPasswordPrompts=1 -oConnectTimeout=30 -oStrictHostKeyChecking=yes \
  -oUserKnownHostsFile="${SFTP_KNOWN_HOSTS:-scripts/ionos-known-hosts}" -P "${SFTP_PORT:-22}" -oUser="$SFTP_USER" -b - "$SFTP_HOST" <<EOF
cd "$SFTP_DIR"
ls index.html
lcd out
put -r .
EOF

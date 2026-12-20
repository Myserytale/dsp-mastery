#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND_DIR="${REPO_ROOT}/dsp-app/frontend"
DIST_DIR="${FRONTEND_DIR}/dist"
REMOTE_HOST="homeserver"
REMOTE_DIR="/home/lev/server/dsp"
SSH_OPTS=(-o BatchMode=yes)

echo "==> [1/5] Running lint and production build in ${FRONTEND_DIR}..."
cd "${FRONTEND_DIR}"
npm run lint
npm run build

if [[ ! -f "${DIST_DIR}/index.html" ]]; then
  echo "ERROR: ${DIST_DIR}/index.html was not produced by npm run build." >&2
  exit 1
fi

echo "==> [2/5] Cleaning stale hashed bundles in ${REMOTE_HOST}:${REMOTE_DIR}/assets/..."
# CRITICAL: Only clean assets/ — NEVER delete or --delete static/ or pdfs/.
ssh "${SSH_OPTS[@]}" "${REMOTE_HOST}" "mkdir -p ${REMOTE_DIR}/assets && rm -rf ${REMOTE_DIR}/assets/*"

echo "==> [3/5] Syncing ${DIST_DIR}/ to ${REMOTE_HOST}:${REMOTE_DIR}/..."
rsync -av -e "ssh -o BatchMode=yes" "${DIST_DIR}/" "${REMOTE_HOST}:${REMOTE_DIR}/"

echo "==> [4/5] Copying index.html to presentation.html on ${REMOTE_HOST}..."
ssh "${SSH_OPTS[@]}" "${REMOTE_HOST}" "cp ${REMOTE_DIR}/index.html ${REMOTE_DIR}/presentation.html"

echo "==> [5/5] Running HTTPS smoke test on ${REMOTE_HOST}..."
SMOKE_OUT="$(ssh "${SSH_OPTS[@]}" "${REMOTE_HOST}" \
  "curl -skf -w '\n%{http_code}' --resolve serverfe.go.ro:443:127.0.0.1 https://serverfe.go.ro/dsp/")"
HTTP_CODE="${SMOKE_OUT##*$'\n'}"
BODY="${SMOKE_OUT%$'\n'*}"

if [[ "${HTTP_CODE}" != "200" ]]; then
  echo "ERROR: Smoke test expected HTTP 200, got ${HTTP_CODE}." >&2
  exit 1
fi

if [[ "${BODY}" != *"/dsp/assets/"* ]]; then
  echo "ERROR: Smoke test failed — https://serverfe.go.ro/dsp/ did not contain /dsp/assets/." >&2
  exit 1
fi

echo "==> Deploy complete and verified (HTTP ${HTTP_CODE}): https://serverfe.go.ro/dsp/"

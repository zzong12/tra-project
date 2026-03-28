#!/bin/bash
set -euo pipefail

IMAGE="registry.cn-hangzhou.aliyuncs.com/openz/tra-project:latest"
REMOTE_HOST="115.191.30.167"
REMOTE_USER="root"
REMOTE_DIR="/home/zhaozhong/workspace/tra-project"
REMOTE_APP_URL="http://127.0.0.1:3002"
CRON_MARKER="tra-project scheduled sync"
REMOTE_COMPOSE_DETECT='if docker compose version >/dev/null 2>&1; then echo "docker compose"; elif docker-compose version >/dev/null 2>&1; then echo "docker-compose"; else exit 1; fi'

require_file() {
  local path="$1"
  if [[ ! -f "$path" ]]; then
    echo "Missing required file: $path" >&2
    exit 1
  fi
}

require_env() {
  local key="$1"
  if ! grep -Eq "^${key}=.+" .env.local; then
    echo "Missing required env in .env.local: ${key}" >&2
    exit 1
  fi
}

require_file ".env.local"
require_file "docker-compose.yml"
require_file "data/app.db"

for key in OPENAI_API_KEY OPENAI_BASE_URL TAVILY_API_KEY SYNC_SECRET DATA_SYNC_SCHEDULE_MODE DATA_SYNC_INTERVAL_MINUTES; do
  require_env "$key"
done

echo "=== Step 1: Local quality gates ==="
npm test
npm run lint
npx next build --webpack

echo "=== Step 2: Build and push image ==="
docker build --platform linux/amd64 -t "$IMAGE" .
docker push "$IMAGE"

echo "=== Step 3: Prepare remote directory ==="
ssh "${REMOTE_USER}@${REMOTE_HOST}" "mkdir -p ${REMOTE_DIR}/data"

echo "=== Step 4: Upload runtime files and database ==="
scp docker-compose.yml "${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_DIR}/docker-compose.yml"
scp .env.local "${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_DIR}/.env.local"
scp data/app.db "${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_DIR}/data/app.db"

echo "=== Step 5: Deploy on remote host ==="
ssh "${REMOTE_USER}@${REMOTE_HOST}" "set -e; cd ${REMOTE_DIR}; COMPOSE=\$(${REMOTE_COMPOSE_DETECT}); docker pull ${IMAGE}; \$COMPOSE down --remove-orphans || true; \$COMPOSE up -d"

echo "=== Step 6: Install scheduled sync cron ==="
ssh "${REMOTE_USER}@${REMOTE_HOST}" "cd ${REMOTE_DIR} && \
  (crontab -l 2>/dev/null | grep -Fv '${CRON_MARKER}'; echo '0 * * * * cd ${REMOTE_DIR} && SYNC_SECRET=\$(grep '\''^SYNC_SECRET='\'' .env.local | cut -d= -f2-) && curl -fsS -X POST ${REMOTE_APP_URL}/api/admin/sync -H \"Authorization: Bearer \$SYNC_SECRET\" -H \"Content-Type: application/json\" -d '\''{\"mode\":\"scheduled\"}'\'' >> ${REMOTE_DIR}/sync-cron.log 2>&1 # ${CRON_MARKER}') | crontab -"

echo "=== Step 7: Verify remote service ==="
ssh "${REMOTE_USER}@${REMOTE_HOST}" "set -e; cd ${REMOTE_DIR}; COMPOSE=\$(${REMOTE_COMPOSE_DETECT}); \$COMPOSE ps; ls -lh data/app.db; grep -E '^(SYNC_SECRET|DATA_SYNC_SCHEDULE_MODE|DATA_SYNC_INTERVAL_MINUTES|DATA_SYNC_TARGET_TEAMS|DATA_SYNC_TARGET_MATCHES)=' .env.local; crontab -l | grep -F '${CRON_MARKER}'"

echo "=== Step 8: Verify sync API ==="
ssh "${REMOTE_USER}@${REMOTE_HOST}" 'cd '"${REMOTE_DIR}"' && \
  SYNC_SECRET=$(grep '"'"'^SYNC_SECRET='"'"' .env.local | cut -d= -f2-) && \
  curl -fsS '"${REMOTE_APP_URL}"'/api/admin/sync -H "Authorization: Bearer $SYNC_SECRET" && \
  echo && \
  curl -fsS --max-time 180 -X POST '"${REMOTE_APP_URL}"'/api/admin/sync -H "Authorization: Bearer $SYNC_SECRET" -H "Content-Type: application/json" -d '\''{"mode":"scheduled","force":true}'\'''

echo
echo "Deployment complete: http://${REMOTE_HOST}:3002"

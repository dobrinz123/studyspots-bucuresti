#!/usr/bin/env bash
# Ruleaza colectia StudySpots pe backend-ul local: creeaza un cont de admin, il face admin
# (npx convex run admin:makeAdmin) si porneste Postman CLI.
# Variabile optionale: BASE_URL (implicit http://127.0.0.1:3210), LOCK (fisier flock pentru comenzile Convex CLI).
set -euo pipefail
cd "$(dirname "$0")/.."
BASE_URL="${BASE_URL:-http://127.0.0.1:3210}"
ADMIN_USER="pmadmin$(date +%s)"
ADMIN_PASS="AdminPm_$(date +%s)"

resp=$(curl -sf -X POST "$BASE_URL/api/mutation" -H 'Content-Type: application/json' \
  -d "{\"path\":\"auth:signUpWithUsernamePassword\",\"args\":{\"username\":\"$ADMIN_USER\",\"password\":\"$ADMIN_PASS\"},\"format\":\"json\"}")
user_id=$(printf '%s' "$resp" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).value.tokens.userId))')

cmd=(npx convex run admin:makeAdmin "{\"userId\":\"$user_id\"}")
if [ -n "${LOCK:-}" ]; then flock "$LOCK" "${cmd[@]}"; else "${cmd[@]}"; fi

postman collection run postman/StudySpots.postman_collection.json \
  -e postman/local.postman_environment.json \
  --env-var "baseUrl=$BASE_URL" \
  --env-var "adminUsername=$ADMIN_USER" --env-var "adminPassword=$ADMIN_PASS" "$@"

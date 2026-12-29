#!/usr/bin/env bash
# Regenerate docs/screenshots: creates a demo service and admin through the real
# forms, captures every screen, deletes the service, captures the empty result.
# Usage: bash scripts/shots.sh [base-url]
set -euo pipefail
BASE="${1:-http://localhost:3300}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/docs/screenshots"
CHROME="${CHROME:-google-chrome}"
JAR="$(mktemp)"
mkdir -p "$OUT"

shot() { # name width height url
  local prof; prof="$(mktemp -d)"
  "$CHROME" --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
    --force-device-scale-factor=1 --virtual-time-budget=5000 \
    --user-data-dir="$prof" --window-size="$2,$3" \
    --screenshot="$OUT/$1.png" "$4" >/dev/null 2>&1
  rm -rf "$prof"
  echo "saved $1.png"
}
admin() { echo "$BASE/login/demo/admin?next=$1"; }
q() { python3 -c "import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1]))" "$1"; }

curl -s -c "$JAR" -o /dev/null -d 'email=admin@sheghl.app&password=admin1234' "$BASE/login"
curl -s -b "$JAR" -o /dev/null \
  --data-urlencode 'title=تدريب فريق مبيعات' --data-urlencode 'title_en=Sales team training' \
  -d 'category_id=5&provider_id=2&price_from=2600&delivery_days=6' "$BASE/app/services"
curl -s -b "$JAR" -o /dev/null \
  --data-urlencode 'name=يارا منير' --data-urlencode 'name_en=Yara Moneer' \
  -d 'email=yara@sheghl.app&password=yara12345&role=admin&phone=0100 111 2233' "$BASE/app/team"

SERVICE_ID="$(node -e "const{DatabaseSync}=require('node:sqlite');const d=new DatabaseSync('$ROOT/data/sheghl.db');const r=d.prepare(\"select max(id) as id from services\").get();console.log(r.id)")"

shot 01-landing-ar 1280 1320 "$BASE/"
shot 02-landing-en 1280 1320 "$BASE/?lang=en"
shot 03-login-ar 1280 900 "$BASE/login"
shot 04-login-en 1280 900 "$BASE/login?lang=en"
shot 05-dashboard-ar 1280 1050 "$(admin /app)"
shot 06-dashboard-en 1280 1050 "$(admin '/app?lang=en')"
shot 07-services-ar 1280 1000 "$(admin /app/services)"
shot 08-services-en 1280 1000 "$(admin '/app/services?lang=en')"
shot 09-service-form-ar 1280 1000 "$(admin /app/services/new)"
shot 10-service-created-ar 1280 1000 "$(admin "/app/services?q=$(q تدريب)")"
shot 11-delete-confirm-ar 1280 760 "$(admin /app/services/$SERVICE_ID/delete)"
curl -s -b "$JAR" -X POST -o /dev/null "$BASE/app/services/$SERVICE_ID/delete"
shot 12-service-deleted-ar 1280 1000 "$(admin "/app/services?q=$(q تدريب)")"
shot 13-team-ar 1280 820 "$(admin /app/team)"
shot 14-team-en 1280 820 "$(admin '/app/team?lang=en')"
shot 15-projects-ar 1280 900 "$(admin /app/projects)"
shot 16-workspace-ar 1280 900 "$(admin /app/workspace)"
shot 17-payments-ar 1280 900 "$(admin /app/payments)"
shot 18-phone-provider 900 900 "$BASE/m/provider"
shot 19-phone-client 900 900 "$BASE/m/client"
shot 20-w390-landing 390 900 "$BASE/"
shot 21-w390-dashboard 390 900 "$(admin /app)"
shot 22-w390-table 390 900 "$(admin /app/services)"
shot 23-w390-login 390 900 "$BASE/login"
shot 24-w768-dashboard 768 900 "$(admin /app)"
shot 25-w1920-dashboard 1920 1080 "$(admin /app)"
rm -f "$JAR"

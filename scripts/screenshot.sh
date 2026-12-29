#!/usr/bin/env bash
# Capture the docs screenshots with headless Chrome.
# Usage: ./scripts/screenshot.sh [base-url]
set -euo pipefail
BASE="${1:-http://localhost:3300}"
OUT="$(cd "$(dirname "$0")/.." && pwd)/docs/screenshots"
PROFILE="$(mktemp -d)"
CHROME="${CHROME:-google-chrome}"
mkdir -p "$OUT"

warm() { # role
  "$CHROME" --headless=new --disable-gpu --no-sandbox --user-data-dir="$PROFILE" \
    --window-size=900,700 --virtual-time-budget=3000 --screenshot=/tmp/_warm.png \
    "$BASE/login/demo/$1" 2>/dev/null
}

shot() { # name width height url
  "$CHROME" --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
    --force-device-scale-factor=1 --virtual-time-budget=9000 \
    --user-data-dir="$PROFILE" --window-size="$2,$3" \
    --screenshot="$OUT/$1.png" "$4" 2>/dev/null
  echo "saved $OUT/$1.png"
}

shot 01-landing 1440 1180 "$BASE/"
shot 02-login 1440 980 "$BASE/login"
warm admin
shot 03-dashboard 1440 1000 "$BASE/app"
shot 04-services 1440 1200 "$BASE/app/services"
shot 05-service 1440 1100 "$BASE/app/service/1"
shot 06-projects 1440 1100 "$BASE/app/projects"
shot 07-offers 1440 1000 "$BASE/app/offers"
shot 08-workspace 1440 1000 "$BASE/app/workspace"
shot 09-chat 1440 1000 "$BASE/app/chat"
shot 10-payments 1440 1000 "$BASE/app/payments"
shot 11-wallet 1440 1000 "$BASE/app/wallet"
shot 12-reviews 1440 1100 "$BASE/app/reviews"
shot 13-disputes 1440 1000 "$BASE/app/disputes"
shot 14-admin 1440 1100 "$BASE/app/admin"
shot 15-mobile-provider 460 900 "$BASE/m/provider"
shot 16-mobile-client 460 900 "$BASE/m/customer"
shot 20-w360 360 900 "$BASE/"
shot 21-w390 390 900 "$BASE/"
shot 22-w768 768 1000 "$BASE/"
shot 23-w1024 1024 1000 "$BASE/"
shot 24-w1920 1920 1000 "$BASE/"

rm -rf "$PROFILE"

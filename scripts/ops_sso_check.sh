#!/usr/bin/env bash
set -euo pipefail

# AX-ERP Keycloak SSO Health & Regression Check (:5184 + ax-platform-web)
KC_URL="${KC_URL:-http://127.0.0.1:8081}"
REALM="${REALM:-ax-enterprise}"
CLIENT_ID="${CLIENT_ID:-ax-platform-web}"
WEB_URL="${WEB_URL:-http://127.0.0.1:5184}"
KC_CONTAINER="${KC_CONTAINER:-ax-keycloak}"

echo "=== AX-ERP SSO CHECK ($(date -Iseconds)) ==="

DISC_CODE="$(curl -s -o /tmp/kc_disc_$$.json -w '%{http_code}' "${KC_URL}/realms/${REALM}/.well-known/openid-configuration" || echo 000)"
echo "DISCOVERY -> HTTP ${DISC_CODE}"
if [[ "${DISC_CODE}" != "200" ]]; then
  rm -f "/tmp/kc_disc_$$.json"
  echo "SSO CHECK: FAILED (discovery)" >&2
  exit 1
fi
rm -f "/tmp/kc_disc_$$.json"

CLIENT_JSON="$(docker exec "${KC_CONTAINER}" sh -lc "/opt/keycloak/bin/kcadm.sh config credentials --server http://127.0.0.1:8080 --realm master --user admin --password admin >/dev/null 2>&1 || true; /opt/keycloak/bin/kcadm.sh get clients -r ${REALM} -q clientId=${CLIENT_ID}" 2>/dev/null)"

python3 - "${CLIENT_JSON}" "${WEB_URL}" <<'PY'
import json, sys
data = json.loads(sys.argv[1])
web_url = sys.argv[2].rstrip("/")
assert data, "Client not found"
c = data[0]
assert c.get("enabled") is True, "Client disabled"
assert c.get("directAccessGrantsEnabled") is False, "directAccessGrantsEnabled must be false"
redirects = c.get("redirectUris", [])
origins = c.get("webOrigins", [])
assert f"{web_url}/*" in redirects, f"Missing redirectUri: {web_url}/* in {redirects}"
assert web_url in origins, f"Missing webOrigin: {web_url} in {origins}"
print(f"CLIENT OK: {c['clientId']} directAccessGrantsEnabled=false redirectUris={len(redirects)} webOrigins={len(origins)}")
PY

ENC_REDIRECT="$(python3 -c "import urllib.parse, sys; print(urllib.parse.quote(sys.argv[1], safe=''))" "${WEB_URL}/")"
AUTH_CODE="$(curl -s -o /dev/null -w '%{http_code}' "${KC_URL}/realms/${REALM}/protocol/openid-connect/auth?client_id=${CLIENT_ID}&response_type=code&scope=openid&redirect_uri=${ENC_REDIRECT}&code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM&code_challenge_method=S256" || echo 000)"
echo "PKCE AUTH -> HTTP ${AUTH_CODE}"
if [[ "${AUTH_CODE}" != "200" ]]; then
  echo "SSO CHECK: FAILED (auth endpoint)" >&2
  exit 1
fi

echo "SSO CHECK: OK"

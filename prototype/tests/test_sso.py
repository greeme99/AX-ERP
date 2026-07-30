# Keycloak userinfo 검증 기반 ERP SSO 세션 교환을 검증한다.
from app import main


class _UserInfoResponse:
    def __init__(self, status_code, payload):
        self.status_code = status_code
        self._payload = payload

    def json(self):
        return self._payload


def test_sso_exchanges_verified_keycloak_user(client, monkeypatch):
    monkeypatch.setattr(main.httpx, "get", lambda *args, **kwargs: _UserInfoResponse(200, {"email": "admin@standard-erp.local"}))
    response = client.post("/api/auth/sso", headers={"Authorization": "Bearer keycloak-access-token"})
    assert response.status_code == 200
    assert response.json()["user"]["email"] == "admin@standard-erp.local"


def test_sso_rejects_invalid_keycloak_token(client, monkeypatch):
    monkeypatch.setattr(main.httpx, "get", lambda *args, **kwargs: _UserInfoResponse(401, {}))
    response = client.post("/api/auth/sso", headers={"Authorization": "Bearer invalid"})
    assert response.status_code == 401

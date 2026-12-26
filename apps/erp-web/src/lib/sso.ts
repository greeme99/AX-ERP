// Keycloak OIDC Authorization Code + PKCE (S256) 유틸리티
const KC_ISSUER =
  process.env.NEXT_PUBLIC_KEYCLOAK_ISSUER ??
  "http://127.0.0.1:8081/realms/ax-enterprise";
const KC_CLIENT_ID = process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID ?? "ax-platform-web";
const TOKEN_KEY = "ax_erp_jwt";
const REFRESH_KEY = "ax_erp_refresh_token";
const VERIFIER_KEY = "ax_erp_pkce_verifier";

function b64url(bytes: Uint8Array): string {
  let str = "";
  for (const b of bytes) str += String.fromCharCode(b);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function getStoredToken(): string {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem(TOKEN_KEY) ?? "";
}

export function setStoredToken(token: string, refreshToken?: string): void {
  if (typeof window === "undefined") return;
  if (token) {
    sessionStorage.setItem(TOKEN_KEY, token);
    if (refreshToken) sessionStorage.setItem(REFRESH_KEY, refreshToken);
  } else {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_KEY);
  }
}

export async function refreshAccessToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const rt = sessionStorage.getItem(REFRESH_KEY);
  if (!rt) return null;
  const res = await fetch(`${KC_ISSUER}/protocol/openid-connect/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: KC_CLIENT_ID,
      refresh_token: rt,
    }),
  });
  if (!res.ok) {
    setStoredToken("");
    return null;
  }
  const data = (await res.json()) as { access_token?: string; refresh_token?: string };
  if (data.access_token) {
    setStoredToken(data.access_token, data.refresh_token);
    return data.access_token;
  }
  return null;
}

export async function startPkceLogin(): Promise<void> {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier),
  );
  const challenge = b64url(new Uint8Array(digest));
  sessionStorage.setItem(VERIFIER_KEY, verifier);
  const redirectUri = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams({
    client_id: KC_CLIENT_ID,
    response_type: "code",
    scope: "openid",
    redirect_uri: redirectUri,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });
  window.location.href = `${KC_ISSUER}/protocol/openid-connect/auth?${params}`;
}

export async function consumePkceCallback(): Promise<string | null> {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  const verifier = sessionStorage.getItem(VERIFIER_KEY);
  if (!code || !verifier) return null;

  const redirectUri = `${window.location.origin}${window.location.pathname}`;
  const res = await fetch(`${KC_ISSUER}/protocol/openid-connect/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: KC_CLIENT_ID,
      code,
      redirect_uri: redirectUri,
      code_verifier: verifier,
    }),
  });
  if (!res.ok) throw new Error(`SSO token exchange failed (HTTP ${res.status})`);
  const data = (await res.json()) as { access_token?: string; refresh_token?: string };
  sessionStorage.removeItem(VERIFIER_KEY);
  window.history.replaceState({}, document.title, window.location.pathname);
  if (data.access_token) {
    setStoredToken(data.access_token, data.refresh_token);
    return data.access_token;
  }
  return null;
}

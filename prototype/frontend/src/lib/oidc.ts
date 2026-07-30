// ERP 웹에서 Keycloak Authorization Code + PKCE 콜백을 처리한다.
const issuer = import.meta.env.VITE_OIDC_ISSUER ?? 'http://localhost:8081/realms/ax-enterprise'
const clientId = 'ax-erp-web'
const pendingKey = 'ax.erp.oidc.pending'

export class OidcError extends Error {}

function encodeBase64Url(bytes: Uint8Array) {
  let value = ''
  bytes.forEach((byte) => { value += String.fromCharCode(byte) })
  return btoa(value).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

function randomValue() {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return encodeBase64Url(bytes)
}

async function createChallenge(verifier: string) {
  const bytes = new TextEncoder().encode(verifier)
  return encodeBase64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)))
}

function callbackUrl() {
  const url = new URL(window.location.href)
  for (const key of ['code', 'state', 'session_state', 'iss', 'error', 'error_description']) url.searchParams.delete(key)
  return url.toString()
}

function clearCallbackParameters() {
  const url = new URL(callbackUrl())
  window.history.replaceState({}, document.title, `${url.pathname}${url.search}${url.hash}`)
}

export function hasSsoError() {
  return new URLSearchParams(window.location.search).get('error') === 'login_required'
}

export async function startSilentSsoLogin() {
  const verifier = randomValue()
  const state = randomValue()
  sessionStorage.setItem(pendingKey, JSON.stringify({ verifier, state }))
  const authorize = new URL(`${issuer}/protocol/openid-connect/auth`)
  authorize.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUrl(),
    response_type: 'code',
    scope: 'ax-claims',
    code_challenge: await createChallenge(verifier),
    code_challenge_method: 'S256',
    state,
    prompt: 'none',
  }).toString()
  window.location.assign(authorize.toString())
}

export async function consumeSsoCallback() {
  const params = new URLSearchParams(window.location.search)
  const code = params.get('code')
  if (!code) return null
  const pending = JSON.parse(sessionStorage.getItem(pendingKey) || 'null')
  if (!pending || pending.state !== params.get('state')) throw new OidcError('SSO 로그인 상태를 확인할 수 없습니다')
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: clientId,
    redirect_uri: callbackUrl(),
    code,
    code_verifier: pending.verifier,
  })
  const response = await fetch(`${issuer}/protocol/openid-connect/token`, { method: 'POST', body })
  sessionStorage.removeItem(pendingKey)
  if (!response.ok) throw new OidcError('SSO 토큰을 발급하지 못했습니다')
  const token = await response.json() as { access_token?: string }
  if (!token.access_token) throw new OidcError('SSO access token이 없습니다')
  clearCallbackParameters()
  return token.access_token
}

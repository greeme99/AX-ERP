import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  apiGet,
  apiPost,
  clearTokens,
  exchangeSsoToken,
  getAccessToken,
  getRefreshToken,
  registerForceLogout,
  setTokens,
} from './api'
import type { User } from './types'
import {
  clearSsoAttempt,
  consumeSsoCallback,
  hasSsoError,
  isSessionMissingError,
  OidcError,
  ssoErrorMessage,
  startInteractiveSsoLogin,
  startSilentSsoLogin,
} from './oidc'

interface AuthContextValue {
  user: User | null
  loading: boolean
  ssoError: string | null
  logout: () => Promise<void>
  hasRole: (...roles: string[]) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [ssoError, setSsoError] = useState<string | null>(null)
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    registerForceLogout(() => setUser(null))

    async function restoreSession() {
      let redirecting = false
      try {
        if (getAccessToken()) {
          const me = await apiGet<User>('/api/auth/me')
          setUser(me)
          return
        }
        const oidcAccessToken = await consumeSsoCallback()
        if (oidcAccessToken) {
          const session = await exchangeSsoToken(oidcAccessToken)
          setTokens(session)
          setUser(session.user)
          return
        }
        if (hasSsoError()) {
          // Keycloak 세션만 없는 경우라면 안내로 끝내지 않고 곧바로 로그인 화면으로 보낸다.
          // ERP에서 바로 SSO 로그인이 되어야 한다는 요구사항(2026-07-31).
          if (isSessionMissingError()) {
            redirecting = true
            await startInteractiveSsoLogin()
            return
          }
          setSsoError(ssoErrorMessage() ?? 'SSO 로그인에 실패했습니다')
          return
        }
        redirecting = true
        await startSilentSsoLogin()
      } catch (error) {
        redirecting = false
        setUser(null)
        // silent 시도가 이미 소진된 경우에도 대화형 로그인으로 한 번 더 진행한다.
        if (error instanceof OidcError && !hasSsoError()) {
          try {
            redirecting = true
            await startInteractiveSsoLogin()
            return
          } catch (interactiveError) {
            redirecting = false
            setSsoError(interactiveError instanceof Error ? interactiveError.message : 'SSO 로그인에 실패했습니다')
            return
          }
        }
        setSsoError(error instanceof Error ? error.message : 'SSO 로그인에 실패했습니다')
      } finally {
        if (!redirecting) setLoading(false)
      }
    }
    restoreSession()
  }, [])

  async function logout() {
    const refreshToken = getRefreshToken()
    try {
      if (refreshToken) {
        await apiPost('/api/auth/logout', { refresh_token: refreshToken })
      }
    } catch {
      // 서버 호출이 실패해도 로컬 세션은 반드시 정리한다.
    }
    clearTokens()
    // 가드를 풀어두지 않으면 로그아웃 후 재진입 시 SSO 재시도가 막힌다.
    clearSsoAttempt()
    setUser(null)
  }

  function hasRole(...roles: string[]) {
    return !!user && user.roles.some((r) => roles.includes(r))
  }

  return (
    <AuthContext.Provider value={{ user, loading, ssoError, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth는 AuthProvider 내부에서만 사용할 수 있습니다')
  return ctx
}

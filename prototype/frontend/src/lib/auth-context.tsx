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
import { consumeSsoCallback, hasSsoError, startSilentSsoLogin } from './oidc'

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
          setSsoError('All-in-One에서 먼저 로그인한 뒤 다시 접속하세요')
          return
        }
        await startSilentSsoLogin()
      } catch (error) {
        setUser(null)
        setSsoError(error instanceof Error ? error.message : 'SSO 로그인에 실패했습니다')
      } finally {
        setLoading(false)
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

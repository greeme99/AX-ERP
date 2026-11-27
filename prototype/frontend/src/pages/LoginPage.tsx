import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/lib/auth-context'
import { clearSsoAttempt, startInteractiveSsoLogin } from '@/lib/oidc'

export default function LoginPage() {
  const { user, loading, ssoError } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />
  }

  // 포털을 거치지 않고 여기서 바로 Keycloak 로그인으로 진입한다 (2026-07-31 요구사항).
  async function signIn() {
    setBusy(true)
    setError(null)
    try {
      clearSsoAttempt()
      await startInteractiveSsoLogin()
    } catch (e) {
      setBusy(false)
      setError(e instanceof Error ? e.message : 'SSO 로그인에 실패했습니다')
    }
  }

  const message = error ?? ssoError

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas">
      <section className="w-full max-w-sm rounded-card border border-border-default bg-card p-8 shadow-sm">
        <div className="mb-1 flex items-center gap-2">
          <span className="text-lg font-semibold text-brand">AX ERP</span>
        </div>
        <p className="mb-6 text-xs text-text-secondary">AX Platform Single Sign-On으로 계정을 확인합니다.</p>
        {message
          ? <p className="mb-4 text-xs text-danger">{message}</p>
          : <p className="mb-4 text-xs text-text-secondary">SSO 세션을 연결하는 중입니다.</p>}
        <button
          type="button"
          onClick={signIn}
          disabled={busy}
          className="block w-full rounded-md bg-brand px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
        >
          {busy ? 'SSO 로그인 중…' : 'AX Platform SSO 로그인'}
        </button>
        <a
          href="http://localhost:3010/"
          className="mt-3 block text-center text-[11px] text-text-secondary underline"
        >
          All-in-One 포털로 이동
        </a>
      </section>
    </div>
  )
}

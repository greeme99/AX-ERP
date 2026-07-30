import { useAuth } from '@/lib/auth-context'

export default function LoginPage() {
  const { ssoError } = useAuth()

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas">
      <section className="w-full max-w-sm rounded-card border border-border-default bg-card p-8 shadow-sm">
        <div className="mb-1 flex items-center gap-2">
          <span className="text-lg font-semibold text-brand">AX ERP</span>
        </div>
        <p className="mb-6 text-xs text-text-secondary">AX Platform Single Sign-On으로 계정을 확인하고 있습니다.</p>
        {ssoError ? <p className="mb-4 text-xs text-danger">{ssoError}</p> : <p className="mb-4 text-xs text-text-secondary">SSO 세션을 연결하는 중입니다.</p>}
        <a href="http://localhost:3010/" className="block w-full rounded-md bg-brand px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-brand-hover">All-in-One 로그인으로 이동</a>
      </section>
    </div>
  )
}

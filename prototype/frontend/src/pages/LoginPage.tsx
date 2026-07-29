import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/lib/auth-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ApiError } from '@/lib/api'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('greeme99@gmail.com')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(email, password)
      navigate('/dashboard')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : '로그인 실패 (서버 응답 오류)')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas">
      <form onSubmit={onSubmit} className="w-full max-w-sm rounded-card border border-border-default bg-card p-8 shadow-sm">
        <div className="mb-1 flex items-center gap-2">
          <span className="text-lg font-semibold text-brand">AX ERP</span>
        </div>
        <p className="mb-6 text-xs text-text-secondary">AX Platform 통합 계정으로 접속하세요.</p>

        <label className="mb-1 block text-xs text-text-secondary">이메일</label>
        <Input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="이메일을 입력하세요"
          required
          className="mb-3"
        />
        <label className="mb-1 block text-xs text-text-secondary">비밀번호</label>
        <div className="relative mb-4">
          <Input
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="비밀번호를 입력하세요"
            required
            className="pr-16"
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 px-3 text-xs font-medium text-brand hover:text-brand-hover"
          >
            {showPassword ? '숨기기' : '보기'}
          </button>
        </div>
        {error && <p className="mb-3 text-xs text-danger">{error}</p>}
        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? '로그인 중...' : '로그인'}
        </Button>
      </form>
    </div>
  )
}

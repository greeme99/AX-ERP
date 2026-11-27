// Cleanroom 더존/UNIERP 스타일 MDI 열린 화면 탭 바 (새로고침·다른 탭 닫기·전체 닫기 지원)
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { X, Layers, RefreshCw } from 'lucide-react'
import { findMenuContext } from '@/lib/erpMenu'
import { cn } from '@/lib/utils'

interface MdiTab {
  path: string
  label: string
  tcode?: string
}

const MDI_STORAGE_KEY = 'erp_mdi_tabs_v1'

function loadTabs(): MdiTab[] {
  try {
    const raw = localStorage.getItem(MDI_STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as MdiTab[]) : []
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : [{ path: '/dashboard', label: '경영 대시보드', tcode: 'DB-01' }]
  } catch {
    return [{ path: '/dashboard', label: '경영 대시보드', tcode: 'DB-01' }]
  }
}

export function MdiTabBar() {
  const location = useLocation()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const fullPath = `${location.pathname}${location.search}`
  const [tabs, setTabs] = useState<MdiTab[]>(loadTabs)

  useEffect(() => {
    const ctx = findMenuContext(fullPath)
    if (!ctx) return
    setTabs((prev) => {
      if (prev.some((t) => t.path === fullPath)) return prev
      const next = [...prev, { path: fullPath, label: ctx.item.label, tcode: ctx.item.tcode }].slice(-5)
      localStorage.setItem(MDI_STORAGE_KEY, JSON.stringify(next))
      return next
    })
  }, [fullPath])

  function save(next: MdiTab[]) {
    localStorage.setItem(MDI_STORAGE_KEY, JSON.stringify(next))
    setTabs(next)
  }

  function closeTab(path: string) {
    const idx = tabs.findIndex((t) => t.path === path)
    const next = tabs.filter((t) => t.path !== path)
    if (next.length === 0) {
      const home = [{ path: '/dashboard', label: '경영 대시보드', tcode: 'DB-01' }]
      save(home)
      navigate('/dashboard')
      return
    }
    save(next)
    if (path === fullPath) {
      const fallback = next[Math.max(0, idx - 1)]
      navigate(fallback.path)
    }
  }

  function closeOthers() {
    const current = tabs.find((t) => t.path === fullPath)
    if (!current) return
    save([current])
  }

  function closeAll() {
    const home = [{ path: '/dashboard', label: '경영 대시보드', tcode: 'DB-01' }]
    save(home)
    navigate('/dashboard')
  }

  return (
    <div className="flex items-center justify-between gap-2 border-b border-border-default bg-[#f5f7fb] px-3 py-1.5">
      <div className="flex flex-1 items-center gap-1 overflow-x-auto">
        {tabs.map((tab) => {
          const active = tab.path === fullPath
          return (
            <div
              key={tab.path}
              className={cn(
                'group flex shrink-0 items-center gap-1.5 rounded-t border px-2.5 py-1 text-xs transition-colors',
                active
                  ? 'border-border-default border-b-card bg-card font-semibold text-brand shadow-xs'
                  : 'border-transparent bg-transparent text-text-secondary hover:bg-card/60 hover:text-text-primary',
              )}
            >
              <button
                type="button"
                onClick={() => navigate(tab.path)}
                className="flex items-center gap-1.5 whitespace-nowrap"
              >
                {tab.tcode && (
                  <span className="rounded bg-brand-soft px-1 py-0.5 font-mono text-[10px] text-brand">
                    {tab.tcode}
                  </span>
                )}
                <span>{tab.label}</span>
              </button>
              {tabs.length > 1 && (
                <button
                  type="button"
                  title="탭 닫기"
                  onClick={() => closeTab(tab.path)}
                  className="rounded p-0.5 text-text-secondary hover:bg-danger/10 hover:text-danger"
                >
                  <X size={11} />
                </button>
              )}
            </div>
          )
        })}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => qc.invalidateQueries()}
          title="현재 화면 데이터 새로고침"
          className="flex items-center gap-1 rounded px-2 py-1 text-[11px] text-text-secondary hover:bg-card hover:text-text-primary"
        >
          <RefreshCw size={11} />
          새로고침
        </button>
        {tabs.length > 1 && (
          <>
            <button
              type="button"
              onClick={closeOthers}
              title="현재 탭만 남기고 닫기"
              className="rounded px-2 py-1 text-[11px] text-text-secondary hover:bg-card hover:text-text-primary"
            >
              다른 탭 닫기
            </button>
            <button
              type="button"
              onClick={closeAll}
              title="모든 탭 닫기"
              className="flex items-center gap-1 rounded px-2 py-1 text-[11px] text-text-secondary hover:bg-card hover:text-text-primary"
            >
              <Layers size={11} />
              전체 닫기
            </button>
          </>
        )}
      </div>
    </div>
  )
}

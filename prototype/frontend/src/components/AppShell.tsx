// Cleanroom 더존비즈온/비젠트로 UNIERP 스타일 AppShell (대분류 모듈바 + 2단 아코디언 트리 + 즐겨찾기/최근메뉴 + MDI 탭바)
import { useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  PanelLeftClose,
  PanelLeftOpen,
  Star,
  Clock,
  ChevronDown,
  ChevronRight,
  Search,
  Home,
} from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { apiGet } from '@/lib/api'
import { cn } from '@/lib/utils'
import { SessionsDialog } from '@/components/SessionsDialog'
import { searchTCodes, type TCodeItem } from '@/lib/tcode'
import { ALL_ERP_MENU_ITEMS, ERP_MODULES, findMenuContext } from '@/lib/erpMenu'

const SIDEBAR_COLLAPSED_KEY = 'erp_sidebar_collapsed'
const FAV_KEY = 'erp_fav_menus_v1'
const RECENT_KEY = 'erp_recent_menus_v1'

const ROLE_COLOR: Record<string, string> = {
  관리자: 'bg-role-admin/10 text-role-admin',
  영업담당: 'bg-role-sales/10 text-role-sales',
  구매담당: 'bg-role-purchase/10 text-role-purchase',
  생산담당: 'bg-role-production/10 text-role-production',
}

function loadIdList(key: string): string[] {
  try {
    const raw = localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default function AppShell() {
  const { user, hasRole, logout } = useAuth()
  const navigate = useNavigate()
  // 전 모듈 공통 셸(ax-common.js)이 사용자 메뉴·로그아웃에 사용하는 훅이다.
  useEffect(() => {
    const w = window as unknown as Record<string, unknown>
    w.AX_USER = user ? { name: user.name, email: (user as { email?: string }).email } : null
    w.AX_LOGOUT = async () => { await logout() }
  }, [user, logout])
  const location = useLocation()
  const fullPath = `${location.pathname}${location.search}`

  const [collapsed, setCollapsed] = useState(() => {
    const ck = document.cookie.split('; ').find((c) => c.startsWith('ax_sidebar='))
    if (ck) return decodeURIComponent(ck.slice('ax_sidebar='.length)) === '1'
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1'
  })
  const kpiQuery = useQuery({
    queryKey: ['shell-kpi'],
    queryFn: () => apiGet<{ pending_approvals?: number; low_stock_count?: number }>('/api/dashboard/kpi'),
    enabled: !!user,
    refetchInterval: 60000,
  })
  useEffect(() => {
    const w = window as unknown as {
      AX_NOTIFICATIONS?: Array<{ id: string; kind: string; tag: string; title: string; desc: string; time: string; url?: string }>
      AXCommon?: { refreshNotifications?: () => void }
    }
    const pending = kpiQuery.data?.pending_approvals ?? 0
    const lowStock = kpiQuery.data?.low_stock_count ?? 0
    w.AX_NOTIFICATIONS = [
      {
        id: 'erp-pending-approvals',
        kind: 'alarm',
        tag: '결재',
        title: `전자결재 대기 ${pending}건`,
        desc: 'ERP 결재함에서 승인 대기 문서를 확인하세요.',
        time: '실시간',
        url: '/approvals',
      },
      {
        id: 'erp-low-stock',
        kind: 'alarm',
        tag: lowStock > 0 ? '긴급' : '재고',
        title: `안전재고 미달 ${lowStock}건`,
        desc: '자재·안전재고 현황을 점검하세요.',
        time: '실시간',
        url: '/inventory',
      },
      {
        id: 'erp-closing-checklist',
        kind: 'alarm',
        tag: '회계',
        title: '월말 결산 체크리스트 확인',
        desc: '회계기수 마감 전 전표·원가 정합성을 확인하세요.',
        time: '오늘',
        url: '/finance?tab=closing',
      },
    ]
    w.AXCommon?.refreshNotifications?.()
  }, [kpiQuery.data])
  const [tcodeQuery, setTcodeQuery] = useState('')
  const [tcodeOpen, setTcodeOpen] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const tcodeResults = useMemo(() => searchTCodes(tcodeQuery), [tcodeQuery])

  const visibleModules = useMemo(
    () => ERP_MODULES.filter((m) => !m.roles || hasRole(...m.roles, '관리자')),
    [hasRole],
  )
  const activeCtx = useMemo(() => findMenuContext(fullPath), [fullPath])
  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    () => activeCtx?.module.id ?? 'common',
  )
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({})
  const [favIds, setFavIds] = useState<string[]>(() => loadIdList(FAV_KEY))
  const [recentIds, setRecentIds] = useState<string[]>(() => loadIdList(RECENT_KEY))

  useEffect(() => {
    if (activeCtx) {
      setSelectedModuleId(activeCtx.module.id)
      setOpenGroups((prev) => ({ ...prev, [activeCtx.group.id]: true }))
      setRecentIds((prev) => {
        const next = [activeCtx.item.id, ...prev.filter((id) => id !== activeCtx.item.id)].slice(0, 5)
        localStorage.setItem(RECENT_KEY, JSON.stringify(next))
        return next
      })
    }
  }, [activeCtx])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
        setTcodeOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const onSidebarChange = (ev: Event) => {
      const detail = (ev as CustomEvent<{ collapsed?: boolean }>).detail
      if (typeof detail?.collapsed === 'boolean') setCollapsed(detail.collapsed)
    }
    window.addEventListener('ax-sidebar-change', onSidebarChange)
    return () => window.removeEventListener('ax-sidebar-change', onSidebarChange)
  }, [])

  function toggleCollapsed() {
    const next = !collapsed
    setCollapsed(next)
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? '1' : '0')
    document.cookie = `ax_sidebar=${next ? '1' : '0'}; path=/; max-age=31536000; SameSite=Lax`
    ;(window as unknown as { AXCommon?: { setSidebarCollapsed?: (c: boolean) => void } }).AXCommon?.setSidebarCollapsed?.(next)
  }

  function toggleFavorite(id: string) {
    setFavIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      localStorage.setItem(FAV_KEY, JSON.stringify(next))
      return next
    })
  }

  function jumpToTCode(item: TCodeItem) {
    navigate(item.path)
    setTcodeQuery('')
    setTcodeOpen(false)
  }

  const currentModule =
    visibleModules.find((m) => m.id === selectedModuleId) ?? visibleModules[0]
  const favItems = ALL_ERP_MENU_ITEMS.filter((i) => favIds.includes(i.id))
  const recentItems = recentIds
    .map((id) => ALL_ERP_MENU_ITEMS.find((i) => i.id === id))
    .filter((i): i is NonNullable<typeof i> => Boolean(i))

  return (
    <div className="min-h-screen bg-canvas">
      {/* 1단: 플랫폼 헤더 + T-Code 퀵점프 */}
      <header
        data-ax-current-menu={activeCtx?.item.label ?? currentModule?.label ?? '경영 대시보드'}
        className="flex min-h-[60px] items-center justify-between gap-4 bg-[#111b3d] px-[22px] text-white"
      >
        <div className="flex items-center gap-2.5 text-[1.25rem] font-bold tracking-[-0.02em]">
          <strong className="text-white">AX-ERP</strong>
          <span className="rounded-[4px] bg-[#1976d2] px-2 py-1 text-[0.75rem] font-bold tracking-[0.04em] text-white">
            ERP HQ
          </span>
        </div>
        <div data-ax-tools className="flex items-center gap-4 text-[0.875rem] text-[#c9d3e8]">
          <div className="relative hidden lg:block">
            <div className="flex min-w-[290px] items-center gap-2 rounded-[5px] border border-[#263968] bg-[#182653] px-3.5 py-2 text-[0.875rem] text-[#aebbd6] transition-colors focus-within:border-[#4f8ef7]">
              <span className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded bg-[#1976d2]/25 px-2 py-0.5 text-[11px] font-bold tracking-wide text-[#93c5fd] border border-[#1976d2]/40 select-none">
                T-Code
              </span>
              <Search className="h-3.5 w-3.5 shrink-0 text-[#93c5fd]" />
              <input
                ref={searchInputRef}
                value={tcodeQuery}
                onFocus={() => setTcodeOpen(true)}
                onBlur={() => setTimeout(() => setTcodeOpen(false), 160)}
                onChange={(e) => {
                  setTcodeQuery(e.target.value)
                  setTcodeOpen(true)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && tcodeResults.length > 0) {
                    e.preventDefault()
                    jumpToTCode(tcodeResults[0])
                  } else if (e.key === 'Escape') {
                    setTcodeOpen(false)
                  }
                }}
                placeholder="VA01, ME21N, FB50, VF03 또는 메뉴 검색"
                className="w-full bg-transparent text-xs text-white placeholder-[#aebbd6] font-medium outline-none"
              />
              <kbd className="hidden xl:inline-flex shrink-0 items-center rounded border border-[#263968] bg-[#111b3d] px-1.5 py-0.5 text-[10px] font-bold text-[#aebbd6]">
                Ctrl+K
              </kbd>
            </div>
            {tcodeOpen && tcodeResults.length > 0 && (
              <div className="absolute right-0 top-full z-50 mt-1.5 max-h-84 w-[420px] overflow-hidden rounded-xl border border-slate-300 bg-white shadow-[0_16px_36px_rgba(0,0,0,0.28)] ring-1 ring-black/5">
                {/* 헤더 바 */}
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3.5 py-2 text-[11px] font-semibold text-slate-700">
                  <span className="flex items-center gap-1.5 text-blue-700 font-bold">
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-600 animate-pulse" />
                    T-Code 빠른 실행 선택창
                  </span>
                  <span className="text-slate-500 font-normal">
                    결과 <strong className="text-blue-700">{tcodeResults.length}</strong>건
                  </span>
                </div>

                {/* 목록: 하얀색 배경에 회색 버튼, 파란색 코드값 */}
                <div className="max-h-72 overflow-y-auto bg-white p-2 space-y-1">
                  {tcodeResults.map((item) => (
                    <button
                      key={`${item.tcode}-${item.name}`}
                      type="button"
                      onMouseDown={() => jumpToTCode(item)}
                      className="group flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-left text-xs text-slate-800 transition-all hover:border-blue-400 hover:bg-slate-200 active:bg-slate-300"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        {/* 파란색 코드값 */}
                        <span className="inline-flex shrink-0 items-center rounded bg-blue-100 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-700 border border-blue-200 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600 transition-colors">
                          {item.sapTcode ?? item.tcode}
                        </span>
                        <span className="truncate font-medium text-slate-800 group-hover:text-slate-950">
                          {item.name}
                        </span>
                      </span>
                      <span className="ml-2 shrink-0 rounded bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 border border-slate-200">
                        {item.module}
                      </span>
                    </button>
                  ))}
                </div>

                {/* 하단 단축키 가이드 바 */}
                <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-3.5 py-1.5 text-[10px] text-slate-500">
                  <span>↵ 키로 즉시 실행</span>
                  <span>ESC로 닫기</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 2단: 표준 대분류 메뉴 탭바 (STD-UI-00) */}
      <nav
        className="mes-nav flex min-h-[52px] items-stretch overflow-x-auto bg-[#1b2a57] px-2 text-[#c4cde0] scrollbar-none"
        aria-label="ERP 대분류 모듈"
      >
        {/* 공통 1: 홈 탭 (STD-UI-05) */}
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          aria-current={location.pathname === '/dashboard' ? 'page' : undefined}
          title="홈"
          className={cn(
            'inline-flex min-w-[66px] items-center justify-center px-3.5 text-[0.9rem] font-bold whitespace-nowrap transition-all duration-180 select-none outline-none cursor-pointer',
            location.pathname === '/dashboard'
              ? 'active bg-[#1976d2] text-white shadow-[0_2px_8px_rgba(25,118,210,0.4)]'
              : 'text-[#c4cde0] hover:bg-[#233770] hover:text-white hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(0,0,0,0.25)] active:translate-y-0',
          )}
        >
          <Home size={16} className="ax-ico shrink-0" />
        </button>

        {/* 공통 2: ☆ MY 탭 */}
        <button
          type="button"
          onClick={() => {
            if (favItems[0]) navigate(favItems[0].to)
            else navigate('/dashboard')
          }}
          title="즐겨찾기 / 마이메뉴"
          className="inline-flex min-w-[66px] items-center justify-center px-3.5 text-[0.9rem] font-bold whitespace-nowrap text-[#c4cde0] transition-all duration-180 select-none outline-none cursor-pointer hover:bg-[#233770] hover:text-white hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(0,0,0,0.25)] active:translate-y-0"
        >
          ☆ MY
        </button>

        {/* 구분선 */}
        <div className="mx-1 h-[18px] w-px self-center shrink-0 bg-white/20" />

        {/* 도메인 모듈 탭 */}
        {visibleModules.map((mod) => {
          const isActive = currentModule?.id === mod.id
          const firstItem = mod.groups[0]?.items[0]
          return (
            <button
              key={mod.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => {
                setSelectedModuleId(mod.id)
                if (firstItem) navigate(firstItem.to)
              }}
              className={cn(
                'inline-flex min-w-[68px] items-center justify-center px-3.5 text-[0.9rem] font-bold whitespace-nowrap transition-all duration-180 select-none outline-none cursor-pointer',
                isActive
                  ? 'active bg-[#1976d2] text-white shadow-[0_2px_8px_rgba(25,118,210,0.4)]'
                  : 'text-[#c4cde0] hover:bg-[#233770] hover:text-white hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(0,0,0,0.25)] active:translate-y-0',
              )}
            >
              {mod.label}
            </button>
          )
        })}
      </nav>

      <div className="flex min-h-[calc(100vh-112px)]">
        {/* 좌측: 즐겨찾기 + 최근 메뉴 + 2단 아코디언 업무 트리 */}
        <aside
          className={cn(
            'shrink-0 overflow-y-auto border-r border-border-default bg-card p-2.5 transition-all duration-200',
            'w-14',
            !collapsed && 'md:w-64',
          )}
        >
          <div
            className={cn(
              '-mx-2.5 -mt-2.5 mb-2.5 flex items-center bg-[#1b2a57] py-[18px] text-white',
              collapsed ? 'justify-center px-0' : 'justify-between px-[15px]',
            )}
          >
            <div className={cn(collapsed ? 'hidden' : 'hidden md:block')}>
              <p className="truncate text-sm font-bold leading-tight">{currentModule?.label ?? 'ERP'}</p>
              <p className="mt-0.5 text-[11px] text-slate-300">
                {currentModule?.groups.length ?? 0}개 업무그룹
              </p>
            </div>
            <button
              type="button"
              data-ax-sidebar-btn
              onClick={toggleCollapsed}
              title={collapsed ? '사이드바 펼치기' : '사이드바 접기'}
              aria-expanded={!collapsed}
              className="hidden h-7 w-7 shrink-0 items-center justify-center rounded text-slate-200 hover:bg-white/10 md:inline-flex"
            >
              {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
            </button>
          </div>

          {!collapsed && (
            <div className="hidden space-y-3 md:block">
              {/* 즐겨찾기 (마이메뉴) */}
              {favItems.length > 0 && (
                <div>
                  <p className="mb-1 flex items-center gap-1 px-2 text-[10px] font-bold uppercase tracking-wider text-amber-600">
                    <Star size={11} className="fill-amber-500 text-amber-500" />
                    즐겨찾기 ({favItems.length})
                  </p>
                  <div className="space-y-0.5">
                    {favItems.map((item) => (
                      <div key={`fav-${item.id}`} className="flex items-center justify-between rounded px-2 py-1 text-xs hover:bg-brand-soft">
                        <NavLink to={item.to} className="flex-1 truncate text-text-primary">
                          {item.label}
                        </NavLink>
                        <button type="button" onClick={() => toggleFavorite(item.id)} title="즐겨찾기 해제">
                          <Star size={11} className="fill-amber-500 text-amber-500" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 최근 사용 메뉴 */}
              {recentItems.length > 0 && (
                <div>
                  <p className="mb-1 flex items-center gap-1 px-2 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                    <Clock size={11} />
                    최근 메뉴
                  </p>
                  <div className="space-y-0.5">
                    {recentItems.map((item) => (
                      <NavLink
                        key={`rec-${item.id}`}
                        to={item.to}
                        className="block truncate rounded px-2 py-1 text-xs text-text-secondary hover:bg-brand-soft hover:text-brand"
                      >
                        {item.label}
                      </NavLink>
                    ))}
                  </div>
                </div>
              )}

              {/* 2단 아코디언 업무 트리 */}
              <div className="space-y-1.5 border-t border-border-default pt-2">
                {currentModule?.groups.map((grp) => {
                  const isOpen = openGroups[grp.id] ?? true
                  return (
                    <div key={grp.id}>
                      <button
                        type="button"
                        onClick={() => setOpenGroups((prev) => ({ ...prev, [grp.id]: !isOpen }))}
                        className="flex w-full items-center justify-between rounded px-2 py-1 text-left text-xs font-semibold text-text-primary hover:bg-canvas"
                      >
                        <span>{grp.label}</span>
                        {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                      </button>
                      {isOpen && (
                        <div className="mt-0.5 space-y-0.5 pl-2">
                          {grp.items.map((item) => {
                            const active = fullPath === item.to
                            const isFav = favIds.includes(item.id)
                            return (
                              <div
                                key={item.id}
                                className={cn(
                                  'group flex items-center justify-between rounded px-2 py-1.5 text-xs transition-colors hover:bg-brand-soft',
                                  active && 'bg-brand-soft font-semibold text-brand',
                                )}
                              >
                                <NavLink to={item.to} className="flex flex-1 items-center gap-1.5 truncate">
                                  {item.tcode && (
                                    <span className="rounded bg-canvas px-1 py-0.5 font-mono text-[10px] text-text-secondary">
                                      {item.tcode}
                                    </span>
                                  )}
                                  <span className="truncate">{item.label}</span>
                                </NavLink>
                                <button
                                  type="button"
                                  onClick={() => toggleFavorite(item.id)}
                                  title={isFav ? '즐겨찾기 해제' : '즐겨찾기 추가'}
                                  className={cn(
                                    'ml-1 shrink-0 opacity-40 hover:opacity-100',
                                    isFav && 'opacity-100',
                                  )}
                                >
                                  <Star
                                    size={11}
                                    className={isFav ? 'fill-amber-500 text-amber-500' : 'text-text-secondary'}
                                  />
                                </button>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </aside>

        {/* 우측: 유틸 바 + MDI 탭 바 + 본문 */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div role="region" aria-label="업무 경로 및 알림" className="flex items-center justify-between gap-3 border-b border-border-default bg-card px-4 py-2 md:px-6">
            <div className="text-xs text-text-secondary">
              {activeCtx
                ? `${activeCtx.module.label} > ${activeCtx.group.label} > ${activeCtx.item.label}`
                : 'AX ERP'}
            </div>
            <div className="flex items-center gap-3">
              <SessionsDialog />
              {user?.roles.map((r) => (
                <span
                  key={r}
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-xs font-medium',
                    ROLE_COLOR[r] ?? 'bg-canvas text-text-secondary',
                  )}
                >
                  {r}
                </span>
              ))}
            </div>
          </div>

          <main className="flex-1 p-4 md:p-6">
            <Outlet />
          </main>

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border-default bg-[#f5f7fb] px-4 py-1.5 text-[11px] text-text-secondary">
            <span>사업장: AX 본사(HQ) · 회계기수: 2026-11 · 권한: {user?.roles.join(', ') || '-'}</span>
            <span>단축키: Ctrl+K (T-Code 퀵점프) · Esc (창 닫기)</span>
          </footer>
        </div>
      </div>
    </div>
  )
}

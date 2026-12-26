// AX-ERP STD-UI-00~09 준수 3단 Shell + 사업부문 7개 탭 전용 List Report / Object Page / Copilot
"use client";

import React, { useEffect, useState } from "react";
import {
  Bell,
  ClipboardList,
  Factory,
  Home,
  LayoutDashboard,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Settings,
  ShieldCheck,
  ShoppingCart,
  User,
  Wallet,
} from "lucide-react";
import { erpFetch } from "@/lib/api";
import { consumePkceCallback, getStoredToken, setStoredToken, startPkceLogin } from "@/lib/sso";
import { ListReport } from "@/components/ListReport";
import { ObjectPage } from "@/components/ObjectPage";

type DomainTab =
  | "dashboard"
  | "sales"
  | "production"
  | "procurement"
  | "quality"
  | "finance"
  | "system";

interface Paged<T> {
  items: T[];
  total: number;
}

const MENU_TABS: { id: DomainTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "dashboard", label: "대시보드", icon: LayoutDashboard },
  { id: "sales", label: "영업·수주", icon: ShoppingCart },
  { id: "production", label: "생산·계획", icon: Factory },
  { id: "procurement", label: "구매·자재", icon: Package },
  { id: "quality", label: "품질·규제", icon: ShieldCheck },
  { id: "finance", label: "재무·원가", icon: Wallet },
  { id: "system", label: "시스템", icon: Settings },
];

export default function ErpShellPage() {
  const [tab, setTab] = useState<DomainTab>("dashboard");
  const [companyCode, setCompanyCode] = useState("AX");
  const [plantCode, setPlantCode] = useState("P01");
  const [period, setPeriod] = useState("2026-12");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [bellOpen, setBellOpen] = useState(false);

  const [token, setToken] = useState("");
  const [manualJwt, setManualJwt] = useState("");
  const [error, setError] = useState("");
  const [filterText, setFilterText] = useState("");
  const [selectedObj, setSelectedObj] = useState<{
    title: string;
    docStatus?: string;
    approvalStatus?: string;
    data: Record<string, unknown>;
  } | null>(null);

  // Dashboard / shared
  const [exec, setExec] = useState<any>(null);
  const [trends, setTrends] = useState<{ salesTrend: any[]; inventoryMovementTrend: any[] } | null>(null);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [question, setQuestion] = useState("");
  const [copilotReply, setCopilotReply] = useState("");

  // Division datasets
  const [salesOrders, setSalesOrders] = useState<any[]>([]);
  const [salesQuotes, setSalesQuotes] = useState<any[]>([]);
  const [salesReturns, setSalesReturns] = useState<any[]>([]);
  const [prodOrders, setProdOrders] = useState<any[]>([]);
  const [mrpRows, setMrpRows] = useState<any[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
  const [purchaseRequests, setPurchaseRequests] = useState<any[]>([]);
  const [vendorEvals, setVendorEvals] = useState<any[]>([]);
  const [inventoryRows, setInventoryRows] = useState<any[]>([]);
  const [inspections, setInspections] = useState<any[]>([]);
  const [capas, setCapas] = useState<any[]>([]);
  const [udis, setUdis] = useState<any[]>([]);
  const [trialBalance, setTrialBalance] = useState<any[]>([]);
  const [vatSummary, setVatSummary] = useState<any>(null);
  const [fxRates, setFxRates] = useState<any[]>([]);
  const [costRuns, setCostRuns] = useState<any[]>([]);
  const [approvals, setApprovals] = useState<any[]>([]);
  const [outbox, setOutbox] = useState<any>(null);
  const [inbox, setInbox] = useState<any>(null);
  const [mdmSnap, setMdmSnap] = useState<any>(null);

  async function loadAll(tok?: string) {
    const activeToken = tok ?? token;
    if (!activeToken) {
      setError("로그인 또는 Bearer JWT 입력 후 조회할 수 있습니다.");
      return;
    }
    setError("");
    try {
      const [e, t, a] = await Promise.all([
        erpFetch<any>("/api/v1/dashboard/executive", {}, activeToken),
        erpFetch<any>("/api/v1/dashboard/trends", {}, activeToken),
        erpFetch<any[]>("/api/v1/pilot/alerts", {}, activeToken),
      ]);
      setExec(e);
      setTrends(t);
      setAlerts(a);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function loadTab(nextTab: DomainTab, tok?: string) {
    const activeToken = tok ?? token;
    if (!activeToken) return;
    setError("");
    try {
      if (nextTab === "dashboard") {
        await loadAll(activeToken);
      } else if (nextTab === "sales") {
        const [so, qt, rma] = await Promise.all([
          erpFetch<Paged<any>>("/api/v1/sales-orders?page=1&size=50", {}, activeToken),
          erpFetch<any[]>("/api/v1/sales-quotes", {}, activeToken),
          erpFetch<any[]>("/api/v1/sales-returns", {}, activeToken),
        ]);
        setSalesOrders(so.items ?? []);
        setSalesQuotes(qt);
        setSalesReturns(rma);
      } else if (nextTab === "production") {
        const [mo, mrp] = await Promise.all([
          erpFetch<Paged<any>>("/api/v1/production-orders?page=1&size=50", {}, activeToken),
          erpFetch<any[]>("/api/v1/production/mrp", {}, activeToken),
        ]);
        setProdOrders(mo.items ?? []);
        setMrpRows(mrp);
      } else if (nextTab === "procurement") {
        const [po, pr, ve, inv] = await Promise.all([
          erpFetch<Paged<any>>("/api/v1/purchase-orders?page=1&size=50", {}, activeToken),
          erpFetch<any[]>("/api/v1/purchase-requests", {}, activeToken),
          erpFetch<any[]>("/api/v1/vendor-evaluations", {}, activeToken),
          erpFetch<any[]>("/api/v1/inventory", {}, activeToken),
        ]);
        setPurchaseOrders(po.items ?? []);
        setPurchaseRequests(pr);
        setVendorEvals(ve);
        setInventoryRows(inv);
      } else if (nextTab === "quality") {
        const [qi, ca, u] = await Promise.all([
          erpFetch<any[]>("/api/v1/quality/inspections", {}, activeToken),
          erpFetch<any[]>("/api/v1/quality/capa", {}, activeToken),
          erpFetch<any[]>("/api/v1/trace/udi", {}, activeToken),
        ]);
        setInspections(qi);
        setCapas(ca);
        setUdis(u);
      } else if (nextTab === "finance") {
        const [tb, vat, fx, cr] = await Promise.all([
          erpFetch<any[]>("/api/v1/finance/trial-balance", {}, activeToken),
          erpFetch<any>("/api/v1/finance/vat-summary", {}, activeToken),
          erpFetch<any[]>("/api/v1/finance/exchange-rates", {}, activeToken),
          erpFetch<any[]>("/api/v1/costing/runs", {}, activeToken),
        ]);
        setTrialBalance(tb);
        setVatSummary(vat);
        setFxRates(fx);
        setCostRuns(cr);
      } else if (nextTab === "system") {
        const [ap, ob, ib, snap] = await Promise.all([
          erpFetch<any[]>(
            `/api/v1/approvals?companyCode=${companyCode}&plantCode=${plantCode}`,
            {},
            activeToken,
          ),
          erpFetch<any>("/api/v1/if-monitor/outbox", {}, activeToken),
          erpFetch<any>("/api/v1/if-monitor/inbox", {}, activeToken),
          erpFetch<any>("/api/v1/mdm/snapshot", {}, activeToken),
        ]);
        setApprovals(ap);
        setOutbox(ob);
        setInbox(ib);
        setMdmSnap(snap);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  function switchTab(next: DomainTab) {
    setTab(next);
    setSelectedObj(null);
    setFilterText("");
    setBellOpen(false);
    if (token) void loadTab(next);
  }

  useEffect(() => {
    const existing = getStoredToken();
    if (existing) setToken(existing);
    consumePkceCallback()
      .then((newTok) => {
        if (newTok) {
          setToken(newTok);
          void loadAll(newTok);
        } else if (existing) {
          void loadAll(existing);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : String(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    if (!token) {
      setError("AI Copilot 질의를 위해 먼저 로그인하거나 Bearer JWT를 입력해 주세요.");
      return;
    }
    if (!question.trim()) return;
    setError("");
    try {
      const res = await erpFetch<{ mode: string; intent: string; answer: string }>(
        "/api/v1/copilot/ask",
        { method: "POST", body: JSON.stringify({ question }) },
        token,
      );
      setCopilotReply(`[${res.intent} · ${res.mode}] ${res.answer}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  const byFilter = (rows: any[]) =>
    !filterText
      ? rows
      : rows.filter((r) => JSON.stringify(r).toLowerCase().includes(filterText.toLowerCase()));

  return (
    <div className="min-h-screen bg-slate-100">
      {/* 1단: GNB 헤더 (60px, #111b3d) */}
      <header className="flex h-[60px] items-center justify-between bg-gnb px-4 text-white">
        <div className="flex items-center gap-2.5">
          <strong className="whitespace-nowrap text-base tracking-tight">AX-ERP</strong>
          <span className="whitespace-nowrap rounded bg-blue-500/30 px-2 py-0.5 text-[11px] font-semibold">
            ERP HQ
          </span>
          <div className="ml-2 hidden items-center gap-2 text-xs md:flex">
            <select
              value={companyCode}
              onChange={(e) => setCompanyCode(e.target.value)}
              className="rounded bg-white/10 px-2 py-1 text-white"
            >
              <option className="text-slate-900" value="AX">AX 법인</option>
              <option className="text-slate-900" value="DEMO">DEMO 법인</option>
            </select>
            <select
              value={plantCode}
              onChange={(e) => setPlantCode(e.target.value)}
              className="rounded bg-white/10 px-2 py-1 text-white"
            >
              <option className="text-slate-900" value="P01">P01 본공장</option>
              <option className="text-slate-900" value="P02">P02 제2공장</option>
            </select>
            <input
              type="month"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              style={{ colorScheme: "dark" }}
              className="rounded bg-white/10 px-2 py-1 text-white"
            />
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-xs">
          <a
            href="http://127.0.0.1:3010/"
            className="flex items-center gap-1 whitespace-nowrap rounded bg-white/10 px-2.5 py-1.5 font-semibold hover:bg-white/20"
          >
            <Home className="h-3.5 w-3.5" />
            AX-EP
          </a>
          <div className="relative">
            <button
              type="button"
              aria-label="알림 센터"
              onClick={() => setBellOpen((v) => !v)}
              className="relative rounded p-1.5 hover:bg-white/10"
            >
              <Bell className="h-4 w-4" />
              {alerts.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 rounded-full bg-red-500 px-1 text-[10px] font-bold">
                  {alerts.length}
                </span>
              )}
            </button>
            {bellOpen && (
              <div className="absolute right-0 top-10 z-30 w-72 rounded-xl border border-slate-200 bg-white p-3 text-slate-900 shadow-lg">
                <div className="mb-2 flex items-center justify-between text-xs font-bold">
                  <span>업무 이상 알림 ({alerts.length})</span>
                  <button
                    type="button"
                    onClick={() => switchTab("dashboard")}
                    className="text-tabactive hover:underline"
                  >
                    전체보기
                  </button>
                </div>
                {alerts.length === 0 ? (
                  <p className="text-xs text-slate-400">표시할 알림이 없습니다.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {alerts.slice(0, 5).map((a, idx) => (
                      <li key={idx} className="rounded bg-slate-50 p-2">
                        <span className="font-semibold">[{a.category}]</span> {a.message}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
          {token ? (
            <button
              type="button"
              onClick={() => {
                setStoredToken("");
                setToken("");
              }}
              className="flex items-center gap-1 whitespace-nowrap rounded bg-white/10 px-2.5 py-1.5 hover:bg-white/20"
            >
              <User className="h-3.5 w-3.5" />
              로그아웃
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void startPkceLogin()}
              className="whitespace-nowrap rounded bg-tabactive px-3 py-1.5 font-semibold hover:brightness-110"
            >
              SSO 로그인
            </button>
          )}
        </div>
      </header>

      {/* 2단: 메뉴 탭바 (52px, #1b2a57, 0.9rem / 700) */}
      <nav className="flex h-[52px] items-center gap-1 overflow-x-auto bg-tabbar px-4 text-white">
        <button
          type="button"
          onClick={() => switchTab("dashboard")}
          aria-label="홈"
          title="홈"
          className="flex h-full items-center px-3 hover:bg-tabhover"
        >
          <Home className="h-4 w-4" />
        </button>
        {MENU_TABS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => switchTab(m.id)}
            className={`h-full whitespace-nowrap px-4 text-[0.9rem] font-bold transition-colors hover:bg-tabhover ${
              tab === m.id ? "bg-tabactive" : ""
            }`}
          >
            {m.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => void loadTab(tab)}
          className="ml-auto flex items-center gap-1 whitespace-nowrap rounded bg-white/10 px-3 py-1.5 text-xs hover:bg-white/20"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          새로고침
        </button>
      </nav>

      {/* 3단: 접이식 사이드바(아이콘 레일 지원) + 본문 */}
      <div className="flex min-h-[calc(100vh-112px)]">
        <aside
          className={`shrink-0 border-r border-slate-200 bg-white transition-all ${
            sidebarOpen ? "w-56" : "w-14"
          }`}
        >
          <div className="flex h-11 items-center justify-between bg-tabbar px-3 text-xs font-semibold text-white">
            {sidebarOpen && <span className="truncate">{companyCode} · {plantCode}</span>}
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="사이드바 토글"
              title={sidebarOpen ? "사이드바 접기" : "사이드바 펼치기"}
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" />
              )}
            </button>
          </div>
          <ul className="space-y-1 p-2 text-sm text-slate-700">
            {MENU_TABS.map((m) => {
              const Icon = m.icon;
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    title={m.label}
                    onClick={() => switchTab(m.id)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 ${
                      tab === m.id
                        ? "bg-blue-50 font-semibold text-tabactive"
                        : "hover:bg-slate-100"
                    } ${sidebarOpen ? "justify-start" : "justify-center"}`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {sidebarOpen && <span className="truncate">{m.label}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <main className="min-w-0 flex-1 space-y-5 p-6">
          {error && (
            <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          {!token && (
            <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <div>
                상단 <strong>SSO 로그인</strong>(Keycloak PKCE)으로 로그인하거나 개발용 Bearer JWT를 입력하면{" "}
                <strong>{companyCode}/{plantCode}</strong> 실데이터를 조회합니다.
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const t = manualJwt.trim();
                  if (!t) return;
                  setStoredToken(t);
                  setToken(t);
                  void loadTab(tab, t);
                }}
                className="flex flex-wrap gap-2"
              >
                <input
                  type="password"
                  value={manualJwt}
                  onChange={(e) => setManualJwt(e.target.value)}
                  placeholder="Bearer JWT 직접 입력 (선택)"
                  className="min-w-[220px] flex-1 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                />
                <button
                  type="submit"
                  className="whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  토큰 적용
                </button>
              </form>
            </div>
          )}

          {selectedObj && (
            <ObjectPage
              title={selectedObj.title}
              docStatus={selectedObj.docStatus}
              approvalStatus={selectedObj.approvalStatus}
              onClose={() => setSelectedObj(null)}
            >
              <pre className="overflow-x-auto rounded-lg bg-slate-50 p-3 text-xs text-slate-800">
                {JSON.stringify(selectedObj.data, null, 2)}
              </pre>
            </ObjectPage>
          )}

          {/* 1. 대시보드 */}
          {!selectedObj && tab === "dashboard" && (
            <>
              {exec && (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                  {[
                    ["누적 매출", exec.totalRevenue],
                    ["미수 AR", exec.openArAmount],
                    ["미지급 AP", exec.openApAmount],
                    ["총 재고 수량", exec.totalInventoryQty],
                    ["진행중 수주", `${exec.openSalesOrders}건`],
                    ["진행중 발주", `${exec.openPurchaseOrders}건`],
                    ["진행중 생산오더", `${exec.openProductionOrders}건`],
                    ["품질 합격률", exec.qualityPassRatePct == null ? "-" : `${exec.qualityPassRatePct}%`],
                  ].map(([label, val]) => (
                    <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                      <div className="text-xs text-slate-500">{label}</div>
                      <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{val}</div>
                    </div>
                  ))}
                </div>
              )}

              {trends && trends.salesTrend.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="mb-3 text-base font-bold">월별 매출 Trend</h2>
                  <div className="space-y-2">
                    {(() => {
                      const maxVal = Math.max(1, ...trends.salesTrend.map((r: any) => Math.abs(Number(r.value) || 0)));
                      return trends.salesTrend.map((r: any) => (
                        <div key={r.period} className="grid grid-cols-[80px_1fr_110px] items-center gap-3 text-xs">
                          <span className="font-medium text-slate-600">{r.period}</span>
                          <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full bg-tabactive"
                              style={{ width: `${(Math.abs(Number(r.value) || 0) / maxVal) * 100}%` }}
                            />
                          </div>
                          <span className="text-right tabular-nums text-slate-800">
                            {Number(r.value).toLocaleString("ko-KR")}
                          </span>
                        </div>
                      ));
                    })()}
                  </div>
                </div>
              )}

              <ListReport
                title="Pilot 이상 알림 Worklist"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(alerts)}
                rowKey={(r) => `${r.category}-${r.message}`}
                emptyMessage={token ? "현재 이상 알림이 없습니다." : "로그인 후 알림 데이터를 조회할 수 있습니다."}
                columns={[
                  {
                    key: "severity",
                    header: "등급",
                    render: (r) => (
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                          r.severity === "HIGH" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {r.severity}
                      </span>
                    ),
                  },
                  { key: "category", header: "영역", render: (r) => r.category },
                  { key: "message", header: "내용", render: (r) => r.message },
                ]}
              />

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="mb-3 text-base font-bold text-slate-900">AI Copilot</h2>
                <form onSubmit={handleAsk} className="flex gap-2">
                  <input
                    value={question}
                    disabled={!token}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder={token ? "매출 현황, 부족 자재, 양품률, 미수금 질의" : "로그인 후 이용 가능합니다"}
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                  />
                  <button
                    type="submit"
                    disabled={!token}
                    className="shrink-0 whitespace-nowrap rounded-lg bg-tabactive px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    질문
                  </button>
                </form>
                {copilotReply && (
                  <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-800">
                    {copilotReply}
                  </p>
                )}
              </div>
            </>
          )}

          {/* 2. 영업·수주 */}
          {!selectedObj && tab === "sales" && (
            <div className="space-y-5">
              <ListReport
                title="수주 목록 (Sales Orders)"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(salesOrders)}
                rowKey={(r) => r.id}
                onSelectRow={(r) => setSelectedObj({ title: r.orderNo, docStatus: r.status, approvalStatus: r.approvalStatus, data: r })}
                emptyMessage={token ? "조회된 수주가 없습니다." : "로그인 후 조회 가능합니다."}
                columns={[
                  { key: "no", header: "수주번호", render: (r) => r.orderNo },
                  { key: "cc", header: "법인", render: (r) => r.companyCode },
                  { key: "st", header: "상태", render: (r) => r.status },
                  { key: "cur", header: "통화", render: (r) => r.currency },
                ]}
              />
              <ListReport
                title="견적 (Sales Quotes) / 반품 (RMA)"
                filterText=""
                onFilterChange={() => {}}
                rows={[
                  ...salesQuotes.map((q) => ({ ...q, kind: "QUOTE", docNo: q.quoteNo })),
                  ...salesReturns.map((x) => ({ ...x, kind: "RMA", docNo: x.returnNo })),
                ]}
                rowKey={(r) => r.id}
                onSelectRow={(r) => setSelectedObj({ title: r.docNo, docStatus: r.status, data: r })}
                columns={[
                  { key: "k", header: "유형", render: (r) => r.kind },
                  { key: "no", header: "번호", render: (r) => r.docNo },
                  { key: "st", header: "상태", render: (r) => r.status },
                ]}
              />
            </div>
          )}

          {/* 3. 생산·계획 */}
          {!selectedObj && tab === "production" && (
            <div className="space-y-5">
              <ListReport
                title="생산오더 (Production Orders)"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(prodOrders)}
                rowKey={(r) => r.id}
                onSelectRow={(r) => setSelectedObj({ title: r.orderNo, docStatus: r.status, approvalStatus: r.approvalStatus, data: r })}
                emptyMessage={token ? "조회된 생산오더가 없습니다." : "로그인 후 조회 가능합니다."}
                columns={[
                  { key: "no", header: "오더번호", render: (r) => r.orderNo },
                  { key: "st", header: "상태", render: (r) => r.status },
                  { key: "p", header: "계획", align: "right", render: (r) => r.plannedQty },
                  { key: "c", header: "양품", align: "right", render: (r) => r.completedQty },
                ]}
              />
              <ListReport
                title="MRP 자재 소요 / 부족 현황"
                filterText=""
                onFilterChange={() => {}}
                rows={mrpRows}
                rowKey={(r) => r.componentItemId}
                columns={[
                  { key: "id", header: "구성품목 ID", render: (r) => <span className="font-mono text-xs">{r.componentItemId}</span> },
                  { key: "g", header: "총소요", align: "right", render: (r) => r.grossRequirement },
                  { key: "h", header: "현재고", align: "right", render: (r) => r.onHandQty },
                  { key: "s", header: "부족수량", align: "right", render: (r) => <span className={Number(r.shortageQty) > 0 ? "font-bold text-red-600" : ""}>{r.shortageQty}</span> },
                ]}
              />
            </div>
          )}

          {/* 4. 구매·자재 */}
          {!selectedObj && tab === "procurement" && (
            <div className="space-y-5">
              <ListReport
                title="발주 목록 (Purchase Orders)"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(purchaseOrders)}
                rowKey={(r) => r.id}
                onSelectRow={(r) => setSelectedObj({ title: r.poNo, docStatus: r.status, approvalStatus: r.approvalStatus, data: r })}
                columns={[
                  { key: "no", header: "발주번호", render: (r) => r.poNo },
                  { key: "t", header: "유형", render: (r) => r.poType },
                  { key: "st", header: "상태", render: (r) => r.status },
                  { key: "cur", header: "통화", render: (r) => r.currency },
                ]}
              />
              <ListReport
                title="재고 현황 (Inventory)"
                filterText=""
                onFilterChange={() => {}}
                rows={inventoryRows}
                rowKey={(r) => r.id}
                columns={[
                  { key: "wh", header: "창고", render: (r) => r.warehouseCode },
                  { key: "it", header: "품목 ID", render: (r) => <span className="font-mono text-xs">{r.itemId}</span> },
                  { key: "q", header: "현재고", align: "right", render: (r) => r.qtyOnHand },
                ]}
              />
              <ListReport
                title="구매요청 (PR) / 공급업체 평가"
                filterText=""
                onFilterChange={() => {}}
                rows={[
                  ...purchaseRequests.map((x) => ({ ...x, kind: "PR", label: x.prNo })),
                  ...vendorEvals.map((v) => ({ ...v, kind: "EVAL", label: `${v.evalPeriod} (${v.grade})` })),
                ]}
                rowKey={(r) => r.id}
                columns={[
                  { key: "k", header: "유형", render: (r) => r.kind },
                  { key: "l", header: "내용", render: (r) => r.label },
                ]}
              />
            </div>
          )}

          {/* 5. 품질·규제 */}
          {!selectedObj && tab === "quality" && (
            <div className="space-y-5">
              <ListReport
                title="품질 검사 기록 (IQC / IPQC / OQC)"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(inspections)}
                rowKey={(r) => r.id}
                onSelectRow={(r) => setSelectedObj({ title: r.inspectionNo, docStatus: r.verdict, data: r })}
                columns={[
                  { key: "no", header: "검사번호", render: (r) => r.inspectionNo },
                  { key: "t", header: "유형", render: (r) => r.inspectionType },
                  { key: "v", header: "판정", render: (r) => r.verdict },
                  { key: "s", header: "출처", render: (r) => r.source },
                ]}
              />
              <ListReport
                title="CAPA / MFDS UDI 메타"
                filterText=""
                onFilterChange={() => {}}
                rows={[
                  ...capas.map((c) => ({ ...c, kind: "CAPA", label: `${c.capaNo} — ${c.title}` })),
                  ...udis.map((u) => ({ ...u, kind: u.authority, label: u.udiDi })),
                ]}
                rowKey={(r) => r.id}
                columns={[
                  { key: "k", header: "구분", render: (r) => r.kind },
                  { key: "l", header: "내용", render: (r) => r.label },
                ]}
              />
            </div>
          )}

          {/* 6. 재무·원가 */}
          {!selectedObj && tab === "finance" && (
            <div className="space-y-5">
              {vatSummary && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="text-xs text-slate-500">매출세액 ({vatSummary.taxRegime})</div>
                    <div className="mt-1 text-xl font-bold tabular-nums">{vatSummary.outputVatAmount}</div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="text-xs text-slate-500">매입세액</div>
                    <div className="mt-1 text-xl font-bold tabular-nums">{vatSummary.inputVatAmount}</div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="text-xs text-slate-500">납부 예상세액</div>
                    <div className="mt-1 text-xl font-bold tabular-nums text-tabactive">{vatSummary.netVatPayable}</div>
                  </div>
                </div>
              )}
              <ListReport
                title="시산표 (Trial Balance)"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(trialBalance)}
                rowKey={(r) => r.accountCode}
                columns={[
                  { key: "c", header: "계정코드", render: (r) => r.accountCode },
                  { key: "n", header: "계정명", render: (r) => r.accountName },
                  { key: "t", header: "유형", render: (r) => r.accountType },
                  { key: "b", header: "잔액", align: "right", render: (r) => r.balance },
                ]}
              />
              <ListReport
                title="환율 / 원가 실행"
                filterText=""
                onFilterChange={() => {}}
                rows={[
                  ...fxRates.map((f) => ({ ...f, kind: "FX", label: `${f.baseCurrency}/${f.quoteCurrency} = ${f.rate}` })),
                  ...costRuns.map((c) => ({ ...c, kind: c.costType, label: `${c.periodKey} 합계 ${c.totalCost}` })),
                ]}
                rowKey={(r) => r.id}
                columns={[
                  { key: "k", header: "구분", render: (r) => r.kind },
                  { key: "l", header: "내용", render: (r) => r.label },
                ]}
              />
            </div>
          )}

          {/* 7. 시스템 */}
          {!selectedObj && tab === "system" && (
            <div className="space-y-5">
              {outbox && mdmSnap && (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
                  <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="text-xs text-slate-500">Outbox 대기</div><div className="text-xl font-bold">{outbox.summary.pending}</div></div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="text-xs text-slate-500">Outbox 발행</div><div className="text-xl font-bold">{outbox.summary.published}</div></div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="text-xs text-slate-500">Outbox DLQ</div><div className="text-xl font-bold text-red-600">{outbox.summary.dlq}</div></div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="text-xs text-slate-500">Inbox 누적</div><div className="text-xl font-bold">{inbox?.total ?? 0}</div></div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="text-xs text-slate-500">MDM 고객/공급</div><div className="text-xl font-bold">{mdmSnap.counts.customers}/{mdmSnap.counts.vendors}</div></div>
                </div>
              )}
              <ListReport
                title="결재 대기 목록 (Approvals)"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(approvals)}
                rowKey={(r) => r.id}
                onSelectRow={(r) => setSelectedObj({ title: r.approvalNo, docStatus: r.docType, approvalStatus: r.status, data: r })}
                emptyMessage={token ? "결재 대기 항목이 없습니다." : "로그인 후 조회 가능합니다."}
                columns={[
                  { key: "no", header: "결재번호", render: (r) => r.approvalNo },
                  { key: "doc", header: "문서유형", render: (r) => r.docType },
                  { key: "st", header: "결재상태", render: (r) => r.status },
                ]}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

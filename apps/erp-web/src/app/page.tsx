// AX-ERP STD-UI-00~09 준수 3단 Shell + List Report / Object Page / Copilot 메인 화면
"use client";

import React, { useEffect, useState } from "react";
import { Bell, Home, PanelLeftClose, PanelLeftOpen, RefreshCw, User } from "lucide-react";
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

interface ExecutiveKpi {
  totalRevenue: string;
  openArAmount: string;
  openApAmount: string;
  totalInventoryQty: string;
  openSalesOrders: number;
  openPurchaseOrders: number;
  openProductionOrders: number;
  qualityPassRatePct: number | null;
  openCapaCount: number;
}

interface PilotAlert {
  severity: string;
  category: string;
  message: string;
  refId: string | null;
}

interface ApprovalRow {
  id: string;
  approvalNo: string;
  companyCode: string;
  plantCode: string;
  docType: string;
  docId: string;
  status: string;
  comment: string | null;
}

const MENU_TABS: { id: DomainTab; label: string }[] = [
  { id: "dashboard", label: "대시보드" },
  { id: "sales", label: "영업·수주" },
  { id: "production", label: "생산·계획" },
  { id: "procurement", label: "구매·자재" },
  { id: "quality", label: "품질·규제" },
  { id: "finance", label: "재무·원가" },
  { id: "system", label: "시스템" },
];

export default function ErpShellPage() {
  const [tab, setTab] = useState<DomainTab>("dashboard");
  const [companyCode, setCompanyCode] = useState("AX");
  const [plantCode, setPlantCode] = useState("P01");
  const [period, setPeriod] = useState("2026-12");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [exec, setExec] = useState<ExecutiveKpi | null>(null);
  const [alerts, setAlerts] = useState<PilotAlert[]>([]);
  const [approvals, setApprovals] = useState<ApprovalRow[]>([]);
  const [filterText, setFilterText] = useState("");
  const [selectedApproval, setSelectedApproval] = useState<ApprovalRow | null>(null);
  const [question, setQuestion] = useState("");
  const [copilotReply, setCopilotReply] = useState("");

  async function loadAll(tok?: string) {
    const activeToken = tok ?? token;
    if (!activeToken) return;
    setError("");
    try {
      const [e, a, ap] = await Promise.all([
        erpFetch<ExecutiveKpi>("/api/v1/dashboard/executive", {}, activeToken),
        erpFetch<PilotAlert[]>("/api/v1/pilot/alerts", {}, activeToken),
        erpFetch<ApprovalRow[]>(
          `/api/v1/approvals?companyCode=${companyCode}&plantCode=${plantCode}`,
          {},
          activeToken,
        ),
      ]);
      setExec(e);
      setAlerts(a);
      setApprovals(ap);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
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
    if (!question.trim()) return;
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

  const filteredAlerts = alerts.filter(
    (a) =>
      !filterText ||
      a.message.toLowerCase().includes(filterText.toLowerCase()) ||
      a.category.toLowerCase().includes(filterText.toLowerCase()),
  );

  return (
    <div className="min-h-screen bg-slate-100">
      {/* 1단: GNB 헤더 (60px, #111b3d) */}
      <header className="flex h-[60px] items-center justify-between bg-gnb px-5 text-white">
        <div className="flex items-center gap-3">
          <strong className="text-base tracking-tight">AX-ERP</strong>
          <span className="rounded bg-blue-500/30 px-2 py-0.5 text-[11px] font-semibold">
            ERP HQ
          </span>
          {/* 법인 / 공장 / 회계기간 Context Switcher */}
          <div className="ml-4 hidden items-center gap-2 text-xs md:flex">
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
              className="rounded bg-white/10 px-2 py-1 text-white"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <a
            href="http://127.0.0.1:3010/"
            className="flex items-center gap-1 rounded bg-white/10 px-2.5 py-1.5 font-semibold hover:bg-white/20"
          >
            <Home className="h-3.5 w-3.5" />
            AX-EP
          </a>
          <div className="relative">
            <Bell className="h-4 w-4" />
            {alerts.length > 0 && (
              <span className="absolute -right-2 -top-1.5 rounded-full bg-red-500 px-1 text-[10px] font-bold">
                {alerts.length}
              </span>
            )}
          </div>
          {token ? (
            <button
              type="button"
              onClick={() => {
                setStoredToken("");
                setToken("");
              }}
              className="flex items-center gap-1 rounded bg-white/10 px-2.5 py-1.5 hover:bg-white/20"
            >
              <User className="h-3.5 w-3.5" />
              로그아웃
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void startPkceLogin()}
              className="rounded bg-tabactive px-3 py-1.5 font-semibold hover:brightness-110"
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
          onClick={() => setTab("dashboard")}
          aria-label="홈"
          className={`flex h-full items-center px-3 hover:bg-tabhover ${
            tab === "dashboard" ? "bg-tabactive" : ""
          }`}
        >
          <Home className="h-4 w-4" />
        </button>
        {MENU_TABS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setTab(m.id)}
            className={`h-full whitespace-nowrap px-4 text-[0.9rem] font-bold transition-colors hover:bg-tabhover ${
              tab === m.id ? "bg-tabactive" : ""
            }`}
          >
            {m.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => void loadAll()}
          className="ml-auto flex items-center gap-1 rounded bg-white/10 px-3 py-1.5 text-xs hover:bg-white/20"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          새로고침
        </button>
      </nav>

      {/* 3단: 접이식 사이드바 + 본문 */}
      <div className="flex min-h-[calc(100vh-112px)]">
        <aside
          className={`border-r border-slate-200 bg-white transition-all ${
            sidebarOpen ? "w-56" : "w-14"
          }`}
        >
          <div className="flex h-11 items-center justify-between bg-tabbar px-3 text-xs font-semibold text-white">
            {sidebarOpen && <span>{companyCode} · {plantCode}</span>}
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="사이드바 토글"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" />
              )}
            </button>
          </div>
          {sidebarOpen && (
            <ul className="space-y-1 p-3 text-sm text-slate-700">
              {MENU_TABS.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => setTab(m.id)}
                    className={`w-full rounded-lg px-3 py-2 text-left ${
                      tab === m.id
                        ? "bg-blue-50 font-semibold text-tabactive"
                        : "hover:bg-slate-100"
                    }`}
                  >
                    {m.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <main className="flex-1 space-y-5 p-6">
          {error && (
            <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          {!token && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
              상단 <strong>SSO 로그인</strong>(Keycloak PKCE)으로 로그인하면 {companyCode}/{plantCode} 실데이터를 조회합니다.
            </div>
          )}

          {exec && tab === "dashboard" && (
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

          {selectedApproval ? (
            <ObjectPage
              title={`결재 요청 ${selectedApproval.approvalNo}`}
              docStatus={selectedApproval.docType}
              approvalStatus={selectedApproval.status}
              onClose={() => setSelectedApproval(null)}
            >
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-slate-500">법인 / 공장</dt>
                  <dd className="font-semibold">
                    {selectedApproval.companyCode} / {selectedApproval.plantCode}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">문서 ID</dt>
                  <dd className="font-mono text-xs">{selectedApproval.docId}</dd>
                </div>
              </dl>
            </ObjectPage>
          ) : (
            <ListReport
              title="Pilot 이상 알림 Worklist"
              filterText={filterText}
              onFilterChange={setFilterText}
              rows={filteredAlerts}
              rowKey={(r) => `${r.category}-${r.message}`}
              columns={[
                {
                  key: "severity",
                  header: "등급",
                  render: (r) => (
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                        r.severity === "HIGH"
                          ? "bg-red-100 text-red-700"
                          : "bg-amber-100 text-amber-700"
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
          )}

          {approvals.length > 0 && !selectedApproval && (
            <ListReport
              title="결재 대기 목록"
              filterText=""
              onFilterChange={() => {}}
              rows={approvals}
              rowKey={(r) => r.id}
              onSelectRow={setSelectedApproval}
              columns={[
                { key: "no", header: "결재번호", render: (r) => r.approvalNo },
                { key: "doc", header: "문서유형", render: (r) => r.docType },
                { key: "status", header: "결재상태", render: (r) => r.status },
              ]}
            />
          )}

          {/* AI Copilot */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-base font-bold text-slate-900">AI Copilot</h2>
            <form onSubmit={handleAsk} className="flex gap-2">
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="매출 현황, 부족 자재, 양품률, 미수금 질의"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-lg bg-tabactive px-4 py-2 text-sm font-semibold text-white"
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
        </main>
      </div>
    </div>
  );
}

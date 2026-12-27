// AX-ERP Next.js 15 + Rust :4020 통합 UI (:5183 검증 UX 이식: T-Code, 최근메뉴5, MY즐겨찾기, 업무코드 트리, 서브탭, CSV/인쇄/행액션)
"use client";

import React, { useEffect, useState } from "react";
import {
  Bell,
  BookOpen,
  Box,
  Calendar,
  CheckSquare,
  Database,
  Factory,
  Home,
  LayoutDashboard,
  Monitor,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Star,
  TrendingUp,
  Truck,
  User,
  Wallet,
  X,
} from "lucide-react";
import { erpFetch } from "@/lib/api";
import { downloadCsv } from "@/lib/csv";
import { E2E_SCENARIOS, MANUAL_TOPICS, PLAYBOOKS } from "@/lib/guide";
import { ALL_SUB_ITEMS, DOMAIN_MENUS, DomainTab, RecentEntry } from "@/lib/menu";
import { consumePkceCallback, getStoredToken, setStoredToken, startPkceLogin } from "@/lib/sso";
import { ListReport } from "@/components/ListReport";
import { SmartGrid } from "@/components/SmartGrid";
import { TabbedObjectPage } from "@/components/TabbedObjectPage";
import { PrintDocument, PrintDocType } from "@/components/PrintDocument";
import {
  ArApClearingPanel,
  BomRollupPanel,
  ClosingChecklistPanel,
  IcEliminationPanel,
  MonthlyInventoryLedgerPanel,
  ReservationMesConsole,
  VatSummaryPanel,
} from "@/components/WaveMPPanels";
import {
  AuditBundleButton,
  BepSegmentPlPanel,
  FixedAssetsPanel,
  ShortcutCheatsheetModal,
  UdiLabelsPanel,
} from "@/components/WaveQTPanels";
import {
  AlertCenterPanel,
  BankReconcilePanel,
  IcReconcileCashflowPanel,
  PpvSimulatorPanel,
} from "@/components/WaveUXPanels";
import {
  BudgetControlPanel,
  CreditLimitPanel,
  CustomsHsPanel,
} from "@/components/WaveYABPanels";
import {
  AgingAllowancePanel,
  ApiHealthBadge,
  ContractPricePanel,
  FxSensitivityPanel,
} from "@/components/WaveACAFPanels";
import {
  AccessLogsPanel,
  CarryForwardPanel,
  CostCloseVerifyPanel,
  ShortcutHintBadge,
} from "@/components/WaveAGAJPanels";
import {
  ChangeRequestPanel,
  EquipmentAllocPanel,
  TaxCodeMasterPanel,
} from "@/components/WaveAKANPanels";
import {
  AutoRefreshToggle,
  CodeRulesCheckPanel,
  OutboxHealthPanel,
  YieldScrapPanel,
} from "@/components/WaveAOARPanels";
import {
  ConsolidatedAuditPanel,
  OutboxDlqRetryPanel,
  TurnoverDosPanel,
} from "@/components/WaveASAVPanels";
import {
  CodeRulesPreviewPanel,
  GrossMarginPanel,
  TaxSeedButton,
} from "@/components/WaveAWAZPanels";
import {
  CustomsDeclarationPanel,
  PriceConditionPanel,
  ProcurementAnalyticsPanel,
} from "@/components/Batch1GapPanels";
import {
  SopAccuracyPanel,
  SubcontractLifecyclePanel,
  UdiCompliancePanel,
} from "@/components/Batch2GapPanels";
import {
  NcrSummaryPanel,
  TransferSummaryPanel,
  VendorEvalSummaryPanel,
} from "@/components/Batch3GapPanels";
import {
  MrpSummaryPanel,
  PrPoSummaryPanel,
  SalesFunnelPanel,
} from "@/components/Batch4GapPanels";
import {
  ChannelAnalyticsPanel,
  InspectionSummaryPanel,
  TraceSummaryPanel,
} from "@/components/Batch5GapPanels";
import {
  CostSummaryPanel,
  MultiEntityMatrixPanel,
  VatCompliancePanel,
} from "@/components/Batch6GapPanels";
import {
  FifoControlPanel,
  GlControlSummaryPanel,
  SmartGridShortcutBar,
} from "@/components/Batch7GapPanels";
import {
  OpsReadinessPanel,
  PricePolicyHealthPanel,
  ProcurementSpendSummaryPanel,
} from "@/components/Batch8GapPanels";
import {
  SopPeriodSummaryPanel,
  SubcontractSummaryPanel,
  UdiRegulatorySummaryPanel,
} from "@/components/Batch9GapPanels";
import {
  CustomsSummaryPanel,
  NcrDefectPpmPanel,
  VendorGradeMatrixPanel,
} from "@/components/Batch10GapPanels";
import {
  ProductionStatusSummaryPanel,
  SalesStatusSummaryPanel,
  TransferLaneSummaryPanel,
} from "@/components/Batch11GapPanels";
import {
  ChannelHealthPanel,
  InspectionSourceMatrixPanel,
  PrPoHealthPanel,
} from "@/components/Batch13GapPanels";
import {
  CapaSummaryPanel,
  EcoSummaryPanel,
  RmaShipmentSummaryPanel,
} from "@/components/Batch14GapPanels";
import {
  ClosingRulesSummaryPanel,
  CodificationInboxSummaryPanel,
  ProductionResultsSummaryPanel,
} from "@/components/Batch15GapPanels";
import {
  CostVarianceAlertPanel,
  GlAuditReadinessPanel,
  PricingConflictCheckPanel,
} from "@/components/Batch16GapPanels";
import { BenchmarkIntegrityGatePanel } from "@/components/Batch17GapPanels";
import {
  KpiSnapshotPanel,
  OutboxDlqConsolePanel,
} from "@/components/OpsWave1Panels";
import {
  CompanyHealthPanel,
  CostAnomalyPanel,
  IntegrityCheckPanel,
} from "@/components/OpsWave2Panels";
import {
  OpsSummaryCard,
  PeriodReopenPanel,
  ScrapAlertPanel,
} from "@/components/OpsWave3Panels";
import { KpiTrendPanel } from "@/components/OpsWave4Panels";
import {
  AuditLogSearchPanel,
  MissingStdCostPanel,
} from "@/components/OpsWave5Panels";
import { KpiComparePanel } from "@/components/OpsWave8Panels";

interface Paged<T> {
  items: T[];
  total: number;
}

const TAB_ICONS: Record<DomainTab, React.ComponentType<{ className?: string }>> = {
  my: Star,
  dashboard: LayoutDashboard,
  sales: ShoppingCart,
  production: Factory,
  procurement: Package,
  quality: ShieldCheck,
  logistics: Truck,
  finance: Wallet,
  hr: User,
  system: Settings,
};

export default function ErpShellPage() {
  const [tab, setTab] = useState<DomainTab>("dashboard");
  const [subKey, setSubKey] = useState<string>("overview");
  const [companyCode, setCompanyCode] = useState("AX");
  const [plantCode, setPlantCode] = useState("P01");
  const [period, setPeriod] = useState("2026-12");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [bellOpen, setBellOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideTab, setGuideTab] = useState<"scenarios" | "playbook" | "manual">("scenarios");
  const [showTcode, setShowTcode] = useState(true);
  const [tcodeOpen, setTcodeOpen] = useState(false);
  const [tcodeQuery, setTcodeQuery] = useState("");

  const [recent, setRecent] = useState<RecentEntry[]>([]);
  const [favorites, setFavorites] = useState<RecentEntry[]>([]);

  const [token, setToken] = useState("");
  const [manualJwt, setManualJwt] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [filterText, setFilterText] = useState("");
  const [selectedObj, setSelectedObj] = useState<{
    title: string;
    docStatus?: string;
    approvalStatus?: string;
    data: Record<string, unknown>;
  } | null>(null);

  // Datasets
  const [exec, setExec] = useState<any>(null);
  const [invDash, setInvDash] = useState<any>(null);
  const [trends, setTrends] = useState<{ salesTrend: any[]; inventoryMovementTrend: any[] } | null>(null);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [opsAlerts, setOpsAlerts] = useState<{ outboxDlq: number; pendingReopen: number; unresolvedChecks: number; totalCount: number } | null>(null);
  const [runtimeStatus, setRuntimeStatus] = useState<{ version?: string; erpTableCount?: number; outboxDlq?: number } | null>(null);
  const [question, setQuestion] = useState("");
  const [copilotReply, setCopilotReply] = useState("");

  function readJwtProfile(tok: string): { name: string; role: string } {
    try {
      const part = tok.split(".")[1];
      if (!part) return { name: "사용자", role: "관리자" };
      const json = JSON.parse(atob(part.replaceAll("-", "+").replaceAll("_", "/")));
      const roles: string[] = json?.realm_access?.roles ?? json?.roles ?? [];
      const role =
        roles.includes("platform:admin") || roles.includes("erp:admin")
          ? "관리자"
          : roles.includes("erp:supervisor")
            ? "책임자"
            : "실무자";
      return { name: json?.name ?? json?.preferred_username ?? "사용자", role };
    } catch {
      return { name: "사용자", role: "관리자" };
    }
  }
  const profile = token ? readJwtProfile(token) : null;

  const [salesOrders, setSalesOrders] = useState<any[]>([]);
  const [channelFilter, setChannelFilter] = useState<string>("ALL");
  const [customers, setCustomers] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [itemsRef, setItemsRef] = useState<any[]>([]);
  const [warehousesRef, setWarehousesRef] = useState<any[]>([]);
  const [createForm, setCreateForm] = useState<string>("");
  const [formState, setFormState] = useState<Record<string, string>>({});
  const [traceKey, setTraceKey] = useState<string>("");
  const [traceRows, setTraceRows] = useState<any[]>([]);
  const [csvTarget, setCsvTarget] = useState<"customers" | "vendors">("customers");
  const [csvPreview, setCsvPreview] = useState<string[][]>([]);
  const [csvStatus, setCsvStatus] = useState<string>("");
  const [bomItemA, setBomItemA] = useState<string>("");
  const [bomTreeA, setBomTreeA] = useState<any[]>([]);
  const [hrSummary, setHrSummary] = useState<{ employees: any[]; departments: any[] }>({ employees: [], departments: [] });
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [closedPeriods, setClosedPeriods] = useState<any[]>([]);
  const [transfers, setTransfers] = useState<any[]>([]);
  const [consolidatedTb, setConsolidatedTb] = useState<any>(null);
  const [costVariances, setCostVariances] = useState<any[]>([]);
  const [postingRules, setPostingRules] = useState<any[]>([]);
  const [approvalLines, setApprovalLines] = useState<any[]>([]);
  const [laborHours, setLaborHours] = useState<any>(null);
  const [wipRows, setWipRows] = useState<any[]>([]);
  const [subcontracts, setSubcontracts] = useState<any[]>([]);
  const [fxReval, setFxReval] = useState<any>(null);
  const [rbacRows, setRbacRows] = useState<any[]>([]);
  const [threeWayMatches, setThreeWayMatches] = useState<any[]>([]);
  const [batchJobs, setBatchJobs] = useState<any[]>([]);
  const [profitability, setProfitability] = useState<any>(null);
  const [copq, setCopq] = useState<any>(null);
  const [icPairs, setIcPairs] = useState<any[]>([]);
  const [recallLot, setRecallLot] = useState<string>("");
  const [recallResult, setRecallResult] = useState<any>(null);
  const [printDoc, setPrintDoc] = useState<{ type: PrintDocType; docNo: string; partnerName?: string; amount?: number; note?: string } | null>(null);
  const [soGrid, setSoGrid] = useState<Record<string, string>[]>([{ channel: "B2B_CRM", ref: "", qty: "1", price: "10000" }]);
  const [poGrid, setPoGrid] = useState<Record<string, string>[]>([{ poType: "GENERAL", qty: "1", price: "5000" }]);
  const [jeGrid, setJeGrid] = useState<Record<string, string>[]>([
    { accountCode: "1100", debit: "10000", credit: "0", memo: "차변" },
    { accountCode: "4100", debit: "0", credit: "10000", memo: "대변" },
  ]);
  const [salesQuotes, setSalesQuotes] = useState<any[]>([]);
  const [salesReturns, setSalesReturns] = useState<any[]>([]);
  const [pricePolicies, setPricePolicies] = useState<any[]>([]);
  const [prodOrders, setProdOrders] = useState<any[]>([]);
  const [mrpRows, setMrpRows] = useState<any[]>([]);
  const [ecoRows, setEcoRows] = useState<any[]>([]);
  const [sopRows, setSopRows] = useState<any[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
  const [purchaseRequests, setPurchaseRequests] = useState<any[]>([]);
  const [vendorEvals, setVendorEvals] = useState<any[]>([]);
  const [inventoryRows, setInventoryRows] = useState<any[]>([]);
  const [inspections, setInspections] = useState<any[]>([]);
  const [capas, setCapas] = useState<any[]>([]);
  const [udis, setUdis] = useState<any[]>([]);
  const [trialBalance, setTrialBalance] = useState<any[]>([]);
  const [arEntries, setArEntries] = useState<any[]>([]);
  const [apEntries, setApEntries] = useState<any[]>([]);
  const [vatSummary, setVatSummary] = useState<any>(null);
  const [fxRates, setFxRates] = useState<any[]>([]);
  const [costRuns, setCostRuns] = useState<any[]>([]);
  const [approvals, setApprovals] = useState<any[]>([]);
  const [outbox, setOutbox] = useState<any>(null);
  const [inbox, setInbox] = useState<any>(null);
  const [mdmSnap, setMdmSnap] = useState<any>(null);

  const emptyText = token ? "조회된 데이터가 없습니다." : "로그인 후 조회 가능합니다.";

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }

  function recordRecent(entry: RecentEntry) {
    setRecent((prev) => {
      const next = [entry, ...prev.filter((r) => !(r.tab === entry.tab && r.subKey === entry.subKey))].slice(0, 5);
      localStorage.setItem("ax_erp_recent", JSON.stringify(next));
      return next;
    });
  }

  function toggleFavorite(entry: RecentEntry) {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.tab === entry.tab && f.subKey === entry.subKey);
      const next = exists
        ? prev.filter((f) => !(f.tab === entry.tab && f.subKey === entry.subKey))
        : [...prev, entry];
      localStorage.setItem("ax_erp_favorites", JSON.stringify(next));
      return next;
    });
  }

  const isFav = (t: DomainTab, sk: string) =>
    favorites.some((f) => f.tab === t && f.subKey === sk);

  async function loadTab(nextTab: DomainTab, tok?: string) {
    const activeToken = tok ?? token;
    if (!activeToken) return;
    setError("");
    try {
      if (nextTab === "dashboard" || nextTab === "my") {
        const [e, iv, t, a, ap, snap] = await Promise.all([
          erpFetch<any>("/api/v1/dashboard/executive", {}, activeToken),
          erpFetch<any>("/api/v1/dashboard/inventory", {}, activeToken),
          erpFetch<any>("/api/v1/dashboard/trends", {}, activeToken),
          erpFetch<any[]>("/api/v1/pilot/alerts", {}, activeToken),
          erpFetch<any[]>(`/api/v1/approvals?companyCode=${companyCode}&plantCode=${plantCode}`, {}, activeToken),
          erpFetch<any>("/api/v1/mdm/snapshot", {}, activeToken),
        ]);
        setExec(e);
        setInvDash(iv);
        setTrends(t);
        setAlerts(a);
        setApprovals(ap);
        setMdmSnap(snap);
      } else if (nextTab === "sales") {
        const [so, qt, rma, pp, cu, it] = await Promise.all([
          erpFetch<Paged<any>>("/api/v1/sales-orders?page=1&size=50", {}, activeToken),
          erpFetch<any[]>("/api/v1/sales-quotes", {}, activeToken),
          erpFetch<any[]>("/api/v1/sales-returns", {}, activeToken),
          erpFetch<any[]>("/api/v1/sales/price-policies", {}, activeToken),
          erpFetch<any[]>("/api/v1/customers", {}, activeToken).catch(() => []),
          erpFetch<any[]>("/api/v1/items", {}, activeToken).catch(() => []),
        ]);
        setSalesOrders(so.items ?? []);
        setSalesQuotes(qt);
        setSalesReturns(rma);
        setPricePolicies(pp);
        setCustomers(Array.isArray(cu) ? cu : (cu as any)?.items ?? []);
        setItemsRef(Array.isArray(it) ? it : []);
      } else if (nextTab === "production") {
        const [mo, mrp, eco, sop, it, wh, sc] = await Promise.all([
          erpFetch<Paged<any>>("/api/v1/production-orders?page=1&size=50", {}, activeToken),
          erpFetch<any[]>("/api/v1/production/mrp", {}, activeToken),
          erpFetch<any[]>("/api/v1/engineering/eco", {}, activeToken).catch(() => []),
          erpFetch<any[]>("/api/v1/scm/sop", {}, activeToken).catch(() => []),
          erpFetch<any[]>("/api/v1/items", {}, activeToken).catch(() => []),
          erpFetch<any[]>("/api/v1/warehouses", {}, activeToken).catch(() => []),
          erpFetch<any[]>(`/api/v1/production/subcontracts?companyCode=${companyCode}`, {}, activeToken).catch(() => []),
        ]);
        setProdOrders(mo.items ?? []);
        setMrpRows(mrp);
        setEcoRows(Array.isArray(eco) ? eco : []);
        setSopRows(Array.isArray(sop) ? sop : []);
        setItemsRef(Array.isArray(it) ? it : []);
        setWarehousesRef(Array.isArray(wh) ? wh : []);
        setSubcontracts(Array.isArray(sc) ? sc : []);
      } else if (nextTab === "procurement") {
        const [po, pr, ve, inv, vn, it, twm] = await Promise.all([
          erpFetch<Paged<any>>("/api/v1/purchase-orders?page=1&size=50", {}, activeToken),
          erpFetch<any[]>("/api/v1/purchase-requests", {}, activeToken),
          erpFetch<any[]>("/api/v1/vendor-evaluations", {}, activeToken),
          erpFetch<any[]>("/api/v1/inventory", {}, activeToken),
          erpFetch<any[]>("/api/v1/vendors", {}, activeToken).catch(() => []),
          erpFetch<any[]>("/api/v1/items", {}, activeToken).catch(() => []),
          erpFetch<any[]>(`/api/v1/procurement/three-way-match?companyCode=${companyCode}`, {}, activeToken).catch(() => []),
        ]);
        setPurchaseOrders(po.items ?? []);
        setPurchaseRequests(pr);
        setVendorEvals(ve);
        setInventoryRows(inv);
        setVendors(Array.isArray(vn) ? vn : (vn as any)?.items ?? []);
        setItemsRef(Array.isArray(it) ? it : []);
        setThreeWayMatches(Array.isArray(twm) ? twm : []);
      } else if (nextTab === "quality") {
        const [qi, ca, u, it, cq] = await Promise.all([
          erpFetch<any[]>("/api/v1/quality/inspections", {}, activeToken),
          erpFetch<any[]>("/api/v1/quality/capa", {}, activeToken),
          erpFetch<any[]>("/api/v1/trace/udi", {}, activeToken),
          erpFetch<any[]>("/api/v1/items", {}, activeToken).catch(() => []),
          erpFetch<any>("/api/v1/quality/copq", {}, activeToken).catch(() => null),
        ]);
        setInspections(qi);
        setCapas(ca);
        setUdis(u);
        setItemsRef(Array.isArray(it) ? it : []);
        setCopq(cq);
      } else if (nextTab === "finance") {
        const [tb, vat, fx, cr, ar, ap, cp, ctb, cv, it, prl, lh, wip, fxr, pft] = await Promise.all([
          erpFetch<any[]>("/api/v1/finance/trial-balance", {}, activeToken),
          erpFetch<any>("/api/v1/finance/vat-summary", {}, activeToken),
          erpFetch<any[]>("/api/v1/finance/exchange-rates", {}, activeToken),
          erpFetch<any[]>("/api/v1/costing/runs", {}, activeToken),
          erpFetch<any[]>("/api/v1/finance/ar", {}, activeToken).catch(() => []),
          erpFetch<any[]>("/api/v1/finance/ap", {}, activeToken).catch(() => []),
          erpFetch<any[]>(`/api/v1/finance/periods?companyCode=${companyCode}`, {}, activeToken).catch(() => []),
          erpFetch<any>("/api/v1/finance/consolidated-tb", {}, activeToken).catch(() => null),
          erpFetch<any[]>(`/api/v1/costing/variances?companyCode=${companyCode}`, {}, activeToken).catch(() => []),
          erpFetch<any[]>("/api/v1/items", {}, activeToken).catch(() => []),
          erpFetch<any[]>("/api/v1/finance/posting-rules", {}, activeToken).catch(() => []),
          erpFetch<any>("/api/v1/costing/labor-hours", {}, activeToken).catch(() => null),
          erpFetch<any[]>(`/api/v1/costing/wip?companyCode=${companyCode}`, {}, activeToken).catch(() => []),
          erpFetch<any>("/api/v1/finance/fx-revaluation", {}, activeToken).catch(() => null),
          erpFetch<any>("/api/v1/finance/profitability", {}, activeToken).catch(() => null),
        ]);
        setTrialBalance(tb);
        setVatSummary(vat);
        setFxRates(fx);
        setCostRuns(cr);
        setArEntries(Array.isArray(ar) ? ar : []);
        setApEntries(Array.isArray(ap) ? ap : []);
        setClosedPeriods(Array.isArray(cp) ? cp : []);
        setConsolidatedTb(ctb);
        setCostVariances(Array.isArray(cv) ? cv : []);
        setItemsRef(Array.isArray(it) ? it : []);
        setPostingRules(Array.isArray(prl) ? prl : []);
        setLaborHours(lh);
        setWipRows(Array.isArray(wip) ? wip : []);
        setFxReval(fxr);
        setProfitability(pft);
      } else if (nextTab === "logistics") {
        const [so, inv, rma, po, tr, it, wh, ic] = await Promise.all([
          erpFetch<Paged<any>>("/api/v1/sales-orders?page=1&size=50", {}, activeToken),
          erpFetch<any[]>("/api/v1/inventory", {}, activeToken),
          erpFetch<any[]>("/api/v1/sales-returns", {}, activeToken),
          erpFetch<Paged<any>>("/api/v1/purchase-orders?page=1&size=50", {}, activeToken),
          erpFetch<any[]>(`/api/v1/logistics/transfers?companyCode=${companyCode}`, {}, activeToken).catch(() => []),
          erpFetch<any[]>("/api/v1/items", {}, activeToken).catch(() => []),
          erpFetch<any[]>("/api/v1/warehouses", {}, activeToken).catch(() => []),
          erpFetch<any[]>("/api/v1/logistics/intercompany", {}, activeToken).catch(() => []),
        ]);
        setSalesOrders(so.items ?? []);
        setInventoryRows(inv);
        setSalesReturns(rma);
        setPurchaseOrders(po.items ?? []);
        setTransfers(Array.isArray(tr) ? tr : []);
        setItemsRef(Array.isArray(it) ? it : []);
        setWarehousesRef(Array.isArray(wh) ? wh : []);
        setIcPairs(Array.isArray(ic) ? ic : []);
      } else if (nextTab === "hr") {
        const [ap, snap, hr] = await Promise.all([
          erpFetch<any[]>(`/api/v1/approvals?companyCode=${companyCode}&plantCode=${plantCode}`, {}, activeToken),
          erpFetch<any>("/api/v1/mdm/snapshot", {}, activeToken),
          erpFetch<{ employees: any[]; departments: any[] }>("/api/v1/hr/summary", {}, activeToken).catch(() => ({ employees: [], departments: [] })),
        ]);
        setApprovals(ap);
        setMdmSnap(snap);
        setHrSummary(hr);
      } else if (nextTab === "system") {
        const [ap, ob, ib, snap, it, wh, al, apl, rb, bj] = await Promise.all([
          erpFetch<any[]>(
            `/api/v1/approvals?companyCode=${companyCode}&plantCode=${plantCode}`,
            {},
            activeToken,
          ),
          erpFetch<any>("/api/v1/if-monitor/outbox", {}, activeToken),
          erpFetch<any>("/api/v1/if-monitor/inbox", {}, activeToken),
          erpFetch<any>("/api/v1/mdm/snapshot", {}, activeToken),
          erpFetch<any[]>("/api/v1/items", {}, activeToken).catch(() => []),
          erpFetch<any[]>("/api/v1/warehouses", {}, activeToken).catch(() => []),
          erpFetch<any[]>(`/api/v1/system/audit-logs?companyCode=${companyCode}`, {}, activeToken).catch(() => []),
          erpFetch<any[]>("/api/v1/system/approval-lines", {}, activeToken).catch(() => []),
          erpFetch<any[]>("/api/v1/system/rbac-matrix", {}, activeToken).catch(() => []),
          erpFetch<any[]>("/api/v1/system/batch-jobs", {}, activeToken).catch(() => []),
        ]);
        setApprovals(ap);
        setOutbox(ob);
        setInbox(ib);
        setMdmSnap(snap);
        setItemsRef(Array.isArray(it) ? it : []);
        setWarehousesRef(Array.isArray(wh) ? wh : []);
        setAuditLogs(Array.isArray(al) ? al : []);
        setApprovalLines(Array.isArray(apl) ? apl : []);
        setRbacRows(Array.isArray(rb) ? rb : []);
        setBatchJobs(Array.isArray(bj) ? bj : []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  function navigate(nextTab: DomainTab, nextSub?: string) {
    const def = DOMAIN_MENUS.find((d) => d.id === nextTab);
    const resolvedSub = nextSub ?? def?.subItems[0]?.key ?? "overview";
    setTab(nextTab);
    setSubKey(resolvedSub);
    setSelectedObj(null);
    setFilterText("");
    setBellOpen(false);
    setTcodeOpen(false);
    const subDef = def?.subItems.find((s) => s.key === resolvedSub);
    if (subDef) {
      recordRecent({
        tab: nextTab,
        subKey: resolvedSub,
        label: subDef.label,
        code: subDef.tcode ?? subDef.code,
      });
    }
    if (token) void loadTab(nextTab);
  }

  async function runAction(label: string, path: string, body?: Record<string, unknown>) {
    try {
      await erpFetch(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }, token);
      notify(`${label} 완료`);
      await loadTab(tab);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  useEffect(() => {
    try {
      const r = JSON.parse(localStorage.getItem("ax_erp_recent") || "[]");
      if (Array.isArray(r)) setRecent(r);
      const f = JSON.parse(localStorage.getItem("ax_erp_favorites") || "[]");
      if (Array.isArray(f)) setFavorites(f);
      const st = localStorage.getItem("ax_erp_show_tcode");
      if (st === "false") setShowTcode(false);
    } catch {
      // ignore corrupted storage
    }
    const existing = getStoredToken();
    if (existing) setToken(existing);
    consumePkceCallback()
      .then((newTok) => {
        if (newTok) {
          setToken(newTok);
          void loadTab("dashboard", newTok);
        } else if (existing) {
          void loadTab("dashboard", existing);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : String(err)));
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setTcodeOpen((v) => !v);
      } else if (e.key === "Escape") {
        setTcodeOpen(false);
        setBellOpen(false);
        setSettingsOpen(false);
        setGuideOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!token) return;
    void loadTab(tab);
    void erpFetch<{ outboxDlq: number; pendingReopen: number; unresolvedChecks: number; totalCount: number }>(
      `/api/v1/system/ops-alerts?companyCode=${encodeURIComponent(companyCode)}`,
      {},
      token,
    )
      .then((res) => setOpsAlerts(res))
      .catch(() => undefined);
    notify(`Context 전환: ${companyCode} · ${plantCode} · ${period}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyCode, plantCode, period, token]);

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !question.trim()) return;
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

  const activeMenu = DOMAIN_MENUS.find((d) => d.id === tab);
  const activeSub = activeMenu?.subItems.find((s) => s.key === subKey);
  const byFilter = (rows: any[]) =>
    !filterText
      ? rows
      : rows.filter((r) => JSON.stringify(r).toLowerCase().includes(filterText.toLowerCase()));

  const tcodeMatches = ALL_SUB_ITEMS.filter(
    (x) =>
      !tcodeQuery.trim() ||
      x.code.toLowerCase().includes(tcodeQuery.toLowerCase()) ||
      x.label.toLowerCase().includes(tcodeQuery.toLowerCase()),
  );

  return (
    <div className="min-h-screen bg-slate-100">
      {/* 1단: GNB 헤더 (60px, #111b3d) */}
      <header className="flex h-[60px] items-center justify-between bg-gnb px-4 text-white">
        <div className="flex items-center gap-2.5">
          <strong className="whitespace-nowrap text-base tracking-tight">AX-ERP</strong>
          <span className="whitespace-nowrap rounded bg-blue-500/30 px-2 py-0.5 text-[11px] font-semibold">
            ERP HQ
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-xs">
          {/* T-Code 검색 (Ctrl+K) */}
          {showTcode && (
            <button
              type="button"
              onClick={() => setTcodeOpen(true)}
              className="hidden items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs hover:bg-white/20 lg:flex"
            >
              <span className="rounded bg-blue-500/40 px-1.5 py-0.5 text-[10px] font-bold">T-Code</span>
              <Search className="h-3.5 w-3.5 opacity-75" />
              <span className="opacity-75">VA01, ME21N, FB50...</span>
              <kbd className="rounded bg-black/25 px-1.5 py-0.5 text-[10px]">Ctrl+K</kbd>
            </button>
          )}

          <a
            href="http://127.0.0.1:3010/"
            className="flex items-center gap-1 whitespace-nowrap rounded bg-white/10 px-2.5 py-1.5 font-semibold hover:bg-white/20"
          >
            <Home className="h-3.5 w-3.5" />
            AX-EP
          </a>

          <button
            type="button"
            aria-label="사용자 가이드"
            title="사용자 가이드 (E2E 시나리오 · Playbook · 사용설명서)"
            onClick={() => {
              setGuideOpen(true);
              setBellOpen(false);
              setSettingsOpen(false);
              setContextOpen(false);
            }}
            className="flex items-center gap-1 whitespace-nowrap rounded bg-white/10 px-2.5 py-1.5 font-semibold hover:bg-white/20"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">사용자 가이드</span>
          </button>

          <div className="relative">
            <button
              type="button"
              aria-label="알림 센터"
              onClick={() => {
                setBellOpen((v) => !v);
                setSettingsOpen(false);
                setContextOpen(false);
              }}
              className="relative rounded p-1.5 hover:bg-white/10"
            >
              <Bell className="h-4 w-4" />
              {alerts.length + (opsAlerts?.totalCount ?? 0) > 0 && (
                <span className="absolute -right-0.5 -top-0.5 rounded-full bg-red-500 px-1 text-[10px] font-bold">
                  {alerts.length + (opsAlerts?.totalCount ?? 0)}
                </span>
              )}
            </button>
            {bellOpen && (
              <div className="absolute right-0 top-10 z-30 w-80 rounded-xl border border-slate-200 bg-white p-3 text-slate-900 shadow-lg">
                <button
                  type="button"
                  onClick={() => navigate("system", "audit")}
                  className="mb-2 flex w-full items-center justify-between gap-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800 hover:bg-amber-100"
                >
                  <span className="font-bold">운영 경보 ({opsAlerts?.totalCount ?? 0})</span>
                  <span>
                    DLQ {opsAlerts?.outboxDlq ?? 0} · 재오픈 {opsAlerts?.pendingReopen ?? 0} · 점검 {opsAlerts?.unresolvedChecks ?? 0} →
                  </span>
                </button>
                <div className="mb-2 flex items-center justify-between text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      setBellOpen(false);
                      setTab("dashboard");
                      setSubKey("alerts");
                      setSelectedObj(null);
                    }}
                    className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-tabactive hover:bg-blue-100"
                  >
                    알림센터 전체 보기 →
                  </button>
                  <span>업무 이상 알림 ({alerts.length})</span>
                  <button
                    type="button"
                    onClick={() => navigate("dashboard", "alerts")}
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

          <div className="relative">
            <button
              type="button"
              aria-label="환경 설정"
              title="환경 설정"
              onClick={() => {
                const next = !settingsOpen;
                setSettingsOpen(next);
                setBellOpen(false);
                setContextOpen(false);
                if (next && token) {
                  void erpFetch<{ version?: string; erpTableCount?: number; outboxDlq?: number }>(
                    "/api/v1/system/runtime-status",
                    {},
                    token,
                  )
                    .then((res) => setRuntimeStatus(res))
                    .catch(() => undefined);
                }
              }}
              className="rounded p-1.5 hover:bg-white/10"
            >
              <Settings className="h-4 w-4" />
            </button>
            {settingsOpen && (
              <div className="absolute right-0 top-10 z-30 w-64 rounded-xl border border-slate-200 bg-white p-3.5 text-slate-900 shadow-lg">
                <div className="mb-2.5 text-xs font-bold text-slate-800">환경 설정</div>
                <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-slate-700">
                  <span>T-Code 보이기</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={showTcode}
                    aria-label="T-Code 보이기 토글"
                    onClick={() => {
                      const next = !showTcode;
                      setShowTcode(next);
                      localStorage.setItem("ax_erp_show_tcode", String(next));
                    }}
                    className={`relative h-5 w-9 rounded-full transition-colors ${
                      showTcode ? "bg-tabactive" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                        showTcode ? "left-4" : "left-0.5"
                      }`}
                    />
                  </button>
                </label>
                <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-700">
                    <span>시스템 상태</span>
                    <ApiHealthBadge />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-700">
                    <span>단축키 도움말</span>
                    <ShortcutHintBadge />
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded bg-slate-50 px-2 py-1 text-[10px] text-slate-600">
                    <span>런타임</span>
                    <span>
                      {runtimeStatus
                        ? `v${runtimeStatus.version ?? "0.1.0"} · ${runtimeStatus.erpTableCount ?? 0}T · DLQ ${runtimeStatus.outboxDlq ?? 0}`
                        : "조회 대기"}
                    </span>
                  </div>
                </div>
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
              className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white/10 px-2.5 py-1 hover:bg-white/20"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-500 text-[11px] font-bold">
                {(profile?.name ?? "U").slice(0, 1).toUpperCase()}
              </span>
              <span>{profile?.name ?? "사용자"}</span>
              <span className="opacity-70">▾</span>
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
          onClick={() => navigate("dashboard", "overview")}
          aria-label="홈"
          title="홈"
          className="flex h-full items-center px-3 hover:bg-tabhover"
        >
          <Home className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => navigate("my", "favorites")}
          className={`flex h-full items-center gap-1 whitespace-nowrap px-3 text-[0.9rem] font-bold hover:bg-tabhover ${
            tab === "my" ? "bg-tabactive" : ""
          }`}
        >
          <Star className="h-3.5 w-3.5" />
          MY
        </button>
        {DOMAIN_MENUS.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-current={tab === m.id ? "page" : undefined}
            onClick={() => navigate(m.id)}
            className={`h-full whitespace-nowrap px-4 text-[0.9rem] font-bold hover:bg-tabhover ${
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

      {/* 최근 접속 메뉴 5개 바 (STD-UI-01) */}
      <div className="flex min-h-[38px] items-center gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-1.5 text-xs">
        <span className="whitespace-nowrap font-semibold text-slate-500">최근 접속 메뉴</span>
        {recent.length === 0 ? (
          <span className="text-slate-400">메뉴 이동 시 최근 5개 화면이 여기에 표시됩니다.</span>
        ) : (
          recent.map((r) => (
            <button
              key={`${r.tab}-${r.subKey}`}
              type="button"
              onClick={() => navigate(r.tab, r.subKey)}
              className="whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-slate-700 hover:border-tabactive hover:bg-blue-50"
            >
              <span className="mr-1 text-[10px] font-bold text-slate-400">AX-ERP</span>
              {r.label}
            </button>
          ))
        )}
      </div>

      {/* 3단: 접이식 사이드바(업무코드 트리 + 아이콘 레일) + 본문 */}
      <div className="flex min-h-[calc(100vh-150px)]">
        <aside
          className={`flex shrink-0 flex-col border-r border-slate-200 bg-white transition-all ${
            sidebarOpen ? "w-60" : "w-14"
          }`}
        >
          <div className="relative flex h-11 items-center justify-between bg-tabbar px-3 text-xs font-semibold text-white">
            {sidebarOpen && (
              <button
                type="button"
                aria-expanded={contextOpen}
                aria-label="법인 · 공장 · 기간 선택"
                onClick={() => {
                  setContextOpen((v) => !v);
                  setBellOpen(false);
                  setSettingsOpen(false);
                }}
                className="flex min-w-0 flex-1 items-center justify-between gap-1 rounded px-1.5 py-1 text-left transition-colors hover:bg-white/10"
              >
                <span className="truncate">{companyCode} · {plantCode} · {period}</span>
                <span className="shrink-0 opacity-75">▾</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSidebarOpen((v) => !v);
                setContextOpen(false);
              }}
              aria-label="사이드바 토글"
              title={sidebarOpen ? "사이드바 접기" : "사이드바 펼치기"}
              className="ml-1 shrink-0 rounded p-1 hover:bg-white/10"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" />
              )}
            </button>
            {sidebarOpen && contextOpen && (
              <div className="absolute left-2 right-2 top-12 z-30 space-y-2.5 rounded-xl border border-slate-200 bg-white p-3 text-xs font-normal text-slate-800 shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">작업 컨텍스트</span>
                  <button
                    type="button"
                    aria-label="컨텍스트 닫기"
                    onClick={() => setContextOpen(false)}
                    className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-500">법인</span>
                  <select
                    value={companyCode}
                    onChange={(e) => setCompanyCode(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-tabactive"
                  >
                    <option value="AX">AX 법인</option>
                    <option value="DEMO">DEMO 법인</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-500">공장</span>
                  <select
                    value={plantCode}
                    onChange={(e) => setPlantCode(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-tabactive"
                  >
                    <option value="P01">P01 본공장</option>
                    <option value="P02">P02 제2공장</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-500">회계 기간</span>
                  <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
                    <Calendar className="mr-1.5 h-3.5 w-3.5 text-slate-500" />
                    <input
                      type="month"
                      value={period}
                      onChange={(e) => setPeriod(e.target.value)}
                      className="w-full bg-transparent text-xs text-slate-900 outline-none"
                    />
                  </div>
                </label>
              </div>
            )}
          </div>
          {!sidebarOpen ? (
            <ul className="space-y-1 p-2">
              {DOMAIN_MENUS.map((m) => {
                const Icon = TAB_ICONS[m.id];
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      title={m.label}
                      onClick={() => navigate(m.id)}
                      className={`flex w-full justify-center rounded-lg p-2 ${
                        tab === m.id ? "bg-blue-50 text-tabactive" : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="p-3 text-xs">
              <div className="mb-2 font-bold text-slate-500">
                {activeMenu ? `${activeMenu.label} 업무` : "즐겨찾기"}
              </div>
              <ul className="space-y-1">
                {(activeMenu?.subItems ?? []).map((s) => {
                  const fav = isFav(tab, s.key);
                  return (
                    <li key={s.key} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => navigate(tab, s.key)}
                        className={`flex flex-1 items-center gap-2 rounded-lg px-2 py-2 text-left ${
                          subKey === s.key
                            ? "bg-blue-50 font-semibold text-tabactive"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {showTcode && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                            {s.code}
                          </span>
                        )}
                        <span className="truncate">{s.label}</span>
                      </button>
                      <button
                        type="button"
                        title={fav ? "즐겨찾기 해제" : "즐겨찾기 추가"}
                        onClick={() =>
                          toggleFavorite({ tab, subKey: s.key, label: s.label, code: s.tcode ?? s.code })
                        }
                        className={`p-1 ${fav ? "text-amber-500" : "text-slate-300 hover:text-amber-400"}`}
                      >
                        <Star className="h-3.5 w-3.5 fill-current" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          <div className="mt-auto border-t border-slate-200 bg-slate-50/80 p-2">
            {!sidebarOpen ? (
              <button
                type="button"
                aria-label="Playbook 가이드 열기"
                title="Playbook · 시나리오 · 사용설명서"
                onClick={() => {
                  setGuideTab("playbook");
                  setGuideOpen(true);
                  setBellOpen(false);
                  setSettingsOpen(false);
                  setContextOpen(false);
                }}
                className="flex w-full items-center justify-center rounded-lg bg-indigo-50 p-2 text-indigo-700 transition-colors hover:bg-indigo-100"
              >
                <BookOpen className="h-4 w-4" />
              </button>
            ) : (
              <div className="space-y-1">
                <div className="px-2 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  가이드 · 실행
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setGuideTab("playbook");
                    setGuideOpen(true);
                    setBellOpen(false);
                    setSettingsOpen(false);
                    setContextOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg bg-indigo-50 px-2.5 py-1.5 text-left text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
                >
                  <span className="flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5" />
                    Playbook
                  </span>
                  <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-indigo-600">
                    {PLAYBOOKS.length}
                  </span>
                </button>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setGuideTab("scenarios");
                      setGuideOpen(true);
                      setBellOpen(false);
                      setSettingsOpen(false);
                      setContextOpen(false);
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-100"
                  >
                    시나리오 ({E2E_SCENARIOS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGuideTab("manual");
                      setGuideOpen(true);
                      setBellOpen(false);
                      setSettingsOpen(false);
                      setContextOpen(false);
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-100"
                  >
                    사용설명서 ({MANUAL_TOPICS.length})
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>

        <main className="min-w-0 flex-1 space-y-4 p-5">
          {/* 브레드크럼 + 역할 배지 (:5183 동일) */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div>
              {tab === "my"
                ? "MY > 즐겨찾기"
                : `${activeMenu?.label ?? ""} > ${activeSub?.label ?? ""}${activeSub?.tcode ? ` (${activeSub.tcode})` : ""}`}
            </div>
            <div className="flex items-center gap-2">
              {toast && (
                <span className="rounded-full bg-emerald-100 px-3 py-1 font-semibold text-emerald-800">
                  {toast}
                </span>
              )}
              <Monitor className="h-3.5 w-3.5 text-slate-400" />
              <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-[11px] font-bold text-purple-700">
                {profile?.role ?? "관리자"}
              </span>
            </div>
          </div>

          {/* 서브탭 바 (:5183 스타일) */}
          {activeMenu && activeMenu.subItems.length > 1 && (
            <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
              {activeMenu.subItems.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => navigate(tab, s.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    subKey === s.key
                      ? "bg-tabactive text-white"
                      : "bg-white text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          {!token && (
            <div className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <div>
                상단 <strong>SSO 로그인</strong>(Keycloak PKCE) 또는 Bearer JWT 입력 후{" "}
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
                <button type="submit" className="rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white">
                  토큰 적용
                </button>
              </form>
            </div>
          )}

          {selectedObj && (
            <TabbedObjectPage
              title={selectedObj.title}
              docStatus={selectedObj.docStatus}
              approvalStatus={selectedObj.approvalStatus}
              data={selectedObj.data}
              onBack={() => setSelectedObj(null)}
            />
          )}

          {/* MY 즐겨찾기 */}
          {!selectedObj && tab === "my" && (
            <ListReport
              title="내 즐겨찾기 메뉴"
              filterText={filterText}
              onFilterChange={setFilterText}
              rows={byFilter(favorites)}
              rowKey={(r) => `${r.tab}-${r.subKey}`}
              onSelectRow={(r) => navigate(r.tab, r.subKey)}
              emptyMessage="좌측 메뉴 옆 별표(★)를 눌러 자주 쓰는 화면을 고정하세요."
              columns={[
                { key: "c", header: "T-Code", render: (r) => r.code },
                { key: "l", header: "메뉴명", render: (r) => r.label },
              ]}
            />
          )}

          {/* 1. 대시보드 (:5183 Pin-to-Pin — 주요 KPI 7카드 + 메뉴 8타일) */}
          {!selectedObj && tab === "dashboard" && (
            <>
              {(subKey === "overview" || subKey === "alerts") && (
                <div>
                  {subKey === "alerts" && <AlertCenterPanel token={token} companyCode={companyCode} />}
                  <OpsSummaryCard
                    token={token}
                    companyCode={companyCode}
                    onNavigate={(nextTab, nextSub) => navigate(nextTab, nextSub)}
                  />
                  <div className="mb-2.5 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900">주요 KPI</h2>
                    <div className="flex items-center gap-2">
                      <AutoRefreshToggle onTick={() => void loadTab(tab)} />
                      <button
                        type="button"
                        onClick={() =>
                          downloadCsv(
                            `kpi-summary-${companyCode}-${period}.csv`,
                            ["지표", "값"],
                            [
                              ["미결 수주", exec?.openSalesOrders ?? 0],
                              ["미결 발주", exec?.openPurchaseOrders ?? 0],
                              ["승인 대기", token ? approvals.filter((a) => a.status === "PENDING").length : 0],
                              ["등록 품목수", mdmSnap?.counts.items ?? 0],
                              ["매출채권(AR)", exec?.openArAmount ?? 0],
                              ["매입채무(AP)", exec?.openApAmount ?? 0],
                            ],
                          )
                        }
                        className="rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        KPI CSV
                      </button>
                      <span className="text-xs text-slate-400">기준: 현재</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                    {[
                      {
                        label: "미결 수주",
                        value: exec ? exec.openSalesOrders : "-",
                        unit: "건",
                        status: !exec ? "정상" : exec.openSalesOrders > 20 ? "주의" : "정상",
                        sub: exec ? `↗ +${exec.openSalesOrders}건` : "기준: 현재",
                      },
                      {
                        label: "미결 발주",
                        value: exec ? exec.openPurchaseOrders : "-",
                        unit: "건",
                        status: !exec ? "정상" : exec.openPurchaseOrders > 10 ? "위험" : exec.openPurchaseOrders > 0 ? "주의" : "정상",
                        sub: exec ? `↗ +${exec.openPurchaseOrders}건` : "기준: 현재",
                      },
                      {
                        label: "승인 대기",
                        value: token ? approvals.filter((a) => a.status === "PENDING").length : "-",
                        unit: "건",
                        status: "정상",
                        sub: "— ±0건",
                      },
                      {
                        label: "등록 품목수",
                        value: mdmSnap ? mdmSnap.counts.items : "-",
                        unit: "개",
                        status: "정상",
                        sub: mdmSnap ? `— ${mdmSnap.counts.items}개` : "기준: 현재",
                      },
                      {
                        label: "매출채권 (AR)",
                        value: exec ? Number(exec.openArAmount).toLocaleString("ko-KR") : "-",
                        unit: "원",
                        status: "정상",
                        sub: "— 기준: 현재",
                      },
                      {
                        label: "매입채무 (AP)",
                        value: exec ? Number(exec.openApAmount).toLocaleString("ko-KR") : "-",
                        unit: "원",
                        status: "정상",
                        sub: "— 기준: 현재",
                      },
                      {
                        label: "LOT 정합성 불일치",
                        value: invDash ? invDash.inconsistentLotCount : "-",
                        unit: "건",
                        status: invDash && invDash.inconsistentLotCount > 0 ? "위험" : "정상",
                        sub: invDash ? `— ${invDash.inconsistentLotCount}건` : "— ±0건",
                      },
                    ].map((k) => {
                      const isDanger = k.status === "위험";
                      const isWarn = k.status === "주의";
                      const dotColor = isDanger ? "bg-red-500" : isWarn ? "bg-amber-400" : "bg-emerald-500";
                      const borderB = isDanger ? "border-b-red-500" : isWarn ? "border-b-amber-400" : "border-b-emerald-500";
                      const badge = isDanger
                        ? "bg-red-50 text-red-600 border-red-200"
                        : isWarn
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200";
                      return (
                        <button
                          key={k.label}
                          type="button"
                          onClick={() => {
                            const target: Record<string, [DomainTab, string]> = {
                              "미결 수주": ["sales", "orders"],
                              "미결 발주": ["procurement", "orders"],
                              "승인 대기": ["dashboard", "approvals"],
                              "등록 품목수": ["system", "master"],
                              "매출채권 (AR)": ["finance", "arap"],
                              "매입채무 (AP)": ["finance", "arap"],
                              "LOT 정합성 불일치": ["logistics", "hubstock"],
                            };
                            const hit = target[k.label];
                            if (hit) {
                              setTab(hit[0]);
                              setSubKey(hit[1]);
                              setSelectedObj(null);
                            }
                          }}
                          className={`rounded-xl border border-slate-200 border-b-[3px] ${borderB} bg-white p-4 text-left shadow-sm transition hover:border-tabactive hover:shadow`}
                        >
                          <div className="flex items-center justify-between text-xs text-slate-500">
                            <span>{k.label}</span>
                            <span className={`h-2 w-2 rounded-full ${dotColor}`} />
                          </div>
                          <div className="mt-2 flex items-baseline gap-1">
                            <span className="text-2xl font-bold tabular-nums text-slate-900">{k.value}</span>
                            <span className="text-xs text-slate-500">{k.unit}</span>
                          </div>
                          <div className="mt-3 flex items-center justify-between text-[11px]">
                            <span className="text-slate-400">{k.sub}</span>
                            <span className={`rounded border px-1.5 py-0.5 font-semibold ${badge}`}>
                              {k.status}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {subKey === "overview" && (
                <div>
                  <h2 className="mb-2.5 text-sm font-bold text-slate-900">메뉴</h2>
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
                    {[
                      { label: "기준정보", sub: "품목·거래처", Icon: Database, cls: "bg-purple-50 border-purple-200 text-purple-700", t: "system" as DomainTab, sk: "mdm" },
                      { label: "영업", sub: "수주·출하·매출", Icon: TrendingUp, cls: "bg-blue-50 border-blue-200 text-blue-700", t: "sales" as DomainTab, sk: "orders" },
                      { label: "구매", sub: "발주·입고·매입", Icon: ShoppingBag, cls: "bg-emerald-50 border-emerald-200 text-emerald-700", t: "procurement" as DomainTab, sk: "po" },
                      { label: "생산", sub: "작업지시·실적", Icon: Factory, cls: "bg-amber-50 border-amber-200 text-amber-700", t: "production" as DomainTab, sk: "orders" },
                      { label: "재고", sub: "재고·LOT·이동", Icon: Box, cls: "bg-cyan-50 border-cyan-200 text-cyan-700", t: "procurement" as DomainTab, sk: "inventory" },
                      { label: "품질", sub: "검사·부적합", Icon: CheckSquare, cls: "bg-rose-50 border-rose-200 text-rose-700", t: "quality" as DomainTab, sk: "inspections" },
                      { label: "물류", sub: "출하·배송", Icon: Truck, cls: "bg-slate-50 border-slate-200 text-slate-700", t: "sales" as DomainTab, sk: "returns" },
                      { label: "SCM", sub: "수요·공급 관제", Icon: Sparkles, cls: "bg-indigo-50 border-indigo-200 text-indigo-700", t: "production" as DomainTab, sk: "mrp" },
                    ].map(({ label, sub, Icon, cls, t, sk }) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => navigate(t, sk)}
                        className={`flex flex-col items-center justify-center rounded-xl border p-4 text-center transition hover:shadow-md ${cls}`}
                      >
                        <Icon className="mb-2 h-5 w-5" />
                        <span className="text-sm font-bold">{label}</span>
                        <span className="mt-0.5 text-[11px] opacity-75">{sub}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {subKey === "overview" && trends && trends.salesTrend.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="mb-3 text-sm font-bold">월별 매출 Trend</h2>
                  <div className="space-y-2">
                    {(() => {
                      const maxVal = Math.max(1, ...trends.salesTrend.map((r: any) => Math.abs(Number(r.value) || 0)));
                      return trends.salesTrend.map((r: any) => (
                        <div key={r.period} className="grid grid-cols-[72px_1fr_110px] items-center gap-3 text-xs">
                          <span className="font-medium text-slate-600">{r.period}</span>
                          <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                            <div className="h-full bg-tabactive" style={{ width: `${(Math.abs(Number(r.value) || 0) / maxVal) * 100}%` }} />
                          </div>
                          <span className="text-right tabular-nums">{Number(r.value).toLocaleString("ko-KR")}</span>
                        </div>
                      ));
                    })()}
                  </div>
                </div>
              )}

              {(subKey === "overview" || subKey === "alerts") && (
                <ListReport
                  title="Pilot 이상 알림 Worklist"
                  filterText={filterText}
                  onFilterChange={setFilterText}
                  rows={byFilter(alerts)}
                  rowKey={(r) => `${r.category}-${r.message}`}
                  emptyMessage={emptyText}
                  onExportCsv={() =>
                    downloadCsv("pilot-alerts.csv", ["등급", "영역", "내용"], alerts.map((a) => [a.severity, a.category, a.message]))
                  }
                  columns={[
                    {
                      key: "severity",
                      header: "등급",
                      render: (r) => (
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${r.severity === "HIGH" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}>
                          {r.severity}
                        </span>
                      ),
                    },
                    { key: "category", header: "영역", render: (r) => r.category },
                    { key: "message", header: "내용", render: (r) => r.message },
                  ]}
                />
              )}

              {(subKey === "overview" || subKey === "copilot") && (
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="mb-3 text-sm font-bold text-slate-900">AI Agent Copilot</h2>
                  <form onSubmit={handleAsk} className="flex gap-2">
                    <input
                      value={question}
                      disabled={!token}
                      onChange={(e) => setQuestion(e.target.value)}
                      placeholder={token ? "매출 현황, 부족 자재, 양품률, 미수금 질의" : "로그인 후 이용 가능합니다"}
                      className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-100"
                    />
                    <button
                      type="submit"
                      disabled={!token}
                      className="shrink-0 whitespace-nowrap rounded-lg bg-tabactive px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      질문
                    </button>
                  </form>
                  {copilotReply && (
                    <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-800">{copilotReply}</p>
                  )}
                </div>
              )}
            </>
          )}

          {/* 2. 영업·수주 */}
          {!selectedObj && tab === "sales" && subKey === "orders" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
                <span className="mr-1 text-xs font-bold text-slate-600">주문 채널</span>
                <button
                  type="button"
                  onClick={() => setChannelFilter("ALL")}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    channelFilter === "ALL"
                      ? "bg-tabactive text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  전체
                </button>
                {["B2B_CRM", "B2B_PRM", "B2C", "ONLINE", "D2C"].map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setChannelFilter(ch)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      channelFilter === ch
                        ? "bg-tabactive text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {ch}
                    <span className="ml-1 opacity-75">
                      {salesOrders.filter((r) => (r.channel ?? "B2B_CRM") === ch).length}
                    </span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCreateForm(createForm === "so" ? "" : "so")}
                  className="ml-auto rounded-lg bg-tabactive px-3 py-1 text-xs font-semibold text-white hover:brightness-110"
                >
                  {createForm === "so" ? "등록 닫기" : "+ 수주 등록"}
                </button>
              </div>
              {createForm === "so" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const custId = formState.soCustomer || customers[0]?.id;
                    const item = itemsRef.find((i) => i.itemId === formState.soItem) || itemsRef[0];
                    if (!custId || !item) return setError("고객과 품목을 먼저 선택하세요.");
                    void runAction("수주 등록", "/api/v1/sales-orders", {
                      customerId: custId,
                      companyCode,
                      channel: formState.soChannel || "B2B_CRM",
                      channelRefNo: formState.soRef || undefined,
                      currency: "KRW",
                      lines: [{ lineNo: 1, itemId: item.itemId, quantity: Number(formState.soQty || 1), uom: item.baseUom || "EA", unitPrice: Number(formState.soPrice || 0) }],
                    }).then(() => setCreateForm(""));
                  }}
                  className="grid grid-cols-2 gap-2.5 rounded-xl border border-blue-200 bg-blue-50/40 p-4 text-xs md:grid-cols-6"
                >
                  <select value={formState.soCustomer || ""} onChange={(e) => setFormState((s) => ({ ...s, soCustomer: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                    {customers.map((c) => <option key={c.id} value={c.id}>{c.customerName}</option>)}
                  </select>
                  <select value={formState.soItem || ""} onChange={(e) => setFormState((s) => ({ ...s, soItem: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                    {itemsRef.map((it) => <option key={it.itemId} value={it.itemId}>{it.itemCode} {it.itemName}</option>)}
                  </select>
                  <select value={formState.soChannel || "B2B_CRM"} onChange={(e) => setFormState((s) => ({ ...s, soChannel: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                    {["B2B_CRM", "B2B_PRM", "B2C", "ONLINE", "D2C"].map((ch) => <option key={ch} value={ch}>{ch}</option>)}
                  </select>
                  <input placeholder="채널참조번호" value={formState.soRef || ""} onChange={(e) => setFormState((s) => ({ ...s, soRef: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5" />
                  <input type="number" min="1" placeholder="수량" value={formState.soQty || "1"} onChange={(e) => setFormState((s) => ({ ...s, soQty: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5" />
                  <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 font-semibold text-white disabled:opacity-50">수주 저장</button>
                </form>
              )}
              <SmartGrid
                title="수주 다중행 빠른 입력 (SD-001 · 더존형 SmartGrid)"
                hint="Excel에서 [채널, 참조번호, 수량, 단가] 복사 후 붙여넣기(Ctrl+V) · Enter/방향키 이동"
                columns={[
                  { key: "channel", label: "채널", placeholder: "B2B_CRM" },
                  { key: "ref", label: "채널참조번호", placeholder: "EXT-001" },
                  { key: "qty", label: "수량", type: "number", align: "right" },
                  { key: "price", label: "단가", type: "number", align: "right" },
                ]}
                rows={soGrid}
                onChange={setSoGrid}
                disabled={!token}
                onSave={async (rows) => {
                  const custId = customers[0]?.id;
                  const item = itemsRef[0];
                  if (!custId || !item) return setError("고객과 품목이 로드된 후 실행하세요.");
                  for (const r of rows) {
                    await erpFetch("/api/v1/sales-orders", {
                      method: "POST",
                      body: JSON.stringify({
                        customerId: custId,
                        companyCode,
                        channel: (r.channel || "B2B_CRM").toUpperCase(),
                        channelRefNo: r.ref || undefined,
                        currency: "KRW",
                        lines: [{ lineNo: 1, itemId: item.itemId, quantity: Number(r.qty || 1), uom: item.baseUom || "EA", unitPrice: Number(r.price || 0) }],
                      }),
                    }, token);
                  }
                  notify(`수주 일괄 등록 완료 (${rows.length}건)`);
                  await loadTab("sales");
                }}
              />
              <ContractPricePanel token={token} companyCode={companyCode} />
              <CreditLimitPanel token={token} companyCode={companyCode} />
              <ListReport
                title="수주 목록 (SD-001 · 전채널 통합)"
                filterText={filterText}
                onFilterChange={setFilterText}
                bulkActions={[
                  {
                    label: "선택 CSV",
                    onClick: (sel) =>
                      downloadCsv(
                        "selected-sales-orders.csv",
                        ["수주번호", "채널", "통화", "상태"],
                        sel.map((r) => [r.orderNo, r.channel ?? "B2B_CRM", r.currency, r.status]),
                      ),
                  },
                ]}
                rows={byFilter(
                  channelFilter === "ALL"
                    ? salesOrders
                    : salesOrders.filter((r) => (r.channel ?? "B2B_CRM") === channelFilter),
                )}
                rowKey={(r) => r.id}
                onSelectRow={(r) => setSelectedObj({ title: r.orderNo, docStatus: r.status, approvalStatus: r.approvalStatus, data: r })}
                emptyMessage={emptyText}
                onExportCsv={() =>
                  downloadCsv(
                    "sales-orders.csv",
                    ["수주번호", "채널", "채널참조번호", "법인", "상태", "통화"],
                    salesOrders.map((r) => [r.orderNo, r.channel ?? "B2B_CRM", r.channelRefNo ?? "", r.companyCode, r.status, r.currency]),
                  )
                }
                columns={[
                  { key: "no", header: "수주번호", render: (r) => r.orderNo },
                  {
                    key: "ch",
                    header: "채널",
                    render: (r) => {
                      const ch = r.channel ?? "B2B_CRM";
                      const badge: Record<string, string> = {
                        B2B_CRM: "bg-indigo-100 text-indigo-800",
                        B2B_PRM: "bg-violet-100 text-violet-800",
                        B2C: "bg-emerald-100 text-emerald-800",
                        ONLINE: "bg-sky-100 text-sky-800",
                        D2C: "bg-amber-100 text-amber-800",
                      };
                      return (
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${badge[ch] ?? "bg-slate-100 text-slate-700"}`}>
                          {ch}
                        </span>
                      );
                    },
                  },
                  { key: "ref", header: "채널참조", render: (r) => r.channelRefNo ?? r.customerPoNo ?? "-" },
                  { key: "cc", header: "법인", render: (r) => r.companyCode },
                  { key: "st", header: "상태", render: (r) => <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-800">{r.status}</span> },
                  { key: "cur", header: "통화", render: (r) => r.currency },
                  {
                    key: "act",
                    header: "액션",
                    render: (r) => (
                      <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                        {r.status === "DRAFT" && (
                          <>
                            <button type="button" onClick={() => void runAction("수주 확정", `/api/v1/sales-orders/${r.id}/confirm`, { warehouseCode: "WH-01" })} className="rounded bg-tabactive px-2 py-1 text-[11px] text-white">확정</button>
                            <button type="button" onClick={() => void runAction("수주 취소", `/api/v1/sales-orders/${r.id}/cancel`)} className="rounded bg-slate-200 px-2 py-1 text-[11px] text-slate-700">취소</button>
                          </>
                        )}
                        {r.status === "ISSUED" && (
                          <button type="button" onClick={() => void runAction("송장 청구", `/api/v1/invoices`, { salesOrderId: r.id })} className="rounded bg-emerald-600 px-2 py-1 text-[11px] text-white">청구</button>
                        )}
                        <button type="button" onClick={() => setPrintDoc({ type: "STATEMENT", docNo: r.orderNo, partnerName: r.companyCode, amount: 0 })} className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-50">거래명세서 인쇄</button>
                      </div>
                    ),
                  },
                ]}
              />
            </div>
          )}
          {!selectedObj && tab === "sales" && subKey === "quotes" && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button type="button" onClick={() => setCreateForm(createForm === "qt" ? "" : "qt")} className="rounded-lg bg-tabactive px-3 py-1.5 text-xs font-semibold text-white">
                  {createForm === "qt" ? "등록 닫기" : "+ 견적 등록"}
                </button>
              </div>
              {createForm === "qt" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const custId = formState.qtCustomer || customers[0]?.id;
                    if (!custId) return setError("고객을 먼저 선택하세요.");
                    void runAction("견적 등록", "/api/v1/sales-quotes", {
                      customerId: custId,
                      companyCode,
                      currency: formState.qtCur || "KRW",
                      totalAmount: Number(formState.qtAmt || 0),
                    }).then(() => setCreateForm(""));
                  }}
                  className="grid grid-cols-2 gap-2.5 rounded-xl border border-blue-200 bg-blue-50/40 p-4 text-xs md:grid-cols-4"
                >
                  <select value={formState.qtCustomer || ""} onChange={(e) => setFormState((s) => ({ ...s, qtCustomer: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                    {customers.map((c) => <option key={c.id} value={c.id}>{c.customerName}</option>)}
                  </select>
                  <input placeholder="통화 (KRW)" value={formState.qtCur || "KRW"} onChange={(e) => setFormState((s) => ({ ...s, qtCur: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5" />
                  <input type="number" min="0" placeholder="견적금액" value={formState.qtAmt || ""} onChange={(e) => setFormState((s) => ({ ...s, qtAmt: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5" />
                  <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 font-semibold text-white disabled:opacity-50">견적 저장</button>
                </form>
              )}
              <ListReport title="견적 목록 (SD-002)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(salesQuotes)} rowKey={(r) => r.id} emptyMessage={emptyText} onExportCsv={() => downloadCsv("quotes.csv", ["견적번호", "금액", "상태"], salesQuotes.map((r) => [r.quoteNo, r.totalAmount, r.status]))} columns={[{ key: "no", header: "견적번호", render: (r) => r.quoteNo }, { key: "amt", header: "금액", align: "right", render: (r) => Number(r.totalAmount || 0).toLocaleString("ko-KR") }, { key: "st", header: "상태", render: (r) => r.status }, { key: "act", header: "액션", render: (r) => (r.status === "DRAFT" || r.status === "SENT") ? <button type="button" onClick={() => void runAction("견적 수락", `/api/v1/sales-quotes/${r.id}/accept`)} className="rounded bg-emerald-600 px-2 py-1 text-[11px] text-white">수락</button> : null }]} />
            </div>
          )}
          {!selectedObj && tab === "sales" && subKey === "returns" && (
            <ListReport title="반품 목록 (SD-003)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(salesReturns)} rowKey={(r) => r.id} emptyMessage={emptyText} columns={[{ key: "no", header: "반품번호", render: (r) => r.returnNo }, { key: "q", header: "수량", align: "right", render: (r) => r.quantity }, { key: "st", header: "상태", render: (r) => r.status }]} />
          )}
          {!selectedObj && tab === "sales" && subKey === "prices" && (
            <div className="space-y-4">
              <PricingConflictCheckPanel token={token} companyCode={companyCode} />
              <PricePolicyHealthPanel token={token} companyCode={companyCode} />
              <PriceConditionPanel token={token} companyCode={companyCode} pricePolicies={pricePolicies} itemsRef={itemsRef} customers={customers} />
              <ListReport title="가격정책 (SD-004)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(pricePolicies)} rowKey={(r) => r.id} emptyMessage={emptyText} columns={[{ key: "it", header: "품목 ID", render: (r) => r.itemId }, { key: "p", header: "단가", align: "right", render: (r) => r.unitPrice }, { key: "c", header: "통화", render: (r) => r.currency }]} />
            </div>
          )}
          {!selectedObj && tab === "sales" && subKey === "contracts" && (
            <ListReport
              title="판매계약 관리 (SD-005 · VA41)"
              filterText={filterText}
              onFilterChange={setFilterText}
              rows={byFilter(salesQuotes.filter((q) => q.status === "ACCEPTED" || q.status === "APPROVED" || salesQuotes.length > 0))}
              rowKey={(r) => r.id}
              emptyMessage={emptyText}
              onExportCsv={() => downloadCsv("sales-contracts.csv", ["계약/견적번호", "통화", "금액", "상태"], salesQuotes.map((r) => [r.quoteNo, r.currency, r.totalAmount, r.status]))}
              columns={[
                { key: "no", header: "계약/견적번호", render: (r) => r.quoteNo },
                { key: "cur", header: "통화", render: (r) => r.currency },
                { key: "amt", header: "계약금액", align: "right", render: (r) => Number(r.totalAmount || 0).toLocaleString("ko-KR") },
                { key: "st", header: "상태", render: (r) => r.status },
              ]}
            />
          )}
          {!selectedObj && tab === "sales" && subKey === "service" && (
            <ListReport
              title="서비스오더 · 클레임 (SD-006 · IW51)"
              filterText={filterText}
              onFilterChange={setFilterText}
              rows={byFilter(salesReturns)}
              rowKey={(r) => r.id}
              emptyMessage={emptyText}
              columns={[
                { key: "no", header: "오더/반품번호", render: (r) => r.returnNo },
                { key: "rs", header: "사유", render: (r) => r.reason ?? "-" },
                { key: "q", header: "수량", align: "right", render: (r) => r.quantity },
                { key: "st", header: "상태", render: (r) => r.status },
              ]}
            />
          )}
          {!selectedObj && tab === "sales" && subKey === "analytics" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
                <button
                  type="button"
                  onClick={() => setChannelFilter("ALL")}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    channelFilter === "ALL"
                      ? "bg-tabactive text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  전체
                </button>
                {["B2B_CRM", "B2B_PRM", "B2C", "ONLINE", "D2C"].map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setChannelFilter(channelFilter === ch ? "ALL" : ch)}
                    className={`rounded-xl border p-4 text-left shadow-sm transition-colors ${
                      channelFilter === ch
                        ? "border-tabactive bg-blue-50/50"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="text-xs font-semibold text-slate-500">{ch}</div>
                    <div className="mt-1 text-2xl font-bold tabular-nums">
                      {salesOrders.filter((r) => (r.channel ?? "B2B_CRM") === ch).length}
                      <span className="ml-1 text-xs font-normal text-slate-400">건</span>
                    </div>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="text-xs text-slate-500">전체 수주</div>
                  <div className="mt-1 text-xl font-bold tabular-nums">{salesOrders.length}건</div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="text-xs text-slate-500">견적·계약 건수</div>
                  <div className="mt-1 text-xl font-bold tabular-nums">{salesQuotes.length}건</div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="text-xs text-slate-500">반품/서비스오더</div>
                  <div className="mt-1 text-xl font-bold tabular-nums">{salesReturns.length}건</div>
                </div>
              </div>
              <SalesStatusSummaryPanel token={token} companyCode={companyCode} />
              <SalesFunnelPanel token={token} companyCode={companyCode} />
              <ChannelHealthPanel token={token} companyCode={companyCode} />
              <ChannelAnalyticsPanel token={token} companyCode={companyCode} />
              <ListReport
                title={`채널별 수주 상세 (SD-007 · MCTA · ${channelFilter === "ALL" ? "전체" : channelFilter})`}
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(
                  channelFilter === "ALL"
                    ? salesOrders
                    : salesOrders.filter((r) => (r.channel ?? "B2B_CRM") === channelFilter),
                )}
                rowKey={(r) => r.id}
                emptyMessage={emptyText}
                columns={[
                  { key: "no", header: "수주번호", render: (r) => r.orderNo },
                  { key: "ch", header: "채널", render: (r) => r.channel ?? "B2B_CRM" },
                  { key: "cur", header: "통화", render: (r) => r.currency ?? "KRW" },
                  { key: "st", header: "상태", render: (r) => r.status },
                  { key: "ap", header: "결재", render: (r) => r.approvalStatus ?? "-" },
                ]}
              />
            </div>
          )}
          {!selectedObj && tab === "sales" && subKey === "logistics" && (
            <ListReport
              title="물류·출하 관리 (LE-001 · VL06O)"
              filterText={filterText}
              onFilterChange={setFilterText}
              rows={byFilter(salesOrders.filter((r) => ["CONFIRMED", "PARTIALLY_ISSUED", "ISSUED", "SHIPPED"].includes(r.status)))}
              rowKey={(r) => r.id}
              emptyMessage={emptyText}
              onExportCsv={() => downloadCsv("logistics-shipments.csv", ["수주번호", "채널", "상태", "통화"], salesOrders.map((r) => [r.orderNo, r.channel ?? "B2B_CRM", r.status, r.currency]))}
              columns={[
                { key: "no", header: "수주번호", render: (r) => r.orderNo },
                { key: "ch", header: "채널", render: (r) => r.channel ?? "B2B_CRM" },
                { key: "st", header: "출하상태", render: (r) => r.status },
                { key: "cur", header: "통화", render: (r) => r.currency },
              ]}
            />
          )}

          {/* 3. 생산·계획 */}
          {!selectedObj && tab === "production" && subKey === "orders" && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button type="button" onClick={() => setCreateForm(createForm === "mo" ? "" : "mo")} className="rounded-lg bg-tabactive px-3 py-1.5 text-xs font-semibold text-white">
                  {createForm === "mo" ? "등록 닫기" : "+ 생산오더 등록"}
                </button>
              </div>
              {createForm === "mo" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const item = itemsRef.find((i) => i.itemId === formState.moItem) || itemsRef[0];
                    const wh = formState.moWh || warehousesRef[0]?.warehouseCode || "WH-FG-01";
                    if (!item) return setError("품목을 먼저 선택하세요.");
                    void runAction("생산오더 등록", "/api/v1/production-orders", {
                      itemId: item.itemId,
                      warehouseCode: wh,
                      companyCode,
                      plannedQty: Number(formState.moQty || 10),
                      uom: item.baseUom || "EA",
                    }).then(() => setCreateForm(""));
                  }}
                  className="grid grid-cols-2 gap-2.5 rounded-xl border border-blue-200 bg-blue-50/40 p-4 text-xs md:grid-cols-4"
                >
                  <select value={formState.moItem || ""} onChange={(e) => setFormState((s) => ({ ...s, moItem: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                    {itemsRef.map((it) => <option key={it.itemId} value={it.itemId}>{it.itemCode} {it.itemName}</option>)}
                  </select>
                  <select value={formState.moWh || ""} onChange={(e) => setFormState((s) => ({ ...s, moWh: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                    {(warehousesRef.length ? warehousesRef : [{ warehouseCode: "WH-FG-01", warehouseName: "완제품창고" }]).map((w) => <option key={w.warehouseCode} value={w.warehouseCode}>{w.warehouseCode} {w.warehouseName}</option>)}
                  </select>
                  <input type="number" min="1" placeholder="계획수량" value={formState.moQty || "10"} onChange={(e) => setFormState((s) => ({ ...s, moQty: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5" />
                  <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 font-semibold text-white disabled:opacity-50">오더 저장</button>
                </form>
              )}
              <ListReport
                title="생산오더 (PP-001)"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(prodOrders)}
                rowKey={(r) => r.id}
                onSelectRow={(r) => setSelectedObj({ title: r.orderNo, docStatus: r.status, approvalStatus: r.approvalStatus, data: r })}
                emptyMessage={emptyText}
                onExportCsv={() => downloadCsv("production-orders.csv", ["오더번호", "상태", "계획", "양품"], prodOrders.map((r) => [r.orderNo, r.status, r.plannedQty, r.completedQty]))}
                columns={[
                  { key: "no", header: "오더번호", render: (r) => r.orderNo },
                  { key: "st", header: "상태", render: (r) => r.status },
                  { key: "p", header: "계획", align: "right", render: (r) => r.plannedQty },
                  { key: "c", header: "양품", align: "right", render: (r) => r.completedQty },
                  {
                    key: "act",
                    header: "액션",
                    render: (r) => (
                      <div onClick={(e) => e.stopPropagation()}>
                        {r.status === "PLANNED" && (
                          <button type="button" onClick={() => void runAction("생산오더 확정", `/api/v1/production-orders/${r.id}/release`)} className="rounded bg-tabactive px-2 py-1 text-[11px] text-white">확정</button>
                        )}
                      </div>
                    ),
                  },
                ]}
              />
            </div>
          )}
          {!selectedObj && tab === "production" && subKey === "mrp" && (
            <ListReport title="MRP 자재소요 (PP-002)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(mrpRows)} rowKey={(r) => r.componentItemId} emptyMessage={emptyText} onExportCsv={() => downloadCsv("mrp.csv", ["품목ID", "총소요", "현재고", "부족"], mrpRows.map((r) => [r.componentItemId, r.grossRequirement, r.onHandQty, r.shortageQty]))} columns={[{ key: "id", header: "구성품목 ID", render: (r) => r.componentItemId }, { key: "g", header: "총소요", align: "right", render: (r) => r.grossRequirement }, { key: "h", header: "현재고", align: "right", render: (r) => r.onHandQty }, { key: "s", header: "부족", align: "right", render: (r) => <span className={Number(r.shortageQty) > 0 ? "font-bold text-red-600" : ""}>{r.shortageQty}</span> }]} />
          )}
          {!selectedObj && tab === "production" && subKey === "eco" && (
            <div className="space-y-4">
              <EcoSummaryPanel token={token} />
              <ListReport
                title="설계변경 (PP-003 · ECO/ECR)"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(ecoRows)}
                rowKey={(r) => r.id}
                onSelectRow={(r) => setSelectedObj({ title: r.ecoNo, docStatus: r.status, data: r })}
                emptyMessage={emptyText}
                onExportCsv={() => downloadCsv("eco-requests.csv", ["ECO번호", "유형", "사유", "상태"], ecoRows.map((r) => [r.ecoNo, r.changeType, r.reason ?? "", r.status]))}
                columns={[
                  { key: "no", header: "ECO/ECR 번호", render: (r) => r.ecoNo },
                  { key: "t", header: "유형", render: (r) => r.changeType },
                  { key: "rs", header: "변경사유", render: (r) => r.reason ?? "-" },
                  { key: "st", header: "상태", render: (r) => r.status },
                ]}
              />
            </div>
          )}
          {!selectedObj && tab === "production" && subKey === "sop" && (
            <div className="space-y-4">
              <SopPeriodSummaryPanel token={token} companyCode={companyCode} />
              <SopAccuracyPanel token={token} companyCode={companyCode} itemsRef={itemsRef} />
              <ListReport
                title="SCM 수요/공급계획 (PP-004 · MD61)"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(sopRows)}
                rowKey={(r) => `${r.itemId}-${r.periodKey ?? ""}`}
                emptyMessage={emptyText}
                columns={[
                  { key: "p", header: "기간", render: (r) => r.periodKey ?? "-" },
                  { key: "it", header: "품목 ID", render: (r) => r.itemId ?? "-" },
                  { key: "d", header: "수요", align: "right", render: (r) => r.demandQty ?? r.forecastQty ?? "-" },
                  { key: "s", header: "공급", align: "right", render: (r) => r.supplyQty ?? "-" },
                  { key: "g", header: "과부족", align: "right", render: (r) => r.gapQty ?? "-" },
                ]}
              />
            </div>
          )}

          {/* 4. 구매·자재 */}
          {!selectedObj && tab === "procurement" && subKey === "po" && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button type="button" onClick={() => setCreateForm(createForm === "po" ? "" : "po")} className="rounded-lg bg-tabactive px-3 py-1.5 text-xs font-semibold text-white">
                  {createForm === "po" ? "등록 닫기" : "+ PO 등록"}
                </button>
              </div>
              {createForm === "po" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const vId = formState.poVendor || vendors[0]?.id;
                    const item = itemsRef.find((i) => i.itemId === formState.poItem) || itemsRef[0];
                    if (!vId || !item) return setError("공급사와 품목을 먼저 선택하세요.");
                    void runAction("발주 등록", "/api/v1/purchase-orders", {
                      vendorId: vId,
                      poType: formState.poType || "GENERAL",
                      companyCode,
                      currency: formState.poCur || "KRW",
                      lines: [{ lineNo: 1, itemId: item.itemId, orderedQty: Number(formState.poQty || 1), uom: item.baseUom || "EA", unitPrice: Number(formState.poPrice || 0) }],
                    }).then(() => setCreateForm(""));
                  }}
                  className="grid grid-cols-2 gap-2.5 rounded-xl border border-blue-200 bg-blue-50/40 p-4 text-xs md:grid-cols-6"
                >
                  <select value={formState.poVendor || ""} onChange={(e) => setFormState((s) => ({ ...s, poVendor: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                    {vendors.map((v) => <option key={v.id} value={v.id}>{v.vendorName}</option>)}
                  </select>
                  <select value={formState.poItem || ""} onChange={(e) => setFormState((s) => ({ ...s, poItem: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                    {itemsRef.map((it) => <option key={it.itemId} value={it.itemId}>{it.itemCode} {it.itemName}</option>)}
                  </select>
                  <select value={formState.poType || "GENERAL"} onChange={(e) => setFormState((s) => ({ ...s, poType: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                    <option value="GENERAL">GENERAL</option>
                    <option value="IMPORT">IMPORT</option>
                  </select>
                  <input type="number" min="1" placeholder="수량" value={formState.poQty || "1"} onChange={(e) => setFormState((s) => ({ ...s, poQty: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5" />
                  <input type="number" min="0" placeholder="단가" value={formState.poPrice || ""} onChange={(e) => setFormState((s) => ({ ...s, poPrice: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5" />
                  <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 font-semibold text-white disabled:opacity-50">PO 저장</button>
                </form>
              )}
              <SmartGrid
                title="발주 다중행 빠른 입력 (MM-001 · 더존형 SmartGrid)"
                hint="Excel에서 [유형, 수량, 단가] 복사 후 붙여넣기(Ctrl+V) · Enter/방향키 이동"
                columns={[
                  { key: "poType", label: "유형", placeholder: "GENERAL" },
                  { key: "qty", label: "수량", type: "number", align: "right" },
                  { key: "price", label: "단가", type: "number", align: "right" },
                ]}
                rows={poGrid}
                onChange={setPoGrid}
                disabled={!token}
                onSave={async (rows) => {
                  const vId = vendors[0]?.id;
                  const item = itemsRef[0];
                  if (!vId || !item) return setError("공급사와 품목이 로드된 후 실행하세요.");
                  for (const r of rows) {
                    await erpFetch("/api/v1/purchase-orders", {
                      method: "POST",
                      body: JSON.stringify({
                        vendorId: vId,
                        poType: (r.poType || "GENERAL").toUpperCase(),
                        companyCode,
                        currency: "KRW",
                        lines: [{ lineNo: 1, itemId: item.itemId, orderedQty: Number(r.qty || 1), uom: item.baseUom || "EA", unitPrice: Number(r.price || 0) }],
                      }),
                    }, token);
                  }
                  notify(`발주 일괄 등록 완료 (${rows.length}건)`);
                  await loadTab("procurement");
                }}
              />
              <ListReport title="발주 목록 (MM-001)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(purchaseOrders)} rowKey={(r) => r.id} onSelectRow={(r) => setSelectedObj({ title: r.poNo, docStatus: r.status, approvalStatus: r.approvalStatus, data: r })} emptyMessage={emptyText} onExportCsv={() => downloadCsv("purchase-orders.csv", ["발주번호", "유형", "상태", "통화"], purchaseOrders.map((r) => [r.poNo, r.poType, r.status, r.currency]))} columns={[{ key: "no", header: "발주번호", render: (r) => r.poNo }, { key: "t", header: "유형", render: (r) => r.poType }, { key: "st", header: "상태", render: (r) => r.status }, { key: "act", header: "액션", render: (r) => <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>{r.status === "DRAFT" && <button type="button" onClick={() => void runAction("발주 승인", `/api/v1/purchase-orders/${r.id}/approve`)} className="rounded bg-tabactive px-2 py-1 text-[11px] text-white">승인</button>}<button type="button" onClick={() => setPrintDoc({ type: "PO", docNo: r.poNo, partnerName: r.companyCode, amount: 0 })} className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-50">발주서 인쇄</button></div> }]} />
              <ListReport title="3-Way Matching 대사 이력 (Wave I · 허용오차 ±2%)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(threeWayMatches)} rowKey={(r) => r.id} emptyMessage={token ? "실행된 3-Way Match 건이 없습니다." : emptyText} columns={[{ key: "po", header: "PO번호", render: (r) => r.poNo }, { key: "q", header: "수량차이%", align: "right", render: (r) => r.qtyDiffPct }, { key: "p", header: "단가차이%", align: "right", render: (r) => r.priceDiffPct }, { key: "st", header: "판정", render: (r) => r.status }]} />
            </div>
          )}
          {!selectedObj && tab === "procurement" && subKey === "pr" && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button type="button" onClick={() => setCreateForm(createForm === "pr" ? "" : "pr")} className="rounded-lg bg-tabactive px-3 py-1.5 text-xs font-semibold text-white">
                  {createForm === "pr" ? "등록 닫기" : "+ PR 등록"}
                </button>
              </div>
              {createForm === "pr" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const item = itemsRef.find((i) => i.itemId === formState.prItem) || itemsRef[0];
                    if (!item) return setError("품목을 먼저 선택하세요.");
                    void runAction("PR 등록", "/api/v1/purchase-requests", {
                      itemId: item.itemId,
                      companyCode,
                      quantity: Number(formState.prQty || 1),
                      uom: item.baseUom || "EA",
                      reason: formState.prReason || "자재 보충 요청",
                    }).then(() => setCreateForm(""));
                  }}
                  className="grid grid-cols-2 gap-2.5 rounded-xl border border-blue-200 bg-blue-50/40 p-4 text-xs md:grid-cols-4"
                >
                  <select value={formState.prItem || ""} onChange={(e) => setFormState((s) => ({ ...s, prItem: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                    {itemsRef.map((it) => <option key={it.itemId} value={it.itemId}>{it.itemCode} {it.itemName}</option>)}
                  </select>
                  <input type="number" min="1" placeholder="요청수량" value={formState.prQty || "1"} onChange={(e) => setFormState((s) => ({ ...s, prQty: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5" />
                  <input placeholder="요청사유" value={formState.prReason || ""} onChange={(e) => setFormState((s) => ({ ...s, prReason: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5" />
                  <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 font-semibold text-white disabled:opacity-50">PR 저장</button>
                </form>
              )}
              <PrPoHealthPanel token={token} companyCode={companyCode} />
              <PrPoSummaryPanel token={token} companyCode={companyCode} />
              <ListReport title="구매요청 (MM-002)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(purchaseRequests)} rowKey={(r) => r.id} emptyMessage={emptyText} columns={[{ key: "no", header: "PR번호", render: (r) => r.prNo }, { key: "q", header: "수량", align: "right", render: (r) => r.quantity }, { key: "st", header: "상태", render: (r) => r.status }, { key: "act", header: "액션", render: (r) => r.status === "DRAFT" ? <button type="button" onClick={() => void runAction("PR 승인", `/api/v1/purchase-requests/${r.id}/approve`)} className="rounded bg-tabactive px-2 py-1 text-[11px] text-white">승인</button> : null }]} />
            </div>
          )}
          {!selectedObj && tab === "procurement" && subKey === "inventory" && (
            <div className="space-y-4">
              <TurnoverDosPanel token={token} />
              <AgingAllowancePanel token={token} />
              <MonthlyInventoryLedgerPanel token={token} periodKey={period} />
              <ListReport title="재고 현황 (MM-003)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(inventoryRows)} rowKey={(r) => r.id} emptyMessage={emptyText} onExportCsv={() => downloadCsv("inventory.csv", ["창고", "품목ID", "현재고"], inventoryRows.map((r) => [r.warehouseCode, r.itemId, r.qtyOnHand]))} columns={[{ key: "wh", header: "창고", render: (r) => r.warehouseCode }, { key: "it", header: "품목 ID", render: (r) => r.itemId }, { key: "q", header: "현재고", align: "right", render: (r) => r.qtyOnHand }]} />
            </div>
          )}
          {!selectedObj && tab === "procurement" && subKey === "eval" && (
            <div className="space-y-4">
              <VendorGradeMatrixPanel token={token} />
              <VendorEvalSummaryPanel token={token} companyCode={companyCode} vendors={vendors} onReload={() => void loadTab("procurement")} />
              <ListReport title="공급업체 평가 (MM-004)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(vendorEvals)} rowKey={(r) => r.id} emptyMessage={emptyText} columns={[{ key: "p", header: "평가기간", render: (r) => r.evalPeriod }, { key: "s", header: "총점", align: "right", render: (r) => r.totalScore }, { key: "g", header: "등급", render: (r) => r.grade }]} />
            </div>
          )}
          {!selectedObj && tab === "procurement" && subKey === "contracts" && (
            <ListReport
              title="구매계약 관리 (MM-005 · ME31K)"
              filterText={filterText}
              onFilterChange={setFilterText}
              rows={byFilter(purchaseOrders)}
              rowKey={(r) => r.id}
              emptyMessage={emptyText}
              columns={[
                { key: "no", header: "발주/계약번호", render: (r) => r.poNo },
                { key: "t", header: "유형", render: (r) => r.poType },
                { key: "c", header: "통화", render: (r) => r.currency },
                { key: "st", header: "상태", render: (r) => r.status },
              ]}
            />
          )}
          {!selectedObj && tab === "procurement" && subKey === "category" && (
            <ListReport
              title="카테고리별 구매 (MM-006 · ME57)"
              filterText={filterText}
              onFilterChange={setFilterText}
              rows={byFilter(purchaseRequests)}
              rowKey={(r) => r.id}
              emptyMessage={emptyText}
              columns={[
                { key: "no", header: "PR번호", render: (r) => r.prNo },
                { key: "it", header: "품목 ID", render: (r) => r.itemId ?? "-" },
                { key: "q", header: "수량", align: "right", render: (r) => r.quantity },
                { key: "st", header: "상태", render: (r) => r.status },
              ]}
            />
          )}
          {!selectedObj && tab === "procurement" && subKey === "customs" && (
            <div className="space-y-4">
              <CustomsSummaryPanel token={token} companyCode={companyCode} />
              <CustomsDeclarationPanel token={token} companyCode={companyCode} purchaseOrders={purchaseOrders} />
              <ListReport
                title="수입 통관관리 (MM-007 · VX01)"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(purchaseOrders.filter((r) => (r.currency ?? "KRW") !== "KRW" || r.poType === "IMPORT"))}
                rowKey={(r) => r.id}
                emptyMessage={token ? "수입/외화 발주 건이 없습니다." : emptyText}
                columns={[
                  { key: "no", header: "PO번호", render: (r) => r.poNo },
                  { key: "c", header: "결제통화", render: (r) => r.currency },
                  { key: "t", header: "유형", render: (r) => r.poType },
                  { key: "st", header: "통관/발주상태", render: (r) => r.status },
                ]}
              />
            </div>
          )}
          {!selectedObj && tab === "procurement" && subKey === "analytics" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="text-xs text-slate-500">발주(PO) 건수</div>
                  <div className="mt-1 text-2xl font-bold tabular-nums">{purchaseOrders.length}건</div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="text-xs text-slate-500">구매요청(PR) 건수</div>
                  <div className="mt-1 text-2xl font-bold tabular-nums">{purchaseRequests.length}건</div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="text-xs text-slate-500">재고 품목·창고 행</div>
                  <div className="mt-1 text-2xl font-bold tabular-nums">{inventoryRows.length}건</div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="text-xs text-slate-500">공급업체 평가 건수</div>
                  <div className="mt-1 text-2xl font-bold tabular-nums">{vendorEvals.length}건</div>
                </div>
              </div>
              <ProcurementSpendSummaryPanel token={token} companyCode={companyCode} />
              <ProcurementAnalyticsPanel token={token} companyCode={companyCode} />
            </div>
          )}

          {/* 5. 품질·규제 */}
          {!selectedObj && tab === "quality" && subKey === "inspections" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs text-slate-500">예방비용 (COPQ · QM-015)</div><div className="mt-1 text-lg font-bold tabular-nums">{Number(copq?.preventionCost ?? 0).toLocaleString("ko-KR")}</div></div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs text-slate-500">평가비용 (검사)</div><div className="mt-1 text-lg font-bold tabular-nums">{Number(copq?.appraisalCost ?? 0).toLocaleString("ko-KR")}</div></div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs text-slate-500">실패비용 (FAIL/HOLD)</div><div className="mt-1 text-lg font-bold tabular-nums text-red-600">{Number(copq?.failureCost ?? 0).toLocaleString("ko-KR")}</div></div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs text-slate-500">총 품질비용 (COPQ)</div><div className="mt-1 text-lg font-bold tabular-nums text-tabactive">{Number(copq?.totalCopq ?? 0).toLocaleString("ko-KR")}</div></div>
              </div>
              <ListReport title="품질 검사 (QM-001)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(inspections)} rowKey={(r) => r.id} onSelectRow={(r) => setSelectedObj({ title: r.inspectionNo, docStatus: r.verdict, data: r })} emptyMessage={emptyText} columns={[{ key: "no", header: "검사번호", render: (r) => r.inspectionNo }, { key: "t", header: "유형", render: (r) => r.inspectionType }, { key: "v", header: "판정", render: (r) => r.verdict }, { key: "s", header: "출처", render: (r) => r.source }]} />
            </div>
          )}
          {!selectedObj && tab === "quality" && subKey === "capa" && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button type="button" onClick={() => setCreateForm(createForm === "capa" ? "" : "capa")} className="rounded-lg bg-tabactive px-3 py-1.5 text-xs font-semibold text-white">
                  {createForm === "capa" ? "등록 닫기" : "+ CAPA 등록"}
                </button>
              </div>
              {createForm === "capa" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const item = itemsRef.find((i) => i.itemId === formState.capaItem) || itemsRef[0];
                    if (!item || !formState.capaTitle?.trim()) return setError("품목과 제목을 입력하세요.");
                    void runAction("CAPA 등록", "/api/v1/quality/capa", {
                      itemId: item.itemId,
                      capaType: formState.capaType || "CORRECTIVE",
                      title: formState.capaTitle.trim(),
                      actionPlan: formState.capaPlan || "원인 분석 및 재발 방지 대책 수립",
                    }).then(() => setCreateForm(""));
                  }}
                  className="grid grid-cols-2 gap-2.5 rounded-xl border border-blue-200 bg-blue-50/40 p-4 text-xs md:grid-cols-5"
                >
                  <select value={formState.capaItem || ""} onChange={(e) => setFormState((s) => ({ ...s, capaItem: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                    {itemsRef.map((it) => <option key={it.itemId} value={it.itemId}>{it.itemCode} {it.itemName}</option>)}
                  </select>
                  <select value={formState.capaType || "CORRECTIVE"} onChange={(e) => setFormState((s) => ({ ...s, capaType: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                    <option value="CORRECTIVE">CORRECTIVE</option>
                    <option value="PREVENTIVE">PREVENTIVE</option>
                  </select>
                  <input placeholder="CAPA 제목" value={formState.capaTitle || ""} onChange={(e) => setFormState((s) => ({ ...s, capaTitle: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5" />
                  <input placeholder="조치계획" value={formState.capaPlan || ""} onChange={(e) => setFormState((s) => ({ ...s, capaPlan: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5" />
                  <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 font-semibold text-white disabled:opacity-50">CAPA 저장</button>
                </form>
              )}
              <ListReport title="CAPA 조치 (QM-002)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(capas)} rowKey={(r) => r.id} emptyMessage={emptyText} columns={[{ key: "no", header: "CAPA번호", render: (r) => r.capaNo }, { key: "t", header: "제목", render: (r) => r.title }, { key: "st", header: "상태", render: (r) => r.status }]} />
            </div>
          )}
          {!selectedObj && tab === "quality" && subKey === "udi" && (
            <div className="space-y-4">
              <UdiRegulatorySummaryPanel token={token} companyCode={companyCode} />
              <UdiCompliancePanel token={token} companyCode={companyCode} />
              <UdiLabelsPanel token={token} companyCode={companyCode} />
              <ListReport title="UDI 메타 (QM-003 · MFDS)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(udis)} rowKey={(r) => r.id} emptyMessage={emptyText} columns={[{ key: "a", header: "규제기관", render: (r) => r.authority }, { key: "d", header: "UDI-DI", render: (r) => r.udiDi }, { key: "s", header: "시리얼", render: (r) => r.serialNo ?? "-" }]} />
            </div>
          )}

          {/* 6. 재무·원가 */}
          {!selectedObj && tab === "finance" && subKey === "tb" && (
            <div className="space-y-4">
              <GlAuditReadinessPanel token={token} companyCode={companyCode} />
              <GlControlSummaryPanel token={token} companyCode={companyCode} />
              <SmartGrid
                title="전표 다중라인 입력 (FI-001 · 더존형 SmartGrid)"
                hint="Enter/Tab/방향키 이동 · Excel 복사(Ctrl+C) 후 붙여넣기(Ctrl+V) 지원"
                columns={[
                  { key: "accountCode", label: "계정코드", placeholder: "1100" },
                  { key: "debit", label: "차변", type: "number", align: "right" },
                  { key: "credit", label: "대변", type: "number", align: "right" },
                  { key: "memo", label: "적요", placeholder: "적요 입력" },
                ]}
                rows={jeGrid}
                onChange={setJeGrid}
                disabled={!token}
                onSave={async (rows) => {
                  const dr = rows.reduce((a, r) => a + Number(r.debit || 0), 0);
                  const cr = rows.reduce((a, r) => a + Number(r.credit || 0), 0);
                  if (dr !== cr || dr === 0) {
                    setError(`차대변 불일치 (차변 ${dr.toLocaleString()} ≠ 대변 ${cr.toLocaleString()})`);
                    return;
                  }
                  await runAction("전표 저장", "/api/v1/finance/journal-entries", {
                    companyCode,
                    entryDate: new Date().toISOString().slice(0, 10),
                    description: "SmartGrid 일괄 전표",
                    lines: rows.map((r) => ({ accountCode: r.accountCode, debit: Number(r.debit || 0), credit: Number(r.credit || 0), description: r.memo || undefined })),
                  });
                }}
              />
              <ListReport title="자동분개 룰엔진 (Wave E · GR/GI/PROD_COMPLETE/COST_VAR)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(postingRules)} rowKey={(r) => r.id} emptyMessage={emptyText} columns={[{ key: "ev", header: "이벤트", render: (r) => r.eventType }, { key: "dr", header: "차변계정", render: (r) => r.debitAccountCode }, { key: "cr", header: "대변계정", render: (r) => r.creditAccountCode }, { key: "d", header: "설명", render: (r) => r.description ?? "-" }]} />
              <ListReport title="시산표 (FI-001)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(trialBalance)} rowKey={(r) => r.accountCode} emptyMessage={emptyText} onExportCsv={() => downloadCsv("trial-balance.csv", ["계정코드", "계정명", "유형", "잔액"], trialBalance.map((r) => [r.accountCode, r.accountName, r.accountType, r.balance]))} columns={[{ key: "c", header: "계정코드", render: (r) => r.accountCode }, { key: "n", header: "계정명", render: (r) => r.accountName }, { key: "t", header: "유형", render: (r) => r.accountType }, { key: "b", header: "잔액", align: "right", render: (r) => r.balance }]} />
            </div>
          )}
          {!selectedObj && tab === "finance" && subKey === "vat" && (
            <div className="space-y-4">
              {vatSummary ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs text-slate-500">매출세액 ({vatSummary.taxRegime})</div><div className="mt-1 text-xl font-bold tabular-nums">{vatSummary.outputVatAmount}</div></div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs text-slate-500">매입세액</div><div className="mt-1 text-xl font-bold tabular-nums">{vatSummary.inputVatAmount}</div></div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs text-slate-500">납부 예상세액</div><div className="mt-1 text-xl font-bold tabular-nums text-tabactive">{vatSummary.netVatPayable}</div></div>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-400">{emptyText}</div>
              )}
              <TaxSeedButton token={token} companyCode={companyCode} />
              <TaxCodeMasterPanel token={token} companyCode={companyCode} />
              <VatCompliancePanel token={token} companyCode={companyCode} />
            </div>
          )}
          {!selectedObj && tab === "finance" && subKey === "fx" && (
            <div className="space-y-4">
              <ListReport title="환율·다통화 (FI-003 · OB08)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(fxRates)} rowKey={(r) => r.id} emptyMessage={emptyText} columns={[{ key: "b", header: "통화쌍", render: (r) => `${r.baseCurrency}/${r.quoteCurrency}` }, { key: "r", header: "환율", align: "right", render: (r) => r.rate }, { key: "d", header: "기준일", render: (r) => r.rateDate }]} />
              <ListReport title={`외화 평가손익 · 기말 환산 (FI-010 · 기준통화 ${fxReval?.baseCurrency ?? "KRW"})`} filterText={filterText} onFilterChange={setFilterText} rows={byFilter(fxReval?.items ?? [])} rowKey={(r) => r.docNo} emptyMessage={token ? "평가 대상 외화 전표/발주가 없습니다." : emptyText} columns={[{ key: "d", header: "문서번호", render: (r) => r.docNo }, { key: "c", header: "통화", render: (r) => r.currency }, { key: "a", header: "외화금액", align: "right", render: (r) => Number(r.fxAmount).toLocaleString("ko-KR") }, { key: "k", header: "환산금액(KRW)", align: "right", render: (r) => Number(r.revaluedKrw).toLocaleString("ko-KR") }]} />
            </div>
          )}
          {!selectedObj && tab === "finance" && subKey === "costing" && (
            <div className="space-y-4">
              <CostVarianceAlertPanel token={token} companyCode={companyCode} />
              <CostSummaryPanel token={token} companyCode={companyCode} />
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const item = itemsRef.find((i) => i.itemId === formState.costItem) || itemsRef[0];
                  if (!item) return setError("품목을 먼저 선택하세요.");
                  void runAction("원가 실행 및 차이분석", "/api/v1/costing/runs/execute", {
                    companyCode,
                    periodKey: period,
                    allocationBasis: formState.costBasis || "LABOR_HOUR",
                    poolOverhead: Number(formState.costOh || 100000),
                    totalDriver: Number(formState.costDriver || 100),
                    itemId: item.itemId,
                    stdQty: Number(formState.costStdQty || 100),
                    actualQty: Number(formState.costActQty || 105),
                    stdPrice: Number(formState.costStdPrice || 1000),
                    actualPrice: Number(formState.costActPrice || 1020),
                  });
                }}
                className="grid grid-cols-2 gap-2.5 rounded-xl border border-blue-200 bg-blue-50/40 p-4 text-xs md:grid-cols-6"
              >
                <select value={formState.costItem || ""} onChange={(e) => setFormState((s) => ({ ...s, costItem: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                  {itemsRef.map((it) => <option key={it.itemId} value={it.itemId}>{it.itemCode}</option>)}
                </select>
                <select value={formState.costBasis || "LABOR_HOUR"} onChange={(e) => setFormState((s) => ({ ...s, costBasis: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                  <option value="LABOR_HOUR">배부: LABOR_HOUR</option>
                  <option value="QTY">배부: QTY</option>
                </select>
                <input type="number" placeholder="제조경비 합계" value={formState.costOh || "100000"} onChange={(e) => setFormState((s) => ({ ...s, costOh: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5" />
                <input type="number" placeholder="배부기준 합계" value={formState.costDriver || "100"} onChange={(e) => setFormState((s) => ({ ...s, costDriver: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5" />
                <input type="number" placeholder="실제수량" value={formState.costActQty || "105"} onChange={(e) => setFormState((s) => ({ ...s, costActQty: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5" />
                <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 font-semibold text-white disabled:opacity-50">원가 실행</button>
              </form>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs text-slate-500">공헌이익 (FI-018 · Wave J)</div><div className="mt-1 text-xl font-bold tabular-nums">{Number(profitability?.contributionMargin ?? 0).toLocaleString("ko-KR")}</div></div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs text-slate-500">공헌이익률 (%)</div><div className="mt-1 text-xl font-bold tabular-nums text-tabactive">{profitability?.marginPct ?? 0}%</div></div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs text-slate-500">누적 매출 / 변동원가</div><div className="mt-1 text-sm font-bold tabular-nums">{Number(profitability?.revenue ?? 0).toLocaleString("ko-KR")} / {Number(profitability?.variableCost ?? 0).toLocaleString("ko-KR")}</div></div>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs text-slate-500">실투입 추정 작업시간 (Wave F)</div><div className="mt-1 text-xl font-bold tabular-nums">{laborHours?.laborHours ?? 0} hr</div></div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs text-slate-500">집계 생산실적 건수</div><div className="mt-1 text-xl font-bold tabular-nums">{laborHours?.resultCount ?? 0}건</div></div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs text-slate-500">기말 재공품(WIP) 평가 건수</div><div className="mt-1 text-xl font-bold tabular-nums">{wipRows.length}건</div></div>
              </div>
              <GrossMarginPanel token={token} />
              <ProductionResultsSummaryPanel token={token} />
              <YieldScrapPanel token={token} />
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] shadow-sm">
                <span className="mr-1 font-bold text-slate-600">빠른 이동</span>
                <a href="#mfg-scrap-alert" className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 hover:bg-blue-50 hover:text-tabactive">스크랩 경보</a>
                <a href="#mfg-missing-cost" className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 hover:bg-blue-50 hover:text-tabactive">미등록 원가</a>
              </div>
              <ScrapAlertPanel token={token} companyCode={companyCode} plantCode={plantCode} />
              <MissingStdCostPanel token={token} companyCode={companyCode} periodKey={period} />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  ↑ 맨 위로
                </button>
              </div>
              <EquipmentAllocPanel token={token} />
              <CostCloseVerifyPanel token={token} companyCode={companyCode} periodKey={period} />
              <BudgetControlPanel token={token} companyCode={companyCode} periodKey={period} />
              <PpvSimulatorPanel token={token} companyCode={companyCode} />
              <BepSegmentPlPanel token={token} companyCode={companyCode} periodKey={period} />
              <BomRollupPanel token={token} companyCode={companyCode} periodKey={period} />
              <ListReport title="단가/수량 차이분석 (영림원 원가 엔진 · FI-004)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(costVariances)} rowKey={(r) => r.id} emptyMessage={token ? "원가 실행 결과가 없습니다." : emptyText} columns={[{ key: "p", header: "기간", render: (r) => r.periodKey }, { key: "pv", header: "단가차이", align: "right", render: (r) => Number(r.priceVariance).toLocaleString("ko-KR") }, { key: "uv", header: "수량차이", align: "right", render: (r) => Number(r.usageVariance).toLocaleString("ko-KR") }, { key: "tv", header: "총차이", align: "right", render: (r) => <span className="font-bold">{Number(r.totalVariance).toLocaleString("ko-KR")}</span> }]} />
              <ListReport title="원가 실행 이력 (FI-004)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(costRuns)} rowKey={(r) => r.id} emptyMessage={emptyText} columns={[{ key: "p", header: "기간", render: (r) => r.periodKey }, { key: "t", header: "유형", render: (r) => r.costType }, { key: "a", header: "합계", align: "right", render: (r) => Number(r.totalCost).toLocaleString("ko-KR") }]} />
            </div>
          )}
          {!selectedObj && tab === "finance" && subKey === "arap" && (
            <div className="space-y-4">
              <TaxSeedButton token={token} companyCode={companyCode} />
              <TaxCodeMasterPanel token={token} companyCode={companyCode} />
              <BankReconcilePanel token={token} companyCode={companyCode} />
              <VatSummaryPanel token={token} companyCode={companyCode} periodKey={period} />
              <ArApClearingPanel token={token} companyCode={companyCode} periodKey={period} />
              <ListReport
                title="매출채권 AR (FI-005 · FBL5N)"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(arEntries)}
                rowKey={(r) => r.id}
                emptyMessage={emptyText}
                columns={[
                  { key: "id", header: "채권 ID", render: (r) => String(r.id).slice(0, 8) },
                  { key: "amt", header: "금액", align: "right", render: (r) => Number(r.amount ?? 0).toLocaleString("ko-KR") },
                  { key: "st", header: "상태", render: (r) => r.status },
                  {
                    key: "act",
                    header: "액션",
                    render: (r) =>
                      r.status === "OPEN" ? (
                        <button type="button" onClick={() => void runAction("AR 수금", `/api/v1/finance/ar/${r.id}/collect`)} className="rounded bg-tabactive px-2 py-1 text-[11px] text-white">수금</button>
                      ) : null,
                  },
                ]}
              />
              <ListReport
                title="매입채무 AP (FI-005 · FBL1N)"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(apEntries)}
                rowKey={(r) => r.id}
                emptyMessage={emptyText}
                columns={[
                  { key: "id", header: "채무 ID", render: (r) => String(r.id).slice(0, 8) },
                  { key: "amt", header: "금액", align: "right", render: (r) => Number(r.amount ?? 0).toLocaleString("ko-KR") },
                  { key: "st", header: "상태", render: (r) => r.status },
                  {
                    key: "act",
                    header: "액션",
                    render: (r) =>
                      r.status === "OPEN" ? (
                        <button type="button" onClick={() => void runAction("AP 지급", `/api/v1/finance/ap/${r.id}/pay`)} className="rounded bg-emerald-600 px-2 py-1 text-[11px] text-white">지급</button>
                      ) : null,
                  },
                ]}
              />
            </div>
          )}
          {!selectedObj && tab === "finance" && subKey === "closing" && (
            <div className="space-y-4">
              <ClosingRulesSummaryPanel token={token} companyCode={companyCode} />
              <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="text-xs text-slate-500">결산 대상 회계기간</div>
                  <div className="mt-1 text-xl font-bold">{period}</div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="text-xs text-slate-500">시산표 계정 수</div>
                  <div className="mt-1 text-xl font-bold tabular-nums">{trialBalance.length}개</div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="text-xs text-slate-500">미결 AR / AP</div>
                  <div className="mt-1 text-xl font-bold tabular-nums">
                    {arEntries.filter((r) => r.status === "OPEN").length} / {apEntries.filter((r) => r.status === "OPEN").length}건
                  </div>
                </div>
                <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="text-xs text-slate-500">기간 잠금 (Hard Lock)</div>
                  <button
                    type="button"
                    disabled={!token || closedPeriods.some((c) => c.companyCode === companyCode && c.periodKey === period)}
                    onClick={() => void runAction("월말마감 잠금", `/api/v1/finance/periods/${period}/close`, { companyCode })}
                    className="mt-2 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white disabled:bg-slate-300"
                  >
                    {closedPeriods.some((c) => c.companyCode === companyCode && c.periodKey === period) ? `${period} 마감 완료` : `${period} 마감 잠금`}
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] shadow-sm">
                <span className="mr-1 font-bold text-slate-600">빠른 이동</span>
                <a href="#fin-kpi-snap" className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 hover:bg-blue-50 hover:text-tabactive">스냅샷</a>
                <a href="#fin-kpi-trend" className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 hover:bg-blue-50 hover:text-tabactive">6개월 추이</a>
                <a href="#fin-kpi-compare" className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 hover:bg-blue-50 hover:text-tabactive">법인 비교</a>
                <a href="#fin-cost-anomaly" className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 hover:bg-blue-50 hover:text-tabactive">이상 징후</a>
                <a href="#fin-reopen" className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 hover:bg-blue-50 hover:text-tabactive">
                  재오픈
                  {(opsAlerts?.pendingReopen ?? 0) > 0 && (
                    <span className="ml-1 rounded-full bg-amber-500 px-1.5 text-[9px] font-bold text-white">
                      {opsAlerts?.pendingReopen}
                    </span>
                  )}
                </a>
              </div>
              <KpiSnapshotPanel token={token} companyCode={companyCode} periodKey={period} />
              <KpiTrendPanel token={token} companyCode={companyCode} />
              <KpiComparePanel token={token} periodKey={period} />
              <CostAnomalyPanel token={token} companyCode={companyCode} />
              <PeriodReopenPanel token={token} companyCode={companyCode} periodKey={period} />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  ↑ 맨 위로
                </button>
              </div>
              <CarryForwardPanel token={token} companyCode={companyCode} periodKey={period} />
              <ClosingChecklistPanel token={token} companyCode={companyCode} periodKey={period} />
              <ListReport
                title="월말마감 이력 (FI-007 · OB52)"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(closedPeriods)}
                rowKey={(r) => r.id}
                emptyMessage={token ? "아직 마감 잠금된 회계기간이 없습니다." : emptyText}
                columns={[
                  { key: "cc", header: "법인", render: (r) => r.companyCode },
                  { key: "p", header: "회계기간", render: (r) => r.periodKey },
                  { key: "by", header: "마감자", render: (r) => r.closedBy ?? "-" },
                  { key: "at", header: "마감일시", render: (r) => r.closedAt },
                ]}
              />
            </div>
          )}
          {!selectedObj && tab === "finance" && subKey === "statements" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
                {["ASSET", "LIABILITY", "EQUITY", "REVENUE", "EXPENSE"].map((t) => {
                  const total = trialBalance
                    .filter((r) => r.accountType === t)
                    .reduce((acc, r) => acc + Number(r.balance || 0), 0);
                  return (
                    <div key={t} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                      <div className="text-xs font-semibold text-slate-500">{t}</div>
                      <div className="mt-1 text-lg font-bold tabular-nums">{total.toLocaleString("ko-KR")}</div>
                    </div>
                  );
                })}
              </div>
              <FxSensitivityPanel token={token} />
              <IcReconcileCashflowPanel token={token} companyCode={companyCode} />
              <IcEliminationPanel token={token} periodKey={period} />
              <ListReport
                title={`KRW 환산 연결 시산표 (FI-008 · 기준통화 ${consolidatedTb?.baseCurrency ?? "KRW"})`}
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(consolidatedTb?.items ?? trialBalance)}
                rowKey={(r) => r.accountCode}
                emptyMessage={emptyText}
                columns={[
                  { key: "c", header: "계정코드", render: (r) => r.accountCode },
                  { key: "n", header: "계정명", render: (r) => r.accountName },
                  { key: "t", header: "유형", render: (r) => r.accountType },
                  { key: "b", header: "환산잔액 (KRW)", align: "right", render: (r) => Number(r.balanceKrw ?? r.balance ?? 0).toLocaleString("ko-KR") },
                ]}
              />
            </div>
          )}
          {!selectedObj && tab === "finance" && subKey === "journals" && (
            <div className="space-y-4">
              <SmartGridShortcutBar
                onExportCsv={() => downloadCsv("journal-summary.csv", ["계정코드", "계정명", "유형", "잔액"], trialBalance.map((r) => [r.accountCode, r.accountName, r.accountType, r.balance]))}
              />
              <ListReport
                title="회계전표 출력 (FI-009 · FB03)"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(trialBalance)}
                rowKey={(r) => r.accountCode}
                emptyMessage={emptyText}
                onExportCsv={() => downloadCsv("journal-summary.csv", ["계정코드", "계정명", "유형", "잔액"], trialBalance.map((r) => [r.accountCode, r.accountName, r.accountType, r.balance]))}
                columns={[
                  { key: "c", header: "계정코드", render: (r) => r.accountCode },
                  { key: "n", header: "계정명", render: (r) => r.accountName },
                  { key: "t", header: "유형", render: (r) => r.accountType },
                  { key: "b", header: "잔액", align: "right", render: (r) => Number(r.balance || 0).toLocaleString("ko-KR") },
                ]}
              />
            </div>
          )}

          {/* 7. 시스템 */}
          {!selectedObj && tab === "system" && subKey === "approvals" && (
            <div className="space-y-4">
              <ListReport title="전자결재 승인함 (SY-001)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(approvals)} rowKey={(r) => r.id} onSelectRow={(r) => setSelectedObj({ title: r.approvalNo, docStatus: r.docType, approvalStatus: r.status, data: r })} emptyMessage={emptyText} columns={[{ key: "no", header: "결재번호", render: (r) => r.approvalNo }, { key: "d", header: "문서유형", render: (r) => r.docType }, { key: "st", header: "결재상태", render: (r) => r.status }, { key: "act", header: "액션", render: (r) => <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>{r.status === "PENDING" && <><button type="button" onClick={() => void runAction("결재 승인", `/api/v1/approvals/${r.id}/decide`, { decision: "APPROVED" })} className="rounded bg-tabactive px-2 py-1 text-[11px] text-white">승인</button><button type="button" onClick={() => void runAction("결재 반려", `/api/v1/approvals/${r.id}/decide`, { decision: "REJECTED" })} className="rounded bg-red-100 px-2 py-1 text-[11px] text-red-700">반려</button></>}</div> }]} />
              <ListReport title="금액 조건별 다단계 결재선 (CM-008 · Wave E)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(approvalLines)} rowKey={(r) => r.id} emptyMessage={emptyText} columns={[{ key: "dt", header: "문서유형", render: (r) => r.docType }, { key: "min", header: "최소금액", align: "right", render: (r) => Number(r.minAmount).toLocaleString("ko-KR") }, { key: "max", header: "최대금액", align: "right", render: (r) => r.maxAmount == null ? "무제한" : Number(r.maxAmount).toLocaleString("ko-KR") }, { key: "s", header: "단계", render: (r) => `${r.stepOrder}차` }, { key: "role", header: "결재역할", render: (r) => r.approverRole }]} />
            </div>
          )}
          {!selectedObj && tab === "system" && subKey === "outbox" && (
            <div className="space-y-4">
              <ListReport title="Outbox / DLQ 모니터 (SY-002)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(outbox?.items ?? [])} rowKey={(r) => r.id} emptyMessage={emptyText} columns={[{ key: "t", header: "이벤트", render: (r) => r.type }, { key: "a", header: "시도", align: "right", render: (r) => r.attempts }, { key: "st", header: "상태", render: (r) => r.archivedAt ? "DLQ" : r.publishedAt ? "PUBLISHED" : "PENDING" }, { key: "act", header: "재처리", render: (r) => r.archivedAt ? <button type="button" onClick={() => void runAction("DLQ 재처리", `/api/v1/if-monitor/outbox/${r.id}/retry`)} className="rounded bg-amber-500 px-2 py-1 text-[11px] text-white">재처리</button> : null }]} />
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold">배치·스케줄 모니터 (Wave I · SM37)</span>
                  <button type="button" disabled={!token} onClick={() => void runAction("배치 실행", "/api/v1/system/batch-jobs", { companyCode, jobName: "MRP_NIGHTLY" })} className="rounded bg-tabactive px-3 py-1 text-[11px] font-semibold text-white disabled:opacity-50">MRP 배치 수동 실행</button>
                </div>
                <ListReport title="배치 실행 이력" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(batchJobs)} rowKey={(r) => r.id} emptyMessage={token ? "실행된 배치가 없습니다." : emptyText} columns={[{ key: "j", header: "작업명", render: (r) => r.jobName }, { key: "st", header: "상태", render: (r) => r.status }, { key: "s", header: "요약", render: (r) => r.summary ?? "-" }, { key: "t", header: "시작시각", render: (r) => r.startedAt }]} />
              </div>
            </div>
          )}
          {!selectedObj && tab === "system" && subKey === "inbox" && (
            <div className="space-y-4">
              <CodificationInboxSummaryPanel token={token} />
              <ListReport title="Inbox 소비 이력 (SY-003)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(inbox?.items ?? [])} rowKey={(r) => r.eventId} emptyMessage={emptyText} columns={[{ key: "id", header: "Event ID", render: (r) => r.eventId }, { key: "t", header: "유형", render: (r) => r.type }, { key: "at", header: "처리시각", render: (r) => r.processedAt }]} />
            </div>
          )}
          {!selectedObj && tab === "system" && subKey === "mdm" && (
            <div className="space-y-4">
              <MultiEntityMatrixPanel token={token} />
              {mdmSnap ? (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
                  {Object.entries(mdmSnap.counts).map(([k, v]) => (
                    <div key={k} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                      <div className="text-xs uppercase text-slate-500">{k}</div>
                      <div className="mt-1 text-2xl font-bold">{String(v)}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-400">{emptyText}</div>
              )}
              <ListReport
                title="품목 마스터 (MD-001)"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(itemsRef)}
                rowKey={(r) => r.itemId}
                emptyMessage={emptyText}
                onExportCsv={() => downloadCsv("items.csv", ["품목코드", "품목명", "유형", "단위"], itemsRef.map((r) => [r.itemCode, r.itemName, r.itemType, r.baseUom]))}
                columns={[
                  { key: "code", header: "품목코드", render: (r) => r.itemCode },
                  { key: "name", header: "품목명", render: (r) => r.itemName },
                  { key: "type", header: "유형", render: (r) => r.itemType },
                  { key: "uom", header: "단위", render: (r) => r.baseUom },
                ]}
              />
              <ListReport
                title="창고·로케이션 (MD-012)"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(warehousesRef)}
                rowKey={(r) => r.warehouseCode}
                emptyMessage={emptyText}
                columns={[
                  { key: "code", header: "창고코드", render: (r) => r.warehouseCode },
                  { key: "name", header: "창고명", render: (r) => r.warehouseName },
                  { key: "cc", header: "법인", render: (r) => r.companyCode },
                ]}
              />

              {/* MD-006 BOM 구성품 조회 */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-xs font-bold text-tabactive">MD-006</span>
                  <h3 className="text-sm font-bold text-slate-900">BOM 구성 · 리비전 조회</h3>
                  <select
                    value={bomItemA}
                    onChange={(e) => setBomItemA(e.target.value)}
                    className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                  >
                    <option value="">모품목 선택...</option>
                    {itemsRef.map((it) => (
                      <option key={it.itemId} value={it.itemId}>{it.itemCode} {it.itemName}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!token || !bomItemA}
                    onClick={() => {
                      erpFetch<any>(`/api/v1/engineering/bom-tree/${bomItemA}`, {}, token)
                        .then((res) => setBomTreeA(Array.isArray(res) ? res : (res?.lines ?? res?.children ?? [])))
                        .catch((err) => setError(err instanceof Error ? err.message : String(err)));
                    }}
                    className="rounded bg-tabactive px-3 py-1 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    BOM 전개 조회
                  </button>
                </div>
                {bomTreeA.length > 0 ? (
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-1.5">구성품목 ID</th>
                        <th className="py-1.5 text-right">소요량</th>
                        <th className="py-1.5">단위</th>
                        <th className="py-1.5">레벨</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bomTreeA.map((b, idx) => (
                        <tr key={idx} className="border-b border-slate-100">
                          <td className="py-1.5 font-mono">{b.componentItemId ?? b.itemId ?? "-"}</td>
                          <td className="py-1.5 text-right tabular-nums">{b.qtyPer ?? b.qty ?? "-"}</td>
                          <td className="py-1.5">{b.uom ?? "EA"}</td>
                          <td className="py-1.5">{b.level ?? 1}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-xs text-slate-400">{token ? "모품목을 선택하고 BOM 전개 조회를 실행하세요." : emptyText}</p>
                )}
              </div>

              {/* SY-004 데이터 이관 도구 (CSV 업로드 → 검증 → 일괄 적재) */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="rounded bg-indigo-50 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700">SY-004</span>
                  <h3 className="text-sm font-bold text-slate-900">데이터 이관 도구 (CSV 업로드 · 검증 · 적재)</h3>
                  <select
                    value={csvTarget}
                    onChange={(e) => setCsvTarget(e.target.value as "customers" | "vendors")}
                    className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                  >
                    <option value="customers">고객 마스터 (code,name)</option>
                    <option value="vendors">공급사 마스터 (code,name)</option>
                  </select>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      file.text().then((txt) => {
                        const rows = txt
                          .split(/\r?\n/)
                          .map((line) => line.trim())
                          .filter(Boolean)
                          .map((line) => line.split(",").map((c) => c.trim()));
                        setCsvPreview(rows.slice(1, 21));
                        setCsvStatus(`검증 완료: 데이터 ${Math.max(0, rows.length - 1)}행 (최대 20행 미리보기)`);
                      });
                    }}
                    className="text-xs"
                  />
                  {csvPreview.length > 0 && (
                    <button
                      type="button"
                      disabled={!token}
                      onClick={async () => {
                        let ok = 0;
                        let fail = 0;
                        for (const r of csvPreview) {
                          const [code, name] = r;
                          if (!code || !name) { fail += 1; continue; }
                          try {
                            const payload = csvTarget === "customers"
                              ? { customerCode: code, customerName: name, companyCode, currency: "KRW" }
                              : { vendorCode: code, vendorName: name, companyCode, currency: "KRW" };
                            await erpFetch(`/api/v1/${csvTarget}`, { method: "POST", body: JSON.stringify(payload) }, token);
                            ok += 1;
                          } catch { fail += 1; }
                        }
                        setCsvStatus(`적재 완료: 성공 ${ok}건 / 실패(중복 포함) ${fail}건`);
                        void loadTab("system");
                      }}
                      className="rounded bg-emerald-600 px-3 py-1 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      검증 행 일괄 적재
                    </button>
                  )}
                </div>
                {csvStatus && <p className="mb-2 text-xs font-semibold text-tabactive">{csvStatus}</p>}
                {csvPreview.length > 0 && (
                  <div className="max-h-40 overflow-y-auto rounded border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <tbody>
                        {csvPreview.map((r, i) => (
                          <tr key={i} className="border-b border-slate-100">
                            <td className="px-2 py-1 font-mono">{r[0]}</td>
                            <td className="px-2 py-1">{r[1]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 신규 9대 영역 확장 화면 (실데이터 연결) */}
          {!selectedObj && tab === "sales" && subKey === "customers" && (
            <ListReport title="고객마스터 (SD-006 · VD03)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(customers)} rowKey={(r) => r.id} emptyMessage={emptyText} onExportCsv={() => downloadCsv("customers.csv", ["고객코드", "고객명", "통화", "상태"], customers.map((r) => [r.customerCode, r.customerName, r.currency, r.status]))} columns={[{ key: "c", header: "고객코드", render: (r) => r.customerCode }, { key: "n", header: "고객명", render: (r) => r.customerName }, { key: "cur", header: "통화", render: (r) => r.currency }, { key: "st", header: "상태", render: (r) => r.status }]} />
          )}
          {!selectedObj && tab === "sales" && subKey === "billing" && (
            <ListReport title="출하·송장 (SD-008 · VF01)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(salesOrders.filter((r) => ["CONFIRMED", "PARTIALLY_ISSUED", "ISSUED", "SHIPPED"].includes(r.status)))} rowKey={(r) => r.id} emptyMessage={emptyText} columns={[{ key: "no", header: "수주번호", render: (r) => r.orderNo }, { key: "ch", header: "채널", render: (r) => r.channel ?? "B2B_CRM" }, { key: "st", header: "출하상태", render: (r) => r.status }, { key: "act", header: "액션", render: (r) => <div className="flex gap-1">{r.status === "ISSUED" && <button type="button" onClick={() => void runAction("송장 청구", `/api/v1/invoices`, { salesOrderId: r.id })} className="rounded bg-emerald-600 px-2 py-1 text-[11px] text-white">청구</button>}<button type="button" onClick={() => window.print()} className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-700">거래명세서 인쇄</button></div> }]} />
          )}
          {!selectedObj && tab === "production" && subKey === "subcontract" && (
            <div className="space-y-4">
              <SubcontractSummaryPanel token={token} companyCode={companyCode} />
              <SubcontractLifecyclePanel
                token={token}
                companyCode={companyCode}
                subcontracts={subcontracts}
                onReload={() => void loadTab("production")}
              />
            </div>
          )}
          {!selectedObj && tab === "production" && ["forecast", "mps", "mes"].includes(subKey) && (
            <div className="space-y-4">
              <ProductionStatusSummaryPanel token={token} companyCode={companyCode} />
              <MrpSummaryPanel token={token} companyCode={companyCode} />
              <ListReport
                title={`${activeSub?.label ?? ""} (${activeSub?.code ?? ""})`}
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(subKey === "forecast" || subKey === "mps" ? mrpRows : prodOrders)}
                rowKey={(r) => r.id ?? r.componentItemId}
                emptyMessage={emptyText}
                columns={
                  subKey === "forecast" || subKey === "mps"
                    ? [{ key: "it", header: "품목 ID", render: (r) => r.componentItemId }, { key: "g", header: "수요/총소요", align: "right", render: (r) => r.grossRequirement }, { key: "h", header: "현재고", align: "right", render: (r) => r.onHandQty }, { key: "s", header: "부족", align: "right", render: (r) => r.shortageQty }]
                    : [{ key: "no", header: "오더번호", render: (r) => r.orderNo }, { key: "st", header: "상태", render: (r) => r.status }, { key: "p", header: "계획", align: "right", render: (r) => r.plannedQty }, { key: "c", header: "양품", align: "right", render: (r) => r.completedQty }]
                }
              />
            </div>
          )}
          {!selectedObj && tab === "procurement" && ["iqc", "transfer", "cyclecount", "safetystock"].includes(subKey) && (
            <div className="space-y-3">
              {(subKey === "transfer" || subKey === "cyclecount") && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const item = itemsRef.find((i) => i.itemId === formState.adjItem) || itemsRef[0];
                    const wh = formState.adjWh || warehousesRef[0]?.warehouseCode || "WH-FG-01";
                    const delta = Number(formState.adjDelta || 0);
                    if (!item || !delta) return setError("품목과 0이 아닌 조정 수량을 입력하세요.");
                    void runAction("재고 수불 반영", "/api/v1/inventory/adjust", {
                      warehouseCode: wh,
                      itemId: item.itemId,
                      companyCode,
                      plantCode,
                      txType: subKey === "cyclecount" ? "CYCLE_COUNT" : formState.adjType || "ADJUST",
                      qtyDelta: delta,
                    });
                  }}
                  className="grid grid-cols-2 gap-2.5 rounded-xl border border-blue-200 bg-blue-50/40 p-4 text-xs md:grid-cols-5"
                >
                  <select value={formState.adjWh || ""} onChange={(e) => setFormState((s) => ({ ...s, adjWh: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                    {(warehousesRef.length ? warehousesRef : [{ warehouseCode: "WH-FG-01", warehouseName: "완제품창고" }, { warehouseCode: "WH-RM-01", warehouseName: "원자재창고" }]).map((w) => <option key={w.warehouseCode} value={w.warehouseCode}>{w.warehouseCode}</option>)}
                  </select>
                  <select value={formState.adjItem || ""} onChange={(e) => setFormState((s) => ({ ...s, adjItem: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                    {itemsRef.map((it) => <option key={it.itemId} value={it.itemId}>{it.itemCode} {it.itemName}</option>)}
                  </select>
                  <select value={formState.adjType || "ADJUST"} onChange={(e) => setFormState((s) => ({ ...s, adjType: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                    <option value="ADJUST">ADJUST (조정)</option>
                    <option value="TRANSFER_IN">TRANSFER_IN (이동입고)</option>
                    <option value="TRANSFER_OUT">TRANSFER_OUT (이동출고)</option>
                    <option value="CYCLE_COUNT">CYCLE_COUNT (실사)</option>
                  </select>
                  <input type="number" step="any" placeholder="증감수량 (+ / -)" value={formState.adjDelta || ""} onChange={(e) => setFormState((s) => ({ ...s, adjDelta: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5" />
                  <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 font-semibold text-white disabled:opacity-50">수불 원장 반영</button>
                </form>
              )}
              <ListReport title={`${activeSub?.label ?? ""} (${activeSub?.code ?? ""})`} filterText={filterText} onFilterChange={setFilterText} rows={byFilter(inventoryRows)} rowKey={(r) => r.id} emptyMessage={emptyText} columns={[{ key: "wh", header: "창고", render: (r) => r.warehouseCode }, { key: "it", header: "품목 ID", render: (r) => r.itemId }, { key: "q", header: "현재고", align: "right", render: (r) => r.qtyOnHand }]} />
            </div>
          )}
          {!selectedObj && tab === "quality" && ["iqc", "ipqc", "oqc", "ncr"].includes(subKey) && (
            <div className="space-y-4">
              {subKey === "ncr" && <CapaSummaryPanel token={token} />}
              {subKey === "ncr" && <NcrDefectPpmPanel token={token} />}
              {subKey === "ncr" && <NcrSummaryPanel token={token} />}
              {(subKey === "iqc" || subKey === "ipqc" || subKey === "oqc") && <InspectionSourceMatrixPanel token={token} />}
              {(subKey === "iqc" || subKey === "ipqc" || subKey === "oqc") && <InspectionSummaryPanel token={token} />}
              <ListReport
                title={`${activeSub?.label ?? ""} (${activeSub?.code ?? ""})`}
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(
                  subKey === "ncr"
                    ? inspections.filter((r) => r.verdict === "FAIL" || r.verdict === "HOLD")
                    : inspections.filter((r) => r.inspectionType === subKey.toUpperCase()),
                )}
                rowKey={(r) => r.id}
                emptyMessage={emptyText}
                columns={[{ key: "no", header: "검사번호", render: (r) => r.inspectionNo }, { key: "t", header: "유형", render: (r) => r.inspectionType }, { key: "v", header: "판정", render: (r) => r.verdict }, { key: "s", header: "출처", render: (r) => r.source }]}
              />
            </div>
          )}
          {!selectedObj && tab === "logistics" && (
            subKey === "hubstock" ? (
              <div className="space-y-4">
                <FifoControlPanel token={token} />
                <ReservationMesConsole token={token} companyCode={companyCode} />
                <ListReport title="판매거점 재고 (LE-001 · MMBEH)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(inventoryRows)} rowKey={(r) => r.id} emptyMessage={emptyText} columns={[{ key: "wh", header: "창고/거점", render: (r) => r.warehouseCode }, { key: "it", header: "품목 ID", render: (r) => r.itemId }, { key: "q", header: "현재고", align: "right", render: (r) => r.qtyOnHand }]} />
              </div>
            ) : subKey === "rma" ? (
              <div className="space-y-4">
                <RmaShipmentSummaryPanel token={token} companyCode={companyCode} />
                <ListReport title="반품·RMA (LE-005 · VA05L)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(salesReturns)} rowKey={(r) => r.id} emptyMessage={emptyText} columns={[{ key: "no", header: "반품번호", render: (r) => r.returnNo }, { key: "rs", header: "사유", render: (r) => r.reason ?? "-" }, { key: "st", header: "상태", render: (r) => r.status }]} />
              </div>
            ) : subKey === "globaltransfer" ? (
              <div className="space-y-4">
                <TransferLaneSummaryPanel token={token} companyCode={companyCode} />
                <TransferSummaryPanel token={token} companyCode={companyCode} />
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const item = itemsRef.find((i) => i.itemId === formState.trItem) || itemsRef[0];
                    if (!item) return setError("품목을 먼저 선택하세요.");
                    void runAction("이전오더 생성", "/api/v1/logistics/transfers", {
                      companyCode,
                      fromPlantCode: plantCode,
                      toPlantCode: formState.trToPlant || "P02",
                      fromWarehouseCode: formState.trFromWh || "WH-FG-01",
                      toWarehouseCode: formState.trToWh || "WH-SF-01",
                      itemId: item.itemId,
                      qty: Number(formState.trQty || 1),
                      uom: item.baseUom || "EA",
                    });
                  }}
                  className="grid grid-cols-2 gap-2.5 rounded-xl border border-blue-200 bg-blue-50/40 p-4 text-xs md:grid-cols-5"
                >
                  <select value={formState.trItem || ""} onChange={(e) => setFormState((s) => ({ ...s, trItem: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                    {itemsRef.map((it) => <option key={it.itemId} value={it.itemId}>{it.itemCode} {it.itemName}</option>)}
                  </select>
                  <select value={formState.trFromWh || "WH-FG-01"} onChange={(e) => setFormState((s) => ({ ...s, trFromWh: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                    {(warehousesRef.length ? warehousesRef : [{ warehouseCode: "WH-FG-01" }, { warehouseCode: "WH-RM-01" }]).map((w) => <option key={w.warehouseCode} value={w.warehouseCode}>출발: {w.warehouseCode}</option>)}
                  </select>
                  <select value={formState.trToWh || "WH-SF-01"} onChange={(e) => setFormState((s) => ({ ...s, trToWh: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                    {(warehousesRef.length ? warehousesRef : [{ warehouseCode: "WH-SF-01" }, { warehouseCode: "WH-QA-01" }]).map((w) => <option key={w.warehouseCode} value={w.warehouseCode}>도착: {w.warehouseCode}</option>)}
                  </select>
                  <input type="number" min="1" placeholder="이전수량" value={formState.trQty || "1"} onChange={(e) => setFormState((s) => ({ ...s, trQty: e.target.value }))} className="rounded border border-slate-300 bg-white px-2 py-1.5" />
                  <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 font-semibold text-white disabled:opacity-50">이전오더 등록</button>
                </form>
                <ListReport
                  title="내부거래 SO/PO 페어링 (Wave L · Intercompany)"
                  filterText={filterText}
                  onFilterChange={setFilterText}
                  rows={byFilter(icPairs)}
                  rowKey={(r) => r.id}
                  emptyMessage={token ? "등록된 내부거래 페어가 없습니다." : emptyText}
                  columns={[
                    { key: "no", header: "페어번호", render: (r) => r.pairNo },
                    { key: "s", header: "매출→매입", render: (r) => `${r.sellerCompanyCode} → ${r.buyerCompanyCode}` },
                    { key: "q", header: "수량", align: "right", render: (r) => r.qty },
                    { key: "st", header: "상태", render: (r) => r.status },
                  ]}
                />
                <ListReport
                  title="해외·거점 이전오더 (LE-002 · In-transit)"
                  filterText={filterText}
                  onFilterChange={setFilterText}
                  rows={byFilter(transfers)}
                  rowKey={(r) => r.id}
                  emptyMessage={token ? "등록된 이전오더가 없습니다." : emptyText}
                  columns={[
                    { key: "no", header: "이전번호", render: (r) => r.transferNo },
                    { key: "r", header: "경로", render: (r) => `${r.fromWarehouseCode} → IN_TRANSIT → ${r.toWarehouseCode}` },
                    { key: "q", header: "수량", align: "right", render: (r) => r.qty },
                    { key: "st", header: "상태", render: (r) => r.status },
                    {
                      key: "act",
                      header: "액션",
                      render: (r) => (
                        <div className="flex gap-1">
                          {r.status === "PLANNED" && <button type="button" onClick={() => void runAction("이전 출고", `/api/v1/logistics/transfers/${r.id}/ship`)} className="rounded bg-tabactive px-2 py-1 text-[11px] text-white">출고</button>}
                          {r.status === "IN_TRANSIT" && <button type="button" onClick={() => void runAction("도착 입고", `/api/v1/logistics/transfers/${r.id}/receive`)} className="rounded bg-emerald-600 px-2 py-1 text-[11px] text-white">입고</button>}
                        </div>
                      ),
                    },
                  ]}
                />
              </div>
            ) : subKey === "customs" ? (
              <div className="space-y-4">
                <CustomsHsPanel token={token} companyCode={companyCode} />
                <ListReport title="관세·원산지 (LE-003 · VX01L)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(purchaseOrders.filter((r) => (r.currency ?? "KRW") !== "KRW" || r.poType === "IMPORT"))} rowKey={(r) => r.id} emptyMessage={token ? "해외/수입 발주 건이 없습니다." : emptyText} columns={[{ key: "no", header: "PO번호", render: (r) => r.poNo }, { key: "c", header: "통화", render: (r) => r.currency }, { key: "st", header: "상태", render: (r) => r.status }]} />
              </div>
            ) : (
              <ListReport title={`${activeSub?.label ?? "운송·선적"} (${activeSub?.code ?? ""})`} filterText={filterText} onFilterChange={setFilterText} rows={byFilter(salesOrders)} rowKey={(r) => r.id} emptyMessage={emptyText} columns={[{ key: "no", header: "수주번호", render: (r) => r.orderNo }, { key: "ch", header: "채널", render: (r) => r.channel ?? "B2B_CRM" }, { key: "st", header: "상태", render: (r) => r.status }, { key: "cur", header: "통화", render: (r) => r.currency }]} />
            )
          )}
          {!selectedObj && tab === "system" && ["roles", "codes", "audit"].includes(subKey) && (
            subKey === "audit" ? (
              <div className="space-y-3">
                <BenchmarkIntegrityGatePanel token={token} companyCode={companyCode} />
                <OpsReadinessPanel token={token} companyCode={companyCode} />
                <AuditBundleButton token={token} companyCode={companyCode} periodKey={period} />
                <AccessLogsPanel token={token} companyCode={companyCode} />
                <ChangeRequestPanel token={token} companyCode={companyCode} />
                <CodeRulesCheckPanel token={token} />
                <CodeRulesPreviewPanel token={token} />
                <OutboxHealthPanel token={token} />
                <OutboxDlqRetryPanel token={token} />
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] shadow-sm">
                  <span className="mr-1 font-bold text-slate-600">빠른 이동</span>
                  <a href="#ops-dlq" className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 hover:bg-blue-50 hover:text-tabactive">
                    DLQ 콘솔
                    {(opsAlerts?.outboxDlq ?? 0) > 0 && (
                      <span className="ml-1 rounded-full bg-rose-500 px-1.5 text-[9px] font-bold text-white">
                        {opsAlerts?.outboxDlq}
                      </span>
                    )}
                  </a>
                  <a href="#ops-integrity" className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 hover:bg-blue-50 hover:text-tabactive">정합성 점검</a>
                  <a href="#ops-health" className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 hover:bg-blue-50 hover:text-tabactive">법인 헬스</a>
                  <a href="#ops-audit-search" className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 hover:bg-blue-50 hover:text-tabactive">감사 검색</a>
                </div>
                <OutboxDlqConsolePanel token={token} />
                <IntegrityCheckPanel token={token} companyCode={companyCode} plantCode={plantCode} />
                <CompanyHealthPanel token={token} />
                <AuditLogSearchPanel token={token} companyCode={companyCode} />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    ↑ 맨 위로
                  </button>
                </div>
                <ConsolidatedAuditPanel token={token} />
                <ListReport
                  title="감사로그 (SY-007 · before/after 추적)"
                  filterText={filterText}
                  onFilterChange={setFilterText}
                  rows={byFilter(auditLogs)}
                  rowKey={(r) => r.id}
                  onSelectRow={(r) => setSelectedObj({ title: `${r.tableName} · ${r.action}`, docStatus: r.action, data: r })}
                  emptyMessage={token ? "기록된 감사로그가 없습니다." : emptyText}
                  onExportCsv={() => downloadCsv("audit-logs.csv", ["테이블", "액션", "대상키", "실행자", "시각"], auditLogs.map((r) => [r.tableName, r.action, r.pkValue, r.actorSub ?? "", r.createdAt]))}
                  columns={[
                    { key: "t", header: "테이블", render: (r) => r.tableName },
                    { key: "a", header: "액션", render: (r) => r.action },
                    { key: "k", header: "대상키", render: (r) => r.pkValue },
                    { key: "u", header: "실행자", render: (r) => r.actorSub ?? "-" },
                    { key: "at", header: "시각", render: (r) => r.createdAt },
                  ]}
                />
              </div>
            ) : subKey === "roles" ? (
              <ListReport
                title="역할별 메뉴/권한 매트릭스 (SY-005 · Wave H RBAC)"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(rbacRows)}
                rowKey={(r) => r.role}
                emptyMessage={emptyText}
                columns={[
                  { key: "r", header: "역할 코드", render: (r) => r.role },
                  { key: "l", header: "역할명", render: (r) => r.label },
                  { key: "s", header: "영업", render: (r) => r.sales },
                  { key: "p", header: "생산", render: (r) => r.production },
                  { key: "m", header: "구매", render: (r) => r.procurement },
                  { key: "q", header: "품질", render: (r) => r.quality },
                  { key: "f", header: "재무", render: (r) => r.finance },
                  { key: "y", header: "시스템", render: (r) => r.system },
                ]}
              />
            ) : (
              <ListReport
                title={`${activeSub?.label ?? ""} (${activeSub?.code ?? ""})`}
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(approvals)}
                rowKey={(r) => r.id}
                emptyMessage={emptyText}
                columns={[
                  { key: "no", header: "결재/문서번호", render: (r) => r.approvalNo },
                  { key: "d", header: "유형", render: (r) => r.docType },
                  { key: "st", header: "상태", render: (r) => r.status },
                ]}
              />
            )
          )}
          {/* QM-011 추적성 조회(Genealogy) 실기능 */}
          {!selectedObj && tab === "quality" && subKey === "audittrail" && (
            <div className="space-y-4">
              <TraceSummaryPanel
                token={token}
                companyCode={companyCode}
                onPickLot={(lotNo) => {
                  setTraceKey(lotNo);
                  if (!token) return;
                  setError("");
                  erpFetch<any[]>(`/api/v1/trace/genealogy/${encodeURIComponent(lotNo)}`, {}, token)
                    .then((res) => setTraceRows(Array.isArray(res) ? res : []))
                    .catch((err) => setError(err instanceof Error ? err.message : String(err)));
                }}
              />
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!token || !traceKey.trim()) return;
                  setError("");
                  erpFetch<any[]>(`/api/v1/trace/genealogy/${encodeURIComponent(traceKey.trim())}`, {}, token)
                    .then((res) => setTraceRows(Array.isArray(res) ? res : []))
                    .catch((err) => setError(err instanceof Error ? err.message : String(err)));
                }}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-xs font-bold text-tabactive">QM-011</span>
                <input
                  value={traceKey}
                  onChange={(e) => setTraceKey(e.target.value)}
                  placeholder="LOT / 시리얼 / 참조키 입력 (예: DEMO-LOT-000001)"
                  className="min-w-[240px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-tabactive focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!token}
                  className="rounded-lg bg-tabactive px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                >
                  역추적 조회
                </button>
              </form>
              <ListReport
                title="추적성 계보 (Genealogy · QM-011)"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(traceRows)}
                rowKey={(r) => r.id ?? `${r.parentKey}-${r.childKey}`}
                emptyMessage={token ? "참조키를 입력해 역추적 조회하세요." : emptyText}
                columns={[
                  { key: "pt", header: "상위 유형", render: (r) => r.parentType ?? "-" },
                  { key: "pk", header: "상위 키", render: (r) => r.parentKey ?? "-" },
                  { key: "ct", header: "하위 유형", render: (r) => r.childType ?? "-" },
                  { key: "ck", header: "하위 키", render: (r) => r.childKey ?? "-" },
                ]}
              />
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!token || !recallLot.trim()) return;
                  erpFetch<any>("/api/v1/quality/recall-simulate", { method: "POST", body: JSON.stringify({ lotNo: recallLot.trim() }) }, token)
                    .then((res) => setRecallResult(res))
                    .catch((err) => setError(err instanceof Error ? err.message : String(err)));
                }}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/40 p-4 shadow-sm"
              >
                <span className="rounded bg-amber-100 px-2 py-0.5 font-mono text-xs font-bold text-amber-800">QM-012</span>
                <input
                  value={recallLot}
                  onChange={(e) => setRecallLot(e.target.value)}
                  placeholder="리콜 시뮬레이션 LOT 번호 (예: DEMO-LOT-000001)"
                  className="min-w-[240px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
                <button type="submit" disabled={!token} className="rounded-lg bg-amber-600 px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
                  리콜 시뮬레이션 실행
                </button>
              </form>
              {recallResult && (
                <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs shadow-sm">
                  <strong>{recallResult.lotNo}</strong> 영향 검사 <strong>{recallResult.impactedInspections?.length ?? 0}건</strong> · 계보 링크 <strong>{recallResult.genealogyLinks?.length ?? 0}건</strong>
                </div>
              )}
            </div>
          )}

          {/* 남은 5개 영역 실데이터 연결 (EDI·금형/설비·성적서·전자세금계산서·인사/총무) */}
          {!selectedObj && tab === "sales" && subKey === "edi" && (
            <ListReport
              title="EDI·고객포털 수신 모니터 (SD-009 · WE02)"
              filterText={filterText}
              onFilterChange={setFilterText}
              rows={byFilter(salesOrders)}
              rowKey={(r) => r.id}
              emptyMessage={emptyText}
              onExportCsv={() => downloadCsv("edi-orders.csv", ["수주번호", "채널", "참조번호", "상태"], salesOrders.map((r) => [r.orderNo, r.channel ?? "B2B_CRM", r.channelRefNo ?? "", r.status]))}
              columns={[
                { key: "no", header: "수주번호", render: (r) => r.orderNo },
                { key: "ch", header: "수신채널", render: (r) => r.channel ?? "B2B_CRM" },
                { key: "ref", header: "외부참조번호", render: (r) => r.channelRefNo ?? r.customerPoNo ?? "-" },
                { key: "st", header: "처리상태", render: (r) => r.status },
              ]}
            />
          )}
          {!selectedObj && tab === "production" && subKey === "equipment" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs text-slate-500">진행/완료 작업지시</div><div className="mt-1 text-2xl font-bold tabular-nums">{prodOrders.length}건</div></div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs text-slate-500">설계변경(ECO/ECR)</div><div className="mt-1 text-2xl font-bold tabular-nums">{ecoRows.length}건</div></div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs text-slate-500">등록 창고/라인</div><div className="mt-1 text-2xl font-bold tabular-nums">{warehousesRef.length}개</div></div>
              </div>
              <ListReport title="금형·설비 연계 작업지시 (PP-009 · IE03)" filterText={filterText} onFilterChange={setFilterText} rows={byFilter(prodOrders)} rowKey={(r) => r.id} emptyMessage={emptyText} columns={[{ key: "no", header: "오더번호", render: (r) => r.orderNo }, { key: "st", header: "상태", render: (r) => r.status }, { key: "p", header: "계획", align: "right", render: (r) => r.plannedQty }, { key: "c", header: "양품", align: "right", render: (r) => r.completedQty }]} />
            </div>
          )}
          {!selectedObj && tab === "quality" && subKey === "coa" && (
            <ListReport
              title="성적서 발행 (CoA/CoC · QM-008 · QC21)"
              filterText={filterText}
              onFilterChange={setFilterText}
              rows={byFilter(inspections.filter((r) => r.verdict === "PASS"))}
              rowKey={(r) => r.id}
              emptyMessage={emptyText}
              columns={[
                { key: "no", header: "검사번호", render: (r) => r.inspectionNo },
                { key: "t", header: "유형", render: (r) => r.inspectionType },
                { key: "lot", header: "LOT", render: (r) => r.lotNo ?? "-" },
                { key: "act", header: "발행", render: () => <button type="button" onClick={() => window.print()} className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-50">CoA 성적서 인쇄</button> },
              ]}
            />
          )}
          {!selectedObj && tab === "finance" && subKey === "etax" && (
            <div className="space-y-4">
              {vatSummary && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs text-slate-500">과세 매출세액 ({vatSummary.taxRegime})</div><div className="mt-1 text-xl font-bold tabular-nums">{vatSummary.outputVatAmount}</div></div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs text-slate-500">매입세액</div><div className="mt-1 text-xl font-bold tabular-nums">{vatSummary.inputVatAmount}</div></div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs text-slate-500">납부 예상세액</div><div className="mt-1 text-xl font-bold tabular-nums text-tabactive">{vatSummary.netVatPayable}</div></div>
                </div>
              )}
              <ListReport
                title="전자세금계산서 발행 대상 (FI-006 · ZTAX)"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter([...arEntries.map((r) => ({ ...r, docKind: "매출(AR)" })), ...apEntries.map((r) => ({ ...r, docKind: "매입(AP)" }))])}
                rowKey={(r) => `${r.docKind}-${r.id}`}
                emptyMessage={emptyText}
                columns={[
                  { key: "k", header: "구분", render: (r) => r.docKind },
                  { key: "id", header: "참조 ID", render: (r) => String(r.id).slice(0, 8) },
                  { key: "amt", header: "금액", align: "right", render: (r) => Number(r.amount ?? 0).toLocaleString("ko-KR") },
                  { key: "st", header: "상태", render: (r) => r.status },
                  { key: "act", header: "발행", render: () => <button type="button" onClick={() => window.print()} className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-50">내역 인쇄</button> },
                ]}
              />
            </div>
          )}
          {!selectedObj && tab === "hr" && (
            subKey === "org" ? (
              <ListReport
                title="조직·부서 현황 (HR-003 · PPOME)"
                filterText={filterText}
                onFilterChange={setFilterText}
                rows={byFilter(hrSummary.departments)}
                rowKey={(r) => r.deptCode}
                emptyMessage={emptyText}
                onExportCsv={() => downloadCsv("departments.csv", ["부서코드", "부서명", "상위부서", "인원"], hrSummary.departments.map((d) => [d.deptCode, d.deptName, d.parentDeptCode ?? "", d.headcount ?? 0]))}
                columns={[
                  { key: "c", header: "부서코드", render: (r) => r.deptCode },
                  { key: "n", header: "부서명", render: (r) => r.deptName },
                  { key: "p", header: "상위부서", render: (r) => r.parentDeptCode ?? "-" },
                  { key: "h", header: "현원", align: "right", render: (r) => r.headcount ?? 0 },
                ]}
              />
            ) : (
              <div className="space-y-4">
                <FixedAssetsPanel token={token} companyCode={companyCode} periodKey={period} />
                {profile && (
                  <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-700 shadow-sm">
                    현재 SSO 로그인 계정 — <strong>{profile.name}</strong> (역할: <strong>{profile.role}</strong> · 법인: <strong>{companyCode}</strong> · 사업장: <strong>{plantCode}</strong>)
                  </div>
                )}
                <ListReport
                  title={`${activeSub?.label ?? "인사기초"} (${activeSub?.code ?? "HR-001"})`}
                  filterText={filterText}
                  onFilterChange={setFilterText}
                  rows={byFilter(hrSummary.employees)}
                  rowKey={(r) => r.empNo}
                  emptyMessage={emptyText}
                  onExportCsv={() => downloadCsv("employees.csv", ["사번", "성명", "부서", "직책", "이메일", "상태"], hrSummary.employees.map((e) => [e.empNo, e.name, e.deptCode ?? "", e.positionTitle ?? "", e.email ?? "", e.status]))}
                  columns={[
                    { key: "no", header: "사번", render: (r) => r.empNo },
                    { key: "n", header: "성명", render: (r) => r.name },
                    { key: "d", header: "부서", render: (r) => r.deptCode ?? "-" },
                    { key: "t", header: "직책", render: (r) => r.positionTitle ?? "-" },
                    { key: "e", header: "이메일", render: (r) => r.email ?? "-" },
                    { key: "st", header: "상태", render: (r) => r.status },
                    ...(subKey === "certs" ? [{ key: "act", header: "증명서", render: () => <button type="button" onClick={() => window.print()} className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-700">증명서 인쇄</button> }] : []),
                  ]}
                />
              </div>
            )
          )}
        </main>
      </div>

      {/* 사용자 가이드 모달 (E2E 시나리오 · Playbook) */}
      {guideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-16"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="flex max-h-[82vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 bg-gnb px-5 py-3.5 text-white">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4" />
                <h2 className="text-sm font-bold">사용자 가이드</h2>
              </div>
              <button
                type="button"
                aria-label="가이드 닫기"
                onClick={() => setGuideOpen(false)}
                className="rounded p-1 hover:bg-white/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex gap-1 border-b border-slate-200 bg-slate-50 px-5 pt-2.5">
              <button
                type="button"
                onClick={() => setGuideTab("scenarios")}
                className={`rounded-t-lg px-4 py-2 text-xs font-bold transition-colors ${
                  guideTab === "scenarios"
                    ? "border border-b-0 border-slate-200 bg-white text-tabactive"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                E2E 시나리오 ({E2E_SCENARIOS.length})
              </button>
              <button
                type="button"
                onClick={() => setGuideTab("playbook")}
                className={`rounded-t-lg px-4 py-2 text-xs font-bold transition-colors ${
                  guideTab === "playbook"
                    ? "border border-b-0 border-slate-200 bg-white text-tabactive"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Playbook ({PLAYBOOKS.length})
              </button>
              <button
                type="button"
                onClick={() => setGuideTab("manual")}
                className={`rounded-t-lg px-4 py-2 text-xs font-bold transition-colors ${
                  guideTab === "manual"
                    ? "border border-b-0 border-slate-200 bg-white text-tabactive"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                사용설명서 ({MANUAL_TOPICS.length})
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {guideTab === "scenarios" ? (
                <div className="space-y-3.5">
                  {E2E_SCENARIOS.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-bold text-tabactive">
                              {s.id}
                            </span>
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                              {s.division}
                            </span>
                            <span
                              className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                                s.status === "통과"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : s.status === "수정됨"
                                  ? "bg-blue-50 text-tabactive"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {s.status}
                            </span>
                          </div>
                          <h3 className="mt-1.5 text-sm font-bold text-slate-900">{s.title}</h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigate(s.targetTab, s.targetSub);
                            setGuideOpen(false);
                          }}
                          className="whitespace-nowrap rounded-lg bg-tabactive px-3 py-1.5 text-xs font-semibold text-white hover:brightness-110"
                        >
                          해당 화면 열기 →
                        </button>
                      </div>
                      <ol className="mt-2.5 list-decimal space-y-1 pl-5 text-xs text-slate-700">
                        {s.steps.map((step, idx) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ol>
                      <div className="mt-2.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800">
                        <span className="font-semibold">기대 결과</span> — {s.expected}
                      </div>
                      {s.actual && (
                        <div className="mt-1.5 rounded-lg bg-slate-50 px-3 py-1.5 text-xs text-slate-700">
                          <span className="font-semibold">실제 확인</span> — {s.actual}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : guideTab === "playbook" ? (
                <div className="space-y-3.5">
                  {PLAYBOOKS.map((pb) => (
                    <div
                      key={pb.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-700">
                              {pb.id}
                            </span>
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                              {pb.role}
                            </span>
                          </div>
                          <h3 className="mt-1.5 text-sm font-bold text-slate-900">{pb.title}</h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigate(pb.targetTab, pb.targetSub);
                            setGuideOpen(false);
                          }}
                          className="whitespace-nowrap rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:brightness-110"
                        >
                          화면 이동 →
                        </button>
                      </div>
                      <p className="mt-2 text-xs text-slate-700">
                        <span className="font-semibold text-slate-900">현장 질문</span> — {pb.question}
                      </p>
                      <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                        {pb.checklist.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="mt-0.5 text-emerald-600">✓</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-2.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs text-slate-800">
                        <span className="font-semibold text-tabactive">실측 결과</span> — {pb.result}
                      </div>
                      <div className="mt-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
                        <span className="font-semibold">의사결정</span> — {pb.decision}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3.5">
                  {MANUAL_TOPICS.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                              {m.id}
                            </span>
                            <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-tabactive">
                              {m.tcode}
                            </span>
                            <span className="text-[11px] text-slate-500">{m.menuPath}</span>
                          </div>
                          <h3 className="mt-1.5 text-sm font-bold text-slate-900">{m.title}</h3>
                          <p className="mt-0.5 text-xs text-slate-600">{m.purpose}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigate(m.targetTab, m.targetSub);
                            setGuideOpen(false);
                          }}
                          className="whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          화면 열기 →
                        </button>
                      </div>
                      <ol className="mt-2.5 list-decimal space-y-1 pl-5 text-xs text-slate-700">
                        {m.steps.map((step, idx) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ol>
                      <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
                        {m.terms.map((t) => (
                          <span key={t.term} className="rounded border border-slate-200 bg-slate-50 px-2 py-1">
                            <b>{t.term}</b> — {t.meaning}
                          </span>
                        ))}
                      </div>
                      <ul className="mt-2 space-y-1 text-[11px] text-slate-600">
                        {m.knowledge.map((k, idx) => (
                          <li key={idx}>• {k}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Wave K 정형 A4 출력 모달 */}
      {printDoc && (
        <PrintDocument
          type={printDoc.type}
          docNo={printDoc.docNo}
          partnerName={printDoc.partnerName}
          amount={printDoc.amount}
          note={printDoc.note}
          onClose={() => setPrintDoc(null)}
        />
      )}

      {/* T-Code 검색 모달 (Ctrl+K) */}
      {tcodeOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 pt-24"
          onClick={() => setTcodeOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              autoFocus
              value={tcodeQuery}
              onChange={(e) => setTcodeQuery(e.target.value)}
              placeholder="T-Code 또는 메뉴명 입력 (예: VA01, ME21N, FB50)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-tabactive focus:outline-none"
            />
            <ul className="mt-2 max-h-72 overflow-y-auto text-sm">
              {tcodeMatches.map((m) => (
                <li key={`${m.tab}-${m.subKey}`}>
                  <button
                    type="button"
                    onClick={() => navigate(m.tab, m.subKey)}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 hover:bg-blue-50"
                  >
                    <span>{m.label}</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
                      {m.code}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      <ShortcutCheatsheetModal />
    </div>
  );
}

// AX-ERP 사업부문 메뉴·업무코드·T-Code 단일 레지스트리 (9대 영역 · 전체 표준 메뉴)
export type DomainTab =
  | "my"
  | "dashboard"
  | "sales"
  | "production"
  | "procurement"
  | "quality"
  | "logistics"
  | "finance"
  | "hr"
  | "system";

export interface SubMenuItem {
  code: string;
  key: string;
  label: string;
  tcode?: string;
}

export interface DomainMenuDef {
  id: DomainTab;
  label: string;
  subItems: SubMenuItem[];
}

export const DOMAIN_MENUS: DomainMenuDef[] = [
  {
    id: "dashboard",
    label: "대시보드",
    subItems: [
      { code: "DB-01", key: "overview", label: "역할별 홈 · 경영 KPI", tcode: "DB01" },
      { code: "DB-02", key: "alerts", label: "알림·할일 Worklist", tcode: "AL01" },
      { code: "DB-03", key: "copilot", label: "AI Agent Copilot", tcode: "AI01" },
    ],
  },
  {
    id: "sales",
    label: "영업·수주",
    subItems: [
      { code: "SD-002", key: "quotes", label: "견적", tcode: "VA21" },
      { code: "SD-001", key: "orders", label: "수주", tcode: "VA01" },
      { code: "SD-005", key: "contracts", label: "납품지시 · 계약", tcode: "VA41" },
      { code: "SD-008", key: "billing", label: "출하·송장", tcode: "VF01" },
      { code: "SD-003", key: "returns", label: "반품", tcode: "VA05" },
      { code: "SD-004", key: "prices", label: "가격정책", tcode: "VK11" },
      { code: "SD-006", key: "customers", label: "고객마스터", tcode: "VD03" },
      { code: "SD-007", key: "analytics", label: "영업 분석", tcode: "MCTA" },
      { code: "SD-009", key: "edi", label: "EDI·고객포털", tcode: "WE02" },
    ],
  },
  {
    id: "production",
    label: "생산·계획",
    subItems: [
      { code: "PP-004", key: "sop", label: "S&OP", tcode: "MD61" },
      { code: "PP-005", key: "forecast", label: "수요예측", tcode: "MD62" },
      { code: "PP-006", key: "mps", label: "MPS", tcode: "MD41" },
      { code: "PP-002", key: "mrp", label: "MRP", tcode: "MD04" },
      { code: "PP-001", key: "orders", label: "작업지시", tcode: "CO01" },
      { code: "PP-007", key: "mes", label: "공정진행(Light MES)", tcode: "CO11N" },
      { code: "PP-008", key: "subcontract", label: "외주(사급·유상)", tcode: "ME2O" },
      { code: "PP-003", key: "eco", label: "설계변경(ECO/ECR)", tcode: "CC01" },
      { code: "PP-009", key: "equipment", label: "금형·설비", tcode: "IE03" },
    ],
  },
  {
    id: "procurement",
    label: "구매·자재",
    subItems: [
      { code: "MM-002", key: "pr", label: "구매요청", tcode: "ME51N" },
      { code: "MM-001", key: "po", label: "발주", tcode: "ME21N" },
      { code: "MM-009", key: "iqc", label: "입고검사", tcode: "QA32" },
      { code: "MM-003", key: "inventory", label: "재고·수불", tcode: "MMBE" },
      { code: "MM-010", key: "transfer", label: "창고이동", tcode: "MB1B" },
      { code: "MM-011", key: "cyclecount", label: "재고실사", tcode: "MI04" },
      { code: "MM-004", key: "eval", label: "공급업체 평가", tcode: "ME61" },
      { code: "MM-012", key: "safetystock", label: "안전재고", tcode: "MD07" },
      { code: "MM-005", key: "contracts", label: "구매계약 관리", tcode: "ME31K" },
      { code: "MM-006", key: "category", label: "카테고리별 구매", tcode: "ME57" },
      { code: "MM-007", key: "customs", label: "수입 통관관리", tcode: "VX01" },
      { code: "MM-008", key: "analytics", label: "구매 분석", tcode: "MCE1" },
    ],
  },
  {
    id: "quality",
    label: "품질·규제",
    subItems: [
      { code: "QM-001", key: "inspections", label: "수입·공정·출하 검사", tcode: "QA01" },
      { code: "QM-004", key: "iqc", label: "수입검사", tcode: "QA01I" },
      { code: "QM-005", key: "ipqc", label: "공정검사", tcode: "QA01P" },
      { code: "QM-006", key: "oqc", label: "출하검사", tcode: "QA01O" },
      { code: "QM-007", key: "ncr", label: "부적합(NCR)", tcode: "QM02" },
      { code: "QM-002", key: "capa", label: "시정조치(CAPA)", tcode: "QM01" },
      { code: "QM-003", key: "udi", label: "UDI·라벨", tcode: "UD01" },
      { code: "QM-008", key: "coa", label: "성적서", tcode: "QC21" },
      { code: "QM-009", key: "audittrail", label: "감사추적", tcode: "AUT10" },
    ],
  },
  {
    id: "logistics",
    label: "물류·유통",
    subItems: [
      { code: "LE-001", key: "hubstock", label: "판매거점 재고", tcode: "MMBEH" },
      { code: "LE-002", key: "globaltransfer", label: "해외 이전(Transfer)", tcode: "VL10B" },
      { code: "LE-003", key: "customs", label: "관세·원산지", tcode: "VX01L" },
      { code: "LE-004", key: "shipping", label: "운송·선적", tcode: "VL06O" },
      { code: "LE-005", key: "rma", label: "반품·RMA", tcode: "VA05L" },
    ],
  },
  {
    id: "finance",
    label: "재무·원가",
    subItems: [
      { code: "FI-001", key: "tb", label: "전표 · 시산표", tcode: "FB50" },
      { code: "FI-005", key: "arap", label: "매출·매입 (AR/AP)", tcode: "FBL5N" },
      { code: "FI-002", key: "vat", label: "부가세·원천세", tcode: "VF03" },
      { code: "FI-006", key: "etax", label: "전자세금계산서", tcode: "ZTAX" },
      { code: "FI-004", key: "costing", label: "제조원가(표준·실제)", tcode: "CK11N" },
      { code: "FI-007", key: "closing", label: "월말마감", tcode: "OB52" },
      { code: "FI-008", key: "statements", label: "연결결산 · 재무제표", tcode: "F.01" },
      { code: "FI-003", key: "fx", label: "환율·다통화", tcode: "OB08" },
      { code: "FI-009", key: "journals", label: "회계전표 출력", tcode: "FB03" },
    ],
  },
  {
    id: "hr",
    label: "인사·총무",
    subItems: [
      { code: "HR-001", key: "master", label: "인사기초", tcode: "PA20" },
      { code: "HR-002", key: "payroll", label: "근태·급여", tcode: "PT60" },
      { code: "HR-003", key: "org", label: "조직·권한", tcode: "PPOME" },
      { code: "HR-004", key: "certs", label: "증명서", tcode: "ZCERT" },
      { code: "HR-005", key: "assets", label: "자산", tcode: "AW01N" },
    ],
  },
  {
    id: "system",
    label: "시스템",
    subItems: [
      { code: "SY-004", key: "mdm", label: "마스터(품목·BOM·라우팅)", tcode: "MD01" },
      { code: "SY-001", key: "approvals", label: "워크플로우", tcode: "WF01" },
      { code: "SY-005", key: "roles", label: "권한·역할", tcode: "PFCG" },
      { code: "SY-002", key: "outbox", label: "인터페이스 모니터 (Outbox)", tcode: "IF01" },
      { code: "SY-003", key: "inbox", label: "Inbox 소비 이력", tcode: "IF02" },
      { code: "SY-006", key: "codes", label: "코드·공통", tcode: "SM30" },
      { code: "SY-007", key: "audit", label: "감사로그", tcode: "SLG1" },
    ],
  },
];

export interface RecentEntry {
  tab: DomainTab;
  subKey: string;
  label: string;
  code: string;
}

export const ALL_SUB_ITEMS: RecentEntry[] = DOMAIN_MENUS.flatMap((m) =>
  m.subItems.map((s) => ({
    tab: m.id,
    subKey: s.key,
    label: s.label,
    code: s.tcode ?? s.code,
  })),
);

// AX-ERP 사업부문 메뉴·업무코드·T-Code 단일 레지스트리
export type DomainTab =
  | "my"
  | "dashboard"
  | "sales"
  | "production"
  | "procurement"
  | "quality"
  | "finance"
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
      { code: "DB-01", key: "overview", label: "경영 대시보드", tcode: "DB01" },
      { code: "DB-02", key: "alerts", label: "이상 알림 Worklist", tcode: "AL01" },
      { code: "DB-03", key: "copilot", label: "AI Agent Copilot", tcode: "AI01" },
    ],
  },
  {
    id: "sales",
    label: "영업·수주",
    subItems: [
      { code: "SD-001", key: "orders", label: "수주관리", tcode: "VA01" },
      { code: "SD-002", key: "quotes", label: "견적관리", tcode: "VA21" },
      { code: "SD-003", key: "returns", label: "반품관리 (RMA)", tcode: "VA05" },
      { code: "SD-004", key: "prices", label: "가격정책", tcode: "VK11" },
      { code: "SD-005", key: "contracts", label: "판매계약 관리", tcode: "VA41" },
      { code: "SD-006", key: "service", label: "서비스오더", tcode: "IW51" },
      { code: "SD-007", key: "analytics", label: "영업 분석", tcode: "MCTA" },
      { code: "LE-001", key: "logistics", label: "물류·출하 관리", tcode: "VL06O" },
    ],
  },
  {
    id: "production",
    label: "생산·계획",
    subItems: [
      { code: "PP-001", key: "orders", label: "생산오더·작업지시", tcode: "CO01" },
      { code: "PP-002", key: "mrp", label: "MRP 자재소요", tcode: "MD04" },
      { code: "PP-003", key: "eco", label: "설계변경 (ECO/ECR)", tcode: "CC01" },
      { code: "PP-004", key: "sop", label: "SCM 수요/공급계획", tcode: "MD61" },
    ],
  },
  {
    id: "procurement",
    label: "구매·자재",
    subItems: [
      { code: "MM-001", key: "po", label: "발주관리 (PO)", tcode: "ME21N" },
      { code: "MM-002", key: "pr", label: "구매요청 (PR)", tcode: "ME51N" },
      { code: "MM-003", key: "inventory", label: "재고·수불", tcode: "MMBE" },
      { code: "MM-004", key: "eval", label: "공급업체 평가", tcode: "ME61" },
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
      { code: "QM-002", key: "capa", label: "CAPA 조치", tcode: "QM01" },
      { code: "QM-003", key: "udi", label: "UDI 메타 (MFDS)", tcode: "UD01" },
    ],
  },
  {
    id: "finance",
    label: "재무·원가",
    subItems: [
      { code: "FI-001", key: "tb", label: "시산표", tcode: "FB50" },
      { code: "FI-002", key: "vat", label: "부가세 집계 (KR)", tcode: "VF03" },
      { code: "FI-003", key: "fx", label: "환율·다통화", tcode: "OB08" },
      { code: "FI-004", key: "costing", label: "원가 실행", tcode: "CK11N" },
      { code: "FI-005", key: "arap", label: "채권·채무 관리", tcode: "FBL5N" },
      { code: "FI-007", key: "closing", label: "결산관리", tcode: "OB52" },
      { code: "FI-008", key: "statements", label: "손익·재무상태표", tcode: "F.01" },
      { code: "FI-009", key: "journals", label: "회계전표 출력", tcode: "FB03" },
    ],
  },
  {
    id: "system",
    label: "시스템",
    subItems: [
      { code: "SY-001", key: "approvals", label: "전자결재 승인함", tcode: "WF01" },
      { code: "SY-002", key: "outbox", label: "Outbox / DLQ 모니터", tcode: "IF01" },
      { code: "SY-003", key: "inbox", label: "Inbox 소비 이력", tcode: "IF02" },
      { code: "SY-004", key: "mdm", label: "MDM Snapshot", tcode: "MD01" },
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

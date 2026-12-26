// 사용자 가이드: 사업군별 E2E 시나리오 북 & 운영 Playbook 데이터
import type { DomainTab } from "./menu";

export interface E2eScenario {
  id: string;
  division: string;
  title: string;
  steps: string[];
  expected: string;
  targetTab: DomainTab;
  targetSub: string;
}

export interface PlaybookItem {
  id: string;
  role: string;
  title: string;
  checklist: string[];
}

export const E2E_SCENARIOS: E2eScenario[] = [
  {
    id: "E2E-01",
    division: "전자부품 (FPCB·커넥터)",
    title: "O2C 수주 → 출하지시 → WMS 출고 → 청구",
    steps: [
      "영업·수주 > 수주관리(VA01)에서 수주 확인",
      "DRAFT 수주 행의 [확정] 버튼으로 출하지시 및 Outbox 발행",
      "WMS 출고완료 소비 후 [청구]로 송장/AR/매출인식 생성",
    ],
    expected: "수주 상태 ISSUED, 매출채권(AR) 및 매출 Trend 즉시 반영",
    targetTab: "sales",
    targetSub: "orders",
  },
  {
    id: "E2E-02",
    division: "의료기기 (MFDS UDI)",
    title: "품질 검사 → CAPA 조치 → MFDS UDI 추적",
    steps: [
      "품질·규제 > 수입·공정·출하 검사(QA01)에서 FAIL/HOLD 확인",
      "CAPA 조치(QM01)에서 DEMO-CAPA-000001 개선계획 확인",
      "UDI 메타(UD01)에서 규제기관 MFDS 기본 등록 확인",
    ],
    expected: "품질 이상 알림이 Pilot Worklist와 GNB 알림 종에 동시 노출",
    targetTab: "quality",
    targetSub: "inspections",
  },
  {
    id: "E2E-03",
    division: "배터리·전력 (ESS·팩)",
    title: "BOM 전개 → 생산오더 확정 → MRP 자재부족 탐지",
    steps: [
      "생산·계획 > 생산오더·작업지시(CO01)에서 진행 중 오더 확인",
      "PLANNED 오더는 [확정] 버튼으로 RELEASE 전환",
      "MRP 자재소요(MD04)에서 부족 품목 및 수량(붉은색 강조) 확인",
    ],
    expected: "MDM 동기화 BOM(19라인) 기반 소요량/부족수량 자동 산출",
    targetTab: "production",
    targetSub: "mrp",
  },
  {
    id: "E2E-04",
    division: "소비재·공통 구매 (P2P)",
    title: "구매요청(PR) → 발주(PO) 승인 → 공급업체 평가",
    steps: [
      "구매·자재 > 구매요청(ME51N)에서 PR 승인",
      "발주관리(ME21N)에서 DRAFT 발주 [승인] 및 납기지연 PO 확인",
      "공급업체 평가(ME61)에서 가중점수(품질40/납기40/단가20) 등급 확인",
    ],
    expected: "MDM 공급사(6건) 연동 및 승인 상태 정상 전이",
    targetTab: "procurement",
    targetSub: "po",
  },
  {
    id: "E2E-05",
    division: "재무·원가 (FI/CO)",
    title: "시산표 · 국내 부가세(10%) · 환율 · 원가 실행",
    steps: [
      "재무·원가 > 시산표(FB50)에서 차대변 계정 잔액 확인",
      "부가세 집계(VF03)에서 KR_VAT_10 매출/매입/납부예상세액 확인",
      "환율(OB08) 및 원가 실행(CK11N)에서 기간별 원가 조회",
    ],
    expected: "월마감 이후 전표는 소급 수정 대신 역분개 전표만 허용",
    targetTab: "finance",
    targetSub: "vat",
  },
  {
    id: "E2E-06",
    division: "시스템·I/F (MDM/PLM/MES)",
    title: "전자결재 분리 · Outbox/DLQ 재처리 · MDM Snapshot",
    steps: [
      "시스템 > 전자결재 승인함(WF01)에서 승인/반려 처리",
      "Outbox / DLQ 모니터(IF01)에서 적체 건 확인 및 [재처리]",
      "MDM Snapshot(MD01)에서 품목·창고·고객·공급사·BOM 건수 확인",
    ],
    expected: "문서 상태와 결재 상태가 분리되고, 기준정보 정합성 즉시 확인",
    targetTab: "system",
    targetSub: "mdm",
  },
];

export const PLAYBOOKS: PlaybookItem[] = [
  {
    id: "PB-01",
    role: "일일 운영 (Hypercare)",
    title: "아침 10분 시스템 상태 점검",
    checklist: [
      "대시보드 > 주요 KPI 7카드에서 위험(빨간색) 배지 여부 확인",
      "GNB 종 아이콘(알림 센터)에서 HIGH 알림 담당자 배정",
      "시스템 > Outbox / DLQ 모니터(IF01)에서 DLQ 0건 확인",
      "AI Agent Copilot에 '오늘 브리핑' 질의로 핵심 리스크 요약 확보",
    ],
  },
  {
    id: "PB-02",
    role: "영업 · 구매 담당자",
    title: "전표 상태와 결재 상태 구분 원칙",
    checklist: [
      "Object Page 헤더의 '문서 · 상태'와 '결재 · 상태'를 별도로 확인",
      "납기 지연 PO는 공급업체 평가(ME61) 납기 점수에 반영",
      "목록 화면 우측 [CSV] / [인쇄]로 주간 보고서 즉시 추출",
    ],
  },
  {
    id: "PB-03",
    role: "재무 · 시스템 관리자",
    title: "장애 / 월마감 예외 대응 절차",
    checklist: [
      "월마감 기간 수정 요청 시 원전표를 고치지 말고 역분개 전표 생성",
      "DLQ 적체 발생 시 원인 해소 후 [재처리] 클릭해 워커 재전송",
      "T-Code가 필요 없으면 우상단 톱니바퀴(환경 설정)에서 표시 OFF",
      "단축키 Ctrl+K로 T-Code 검색 모달을 언제든 호출 가능",
    ],
  },
];

// 사용자 가이드 단일 레지스트리: E2E 시나리오 북 · 현장 플레이북 · 화면별 사용설명서
import type { DomainTab } from "./menu";

export interface E2eScenario {
  id: string;
  division: string;
  title: string;
  steps: string[];
  expected: string;
  actual?: string;
  status: "통과" | "수정됨" | "미확인";
  targetTab: DomainTab;
  targetSub: string;
}

export interface PlaybookItem {
  id: string;
  role: string;
  title: string;
  question: string;
  result: string;
  decision: string;
  checklist: string[];
  targetTab: DomainTab;
  targetSub: string;
}

export interface ManualTopic {
  id: string;
  title: string;
  tcode: string;
  purpose: string;
  menuPath: string;
  steps: string[];
  terms: { term: string; meaning: string }[];
  knowledge: string[];
  targetTab: DomainTab;
  targetSub: string;
}

export const E2E_SCENARIOS: E2eScenario[] = [
  {
    id: "E2E-01",
    division: "전자부품 (O2C)",
    title: "견적 → 수주 → 출하지시 → WMS 출고 → 청구",
    steps: [
      "영업·수주 > 수주(VA01)에서 수주 상태 분포 및 견적 전환율 확인",
      "가격정책(VK11)에서 기간 중복·할인구간 역전 오류 0건(CLEAN) 확인",
      "영업 분석(MCTA)에서 월별 매출·채널별 비중 확인",
    ],
    expected: "견적 전환율·월별 매출이 실데이터와 일치하고 가격 충돌이 0건",
    actual: "AX 수주 15건, 견적 전환율 80.0%(4/5), 가격 충돌 0건 확인",
    status: "통과",
    targetTab: "sales",
    targetSub: "orders",
  },
  {
    id: "E2E-02",
    division: "의료기기 (MFDS UDI)",
    title: "품질 검사 → CAPA 조치 → MFDS UDI 추적",
    steps: [
      "품질·규제 > 수입·공정·출하 검사에서 FPY 및 출처 교차 매트릭스 확인",
      "부적합(NCR) 화면에서 PPM 지표 및 CAPA 기한초과 건수 확인",
      "UDI·라벨(UD01)에서 규제기관(MFDS/FDA/EU_MDR) 만료 경보 확인",
    ],
    expected: "검사 출처별 FPY와 NCR/CAPA/UDI 지표가 API 응답과 동일하게 노출",
    actual: "검사 16건(FPY 81.25%), NCR 3건(2,745.37 PPM), UDI 3건/라벨 3건 확인",
    status: "통과",
    targetTab: "quality",
    targetSub: "ncr",
  },
  {
    id: "E2E-03",
    division: "배터리·전력 (PP/PLM)",
    title: "S&OP · ECO · 작업지시 진척 및 실적 수율",
    steps: [
      "생산·계획 > S&OP(MD61)에서 기간별 수요예측·실적 편차 확인",
      "설계변경(CC01)에서 ECO/ECR 승인 현황 확인",
      "작업지시(CO01)에서 완료율과 실적 수율 확인",
    ],
    expected: "예측·작업지시·실적 수율이 DB 정본과 일치",
    actual: "S&OP 4건, ECO/ECR 10건(APPROVED), 실적 33건(수율 99.61%) 확인",
    status: "통과",
    targetTab: "production",
    targetSub: "orders",
  },
  {
    id: "E2E-04",
    division: "구매·자재 (P2P)",
    title: "구매요청(PR) → 발주(PO) → 공급사 평가 → 통관",
    steps: [
      "구매·자재 > 구매요청(ME51N)에서 PR 상태 및 PO 결재 현황 확인",
      "공급업체 평가(ME61)에서 등급 분포(S/A/B)와 가중 평균 확인",
      "수입 통관관리(VX01)에서 실효 관세율·Landed Cost 합계 확인",
    ],
    expected: "과입고 PO 라인이 0건이고 통관·평가 집계가 일치",
    actual: "PR 4/PO 3, 평가 5건(평균 85.32), 통관 2건(실효관세율 7.67%) 확인",
    status: "통과",
    targetTab: "procurement",
    targetSub: "pr",
  },
  {
    id: "E2E-05",
    division: "재무·원가 (FI/CO)",
    title: "대차평형 · 부가세(KR_VAT_10) · 감사 준비도 · 원가차이",
    steps: [
      "재무·원가 > 시산표(FB50)에서 GL 감사 준비도 및 대차평형 확인",
      "부가세·원천세(VF03)에서 국가별 세금코드 커버리지·시뮬레이터 확인",
      "원가실행 화면에서 임계치 경보 및 양품 수율 상관 확인",
    ],
    expected: "차대변 차액 0, 활성 세금코드 4개국 정상 조회",
    actual: "대차차액 0.0(전표 0건 빈 상태), 세금코드 4개국(JP/KR/US/VN), 원가차이 0건(빈 상태)",
    status: "미확인",
    targetTab: "finance",
    targetSub: "vat",
  },
  {
    id: "E2E-06",
    division: "물류·유통 (LE)",
    title: "FIFO Lot 우선출하 대기열 · 이전 경로 · 반품/출하지시",
    steps: [
      "물류·유통 > 판매거점 재고에서 FIFO 소진율과 우선출하 대기열 확인",
      "해외 이전(VL10B)에서 경로별(P01→P02) 물량 및 내부거래 페어 확인",
      "반품·RMA(VA05L)에서 반품·출하지시 상태 분포 확인",
    ],
    expected: "음수 재고 LOT 0건, 입고일순 FIFO 대기열 정렬 유지",
    actual: "LOT 3건(720.0, 음수 0), P01→P02 3건, 내부거래 2건, RMA 5건/SI 7건 확인",
    status: "통과",
    targetTab: "logistics",
    targetSub: "hubstock",
  },
  {
    id: "E2E-07",
    division: "시스템·I/F (MDM/WF)",
    title: "다법인 격리 매트릭스 · 인박스 · 채번 · Outbox/DLQ",
    steps: [
      "시스템 > MDM Snapshot에서 법인/사업장 격리 매트릭스 확인",
      "Inbox 소비 이력에서 채번 규칙 수 및 이벤트 누적 건수 확인",
      "감사추적 화면에서 전사 10대 무결성 게이트와 DLQ 0건 확인",
    ],
    expected: "Outbox DLQ 0건, 10대 도메인 무결성 게이트 전항목 임계치 PASS",
    actual: "법인 2(AX/DEMO), 채번 20종/인박스 327건, Outbox 57/57(DLQ 0), 게이트 10/10 PASS",
    status: "통과",
    targetTab: "system",
    targetSub: "audit",
  },
  {
    id: "E2E-08",
    division: "UI·접근성 (브라우저)",
    title: "SSO 로그인 후 전 화면 시각·버튼 클릭 E2E",
    steps: [
      "브라우저에서 http://127.0.0.1:5184 접속 후 SSO 로그인 수행",
      "상단 Ctrl+K T-Code 이동, CSV 내보내기, A4 인쇄 미리보기 동작 확인",
      "브라우저 콘솔 에러 및 네트워크 4xx/5xx 0건 확인",
    ],
    expected: "로그인 상태에서 전 탭 렌더링 및 콘솔·네트워크 오류 0건",
    actual: "SSO 로그인 세션 필요로 자동 검증 미수행 (사용자 직접 로그인 후 점검 권장)",
    status: "미확인",
    targetTab: "dashboard",
    targetSub: "overview",
  },
];

export const PLAYBOOKS: PlaybookItem[] = [
  {
    id: "PB-01",
    role: "일일 운영 (Hypercare)",
    title: "아침 10분 시스템 상태 · 무결성 점검",
    question: "오늘 영업·물류·재무 배치와 이벤트 연동에 이상이 없는가",
    result: "Outbox 57/57 발행(DLQ 0건), 채번 20종, 인박스 327건, 10대 무결성 게이트 10/10 PASS",
    decision: "DLQ > 0 또는 음수 재고·과입고 > 0 발생 시 즉시 원인 이벤트를 격리하고 담당자에게 할당한다",
    checklist: [
      "시스템 > 감사추적에서 전사 10대 무결성 게이트 PASS 여부 확인",
      "Outbox / DLQ 콘솔에서 DLQ 0건 및 대기 건수 임계치 확인",
      "다법인 매트릭스(OX02)에서 법인별 전표·수주·발주 이상 급증 여부 확인",
    ],
    targetTab: "system",
    targetSub: "audit",
  },
  {
    id: "PB-02",
    role: "영업 · 가격 관리자",
    title: "수주 확정 전 단가 충돌·전환율 점검",
    question: "특정 고객·품목에 중복 가격정책이나 역전된 할인구간이 있는가",
    result: "유효 정책 4/4, 기간 중복 0건, 할인구간 역전 0건(CLEAN), 견적 전환율 80.0%(4/5)",
    decision: "충돌 감지 시 만료일을 조정한 뒤 수주를 확정하며, 30일 내 만료 예정 정책을 사전 갱신한다",
    checklist: [
      "가격정책(VK11)에서 기간 중복 충돌·할인구간 역전 오류 0건 확인",
      "수주(VA01)에서 DRAFT/CONFIRMED/ISSUED 병목 구간 확인",
      "영업 분석(MCTA)에서 채널별 매출 비중 및 월별 추이 확인",
    ],
    targetTab: "sales",
    targetSub: "prices",
  },
  {
    id: "PB-03",
    role: "구매 · 자재 담당자",
    title: "발주·입고·수입통관 리스크 관리",
    question: "과입고·저등급 공급사·장기 미정산 외주 오더가 있는가",
    result: "과입고 PO 0건, 공급사 평가 평균 85.32점(S 1/A 3/B 1), 통관 2건(실효관세율 7.67%)",
    decision: "B등급 이하 공급사는 발주 물량 배분 전 품질·납기 개선 계획을 확인하고 통관 지연을 선제 추적한다",
    checklist: [
      "구매요청(ME51N)에서 미전환 PR(DRAFT) 10건 이하 유지 여부 확인",
      "공급업체 평가(ME61)에서 등급 분포 및 항목별 평균 점수 확인",
      "수입 통관관리(VX01)에서 INSPECTED 대기 건의 통관 완료 일정 확인",
    ],
    targetTab: "procurement",
    targetSub: "eval",
  },
  {
    id: "PB-04",
    role: "품질 · 규제 담당자",
    title: "검사 합격률(FPY) 저하 · CAPA 기한초과 대응",
    question: "어느 검사 유형·출처에서 불량이 집중되고 기한 초과 CAPA가 있는가",
    result: "전체 FPY 81.25%(16건), NCR 3건(2,745.37 PPM), CAPA 10건(기한초과 9건), UDI 만료 0건",
    decision: "기한 초과 CAPA부터 우선 클로징하고, FPY가 낮은 QMS·MES 출처 품목의 수입검사를 강화한다",
    checklist: [
      "검사 화면에서 유형×출처 교차 매트릭스 FPY 최저 셀 식별",
      "부적합(NCR) 화면에서 기한초과 CAPA 담당자·완료예정일 재지정",
      "UDI·라벨(UD01)에서 90일 내 만료 예정 건 사전 점검",
    ],
    targetTab: "quality",
    targetSub: "ncr",
  },
  {
    id: "PB-05",
    role: "재무 · 시스템 관리자",
    title: "월마감 체크리스트 · 역분개 통제 절차",
    question: "마감 기간 전표가 대차평형을 유지하고 체크리스트가 완료됐는가",
    result: "대차차액 0.0, 자동분개 규칙 4건, 체크리스트 0/5 완료(실전표 0건 빈 상태)",
    decision: "실제 전표·원가 실행 후 체크리스트를 5/5로 완료하고, 마감 후 수정은 원전표 변경 대신 역분개만 허용한다",
    checklist: [
      "시산표(FB50)에서 GL 감사 준비도 스코어카드와 차대변 차액 0 확인",
      "마감 화면에서 체크리스트 항목별 완료 상태 및 재오픈 대기 0건 확인",
      "원가실행 화면에서 임계치 초과 미확인 경보(ATTENTION) 해소 후 마감",
    ],
    targetTab: "finance",
    targetSub: "closing",
  },
];

export const MANUAL_TOPICS: ManualTopic[] = [
  {
    id: "MAN-01",
    title: "가격정책 · 중복 검증",
    tcode: "VK11",
    purpose: "고객·품목·통화별 유효 단가와 수량 할인 구간을 관리하고 중복 충돌을 사전 차단한다",
    menuPath: "영업·수주 > 가격정책",
    steps: [
      "상단 검증 패널의 [재검증] 버튼으로 기간 중복 및 할인구간 역전 여부를 확인한다",
      "유효 정책 요약 카드에서 30일 내 만료 예정 건수를 점검한다",
      "할인 구간 등록 시 최소 수량이 커질수록 할인율이 감소하지 않도록 설정한다",
    ],
    terms: [
      { term: "기간 중복 충돌", meaning: "동일 법인·품목·고객·통화의 유효기간이 겹치는 가격정책" },
      { term: "단조성 오류", meaning: "주문 수량이 늘었는데 할인율이 더 낮아지는 구간 설정 오류" },
    ],
    knowledge: [
      "수량 할인 구간은 price_condition_tiers 테이블의 is_active=true 행만 검증 대상에 포함한다",
    ],
    targetTab: "sales",
    targetSub: "prices",
  },
  {
    id: "MAN-02",
    title: "S&OP · 작업지시 · 실적 수율",
    tcode: "MD61 / CO01",
    purpose: "기간별 수요예측과 작업지시 진척률, MES 연동 실적 수율을 한눈에 확인한다",
    menuPath: "생산·계획 > 작업지시",
    steps: [
      "S&OP 화면에서 기간별 예측수량 대비 실적수량과 편차율을 점검한다",
      "작업지시 화면에서 상태별(PLANNED/RELEASED/COMPLETED) 완료율을 확인한다",
      "생산실적 수율 요약에서 양품·스크랩 수량과 출처(MES 등)를 확인한다",
    ],
    terms: [
      { term: "편차율(Bias)", meaning: "(실적수량 − 예측수량) ÷ 예측수량 × 100" },
      { term: "수율(Yield)", meaning: "양품수량 ÷ (양품수량 + 스크랩수량) × 100" },
    ],
    knowledge: [
      "생산실적은 불변 재고원장(inventory_tx)과 연동되므로 잘못 입력된 수량은 조정 전표로 처리한다",
    ],
    targetTab: "production",
    targetSub: "orders",
  },
  {
    id: "MAN-03",
    title: "구매요청 · 공급사 평가 · 수입통관",
    tcode: "ME51N / ME61 / VX01",
    purpose: "PR→PO 전환과 공급사 가중평가, 수입통관 Landed Cost를 일관되게 추적한다",
    menuPath: "구매·자재 > 구매요청",
    steps: [
      "구매요청 화면에서 PR 상태와 PO 결재 상태를 확인한다",
      "공급업체 평가 화면에서 품질 40% · 납기 40% · 단가 20% 가중 평균과 등급 분포를 점검한다",
      "수입통관 화면에서 CIF, 관세, 부가세 합계와 실효 관세율을 확인한다",
    ],
    terms: [
      { term: "Landed Cost", meaning: "CIF 금액에 관세·부가세·운임·보험·통관수수료를 더한 총 입고원가" },
      { term: "과입고 PO 라인", meaning: "received_qty가 ordered_qty를 초과한 이상 발주 라인" },
    ],
    knowledge: [
      "관세청 전자통관(유니패스) 직접연계는 아직 미구현이며 신고 데이터 수동 입력 기준이다",
    ],
    targetTab: "procurement",
    targetSub: "pr",
  },
  {
    id: "MAN-04",
    title: "검사 FPY · NCR/CAPA · UDI 추적",
    tcode: "QA01I/P / QM02 / UD01",
    purpose: "수입·공정·출하 검사 합격률과 부적합 시정조치, 규제기관별 UDI 만료를 관리한다",
    menuPath: "품질·규제 > 부적합(NCR)",
    steps: [
      "검사 화면에서 유형×출처 교차 매트릭스로 FPY가 낮은 구간을 확인한다",
      "부적합(NCR) 화면에서 PPM 지표와 기한초과 CAPA 건수를 확인한다",
      "UDI·라벨 화면에서 MFDS·FDA·EU_MDR 등록 건수와 90일 내 만료 경보를 점검한다",
    ],
    terms: [
      { term: "FPY", meaning: "초도합격률(First Pass Yield) = PASS 건수 ÷ 전체 검사 건수 × 100" },
      { term: "PPM", meaning: "백만개당 불량 수 = 불량수량 ÷ 시료수량 × 1,000,000" },
    ],
    knowledge: [
      "국내 의료기기 규제(MFDS)를 기본 우선순위로 두며 FDA와 EU_MDR 메타를 함께 보관한다",
    ],
    targetTab: "quality",
    targetSub: "ncr",
  },
  {
    id: "MAN-05",
    title: "복식부기 · 마감 통제 · 부가세",
    tcode: "FI-001 / VF03 / FI-018",
    purpose: "차대변 대차평형과 마감 체크리스트, 국가별 세금코드, 원가차이 경보를 관리한다",
    menuPath: "재무·원가 > 시산표",
    steps: [
      "시산표 화면 상단 GL 감사 준비도 스코어카드에서 대차평형과 준비도 점수를 확인한다",
      "부가세 화면에서 공급가액을 입력해 국가별(KR/US/JP/VN) 예상 세액을 시뮬레이션한다",
      "원가 화면에서 임계치(100,000) 초과 미확인 경보와 실적 수율을 함께 점검한다",
    ],
    terms: [
      { term: "역분개", meaning: "확정 전표를 수정·삭제하지 않고 반대 부호 전표를 발행해 취소하는 회계 절차" },
      { term: "KR_VAT_10", meaning: "국내 기본 부가가치세 10% 세금코드" },
    ],
    knowledge: [
      "확정 전표(journal_entries)와 감사로그(audit_logs)는 불변 원장으로 UPDATE/DELETE를 금지한다",
    ],
    targetTab: "finance",
    targetSub: "tb",
  },
  {
    id: "MAN-06",
    title: "전사 무결성 게이트 · Outbox/DLQ · 단축키",
    tcode: "SM30 / SY-007",
    purpose: "10대 도메인 무결성 임계치와 이벤트 Outbox/DLQ, 다법인 격리 현황을 점검한다",
    menuPath: "시스템 > 감사추적",
    steps: [
      "감사추적 화면 최상단의 전사 10대 무결성 게이트에서 PASS/FAIL과 기준 규칙을 확인한다",
      "운영 준비도 패널에서 Outbox 대기·DLQ 0건 및 최근 감사 시각을 점검한다",
      "어느 화면에서나 Ctrl+K로 T-Code 검색을 열고 Esc로 모달을 닫는다",
    ],
    terms: [
      { term: "DLQ", meaning: "재시도 한도를 초과해 archived_at이 기록된 실패 이벤트 대기열" },
      { term: "불변 원장", meaning: "수정·삭제가 허용되지 않고 추가 기록만 가능한 핵심 원장 테이블" },
    ],
    knowledge: [
      "ax-platform-web 클라이언트는 directAccessGrantsEnabled=false 보안 설정을 유지한다",
    ],
    targetTab: "system",
    targetSub: "audit",
  },
];

// 표준 ERP T-Code 퀵점프 매핑 카탈로그
export interface TCodeItem {
  tcode: string
  sapTcode?: string
  name: string
  path: string
  module: string
}

export const ALL_TCODES: TCodeItem[] = [
  // 대시보드 / 기준정보
  { tcode: 'DB-01', sapTcode: 'ZDB', name: '경영 대시보드', path: '/dashboard', module: '대시보드' },
  { tcode: 'MDM-01', sapTcode: 'MM03', name: '기준정보 (자재/고객/공급사)', path: '/mdm', module: '기준정보' },
  // 영업관리 (SD)
  { tcode: 'SD-001', sapTcode: 'VA01', name: '수주관리 (Sales Order)', path: '/sales?tab=orders', module: '영업(SD)' },
  { tcode: 'SD-002', sapTcode: 'VA21', name: '견적관리', path: '/sales?tab=quotations', module: '영업(SD)' },
  { tcode: 'SD-003', sapTcode: 'VK11', name: '가격정책 관리', path: '/sales?tab=price', module: '영업(SD)' },
  { tcode: 'SD-004', sapTcode: 'VA41', name: '판매계약 관리', path: '/sales?tab=contracts', module: '영업(SD)' },
  { tcode: 'SD-005', sapTcode: 'VA61', name: '반품관리', path: '/sales?tab=returns', module: '영업(SD)' },
  { tcode: 'SD-006', sapTcode: 'IW51', name: '서비스오더', path: '/sales?tab=service', module: '영업(SD)' },
  { tcode: 'SD-007', sapTcode: 'MCTA', name: '영업 분석', path: '/sales?tab=analytics', module: '영업(SD)' },
  { tcode: 'SD-008', sapTcode: 'VF03', name: '거래명세서 출력 (인쇄)', path: '/sales?tab=orders', module: '영업(SD)' },
  // SCM
  { tcode: 'SCM-01', sapTcode: 'MD04', name: 'SCM 수요/공급계획', path: '/scm', module: 'SCM' },
  // 구매관리 (MM)
  { tcode: 'MM-001', sapTcode: 'ME51N', name: '구매요청(PR) / 발주(PO)', path: '/procurement?tab=orders', module: '구매(MM)' },
  { tcode: 'MM-002', sapTcode: 'ME21N', name: '구매발주 관리 (PO)', path: '/procurement?tab=orders', module: '구매(MM)' },
  { tcode: 'MM-003', sapTcode: 'ME61', name: '공급업체 평가', path: '/procurement?tab=evaluation', module: '구매(MM)' },
  { tcode: 'MM-004', sapTcode: 'ME31K', name: '구매계약 관리', path: '/procurement?tab=contracts', module: '구매(MM)' },
  { tcode: 'MM-005', sapTcode: 'ME57', name: '카테고리별 구매', path: '/procurement?tab=category', module: '구매(MM)' },
  { tcode: 'MM-006', sapTcode: 'VX01', name: '수입 통관관리', path: '/procurement?tab=customs', module: '구매(MM)' },
  { tcode: 'MM-007', sapTcode: 'MCE1', name: '구매 분석', path: '/procurement?tab=analytics', module: '구매(MM)' },
  { tcode: 'MM-008', sapTcode: 'ME9F', name: '구매발주서 출력 (인쇄)', path: '/procurement?tab=orders', module: '구매(MM)' },
  // 물류 / 생산 / 품질 / 재고
  { tcode: 'LE-001', sapTcode: 'VL06O', name: '물류·출하 관리', path: '/logistics', module: '물류' },
  { tcode: 'PP-001', sapTcode: 'CO01', name: '생산오더·작업지시', path: '/production', module: '생산' },
  { tcode: 'QM-001', sapTcode: 'QA01', name: '품질검사 관리', path: '/quality', module: '품질' },
  { tcode: 'WM-001', sapTcode: 'MIGO', name: '재고·입출고 현황', path: '/inventory', module: '재고' },
  // 재무·관리회계 (FI/CO)
  { tcode: 'FI-001', sapTcode: 'FB50', name: '전표관리', path: '/finance?tab=journals', module: '회계(FI)' },
  { tcode: 'FI-002', sapTcode: 'FBL5N', name: '채권·채무 관리', path: '/finance?tab=arap', module: '회계(FI)' },
  { tcode: 'FI-008', sapTcode: 'F.01', name: '손익·재무상태표', path: '/finance?tab=statements', module: '회계(FI)' },
  { tcode: 'CO-001', sapTcode: 'CK11N', name: '제조원가 (표준/실제)', path: '/finance?tab=cost', module: '원가(CO)' },
  { tcode: 'FI-007', sapTcode: 'OB52', name: '결산관리', path: '/finance?tab=closing', module: '회계(FI)' },
  { tcode: 'FI-009', sapTcode: 'FB03', name: '회계전표 출력 (인쇄)', path: '/finance?tab=journals', module: '회계(FI)' },
  // 공통 / 승인 / AI
  { tcode: 'WF-001', sapTcode: 'SBWP', name: '전자결재 승인함', path: '/approvals', module: '승인함' },
  { tcode: 'IF-001', sapTcode: 'SM59', name: '연동 로그', path: '/integrations', module: '연동' },
  { tcode: 'AI-001', sapTcode: 'ZAI', name: 'AI Agent Copilot', path: '/ai-agent', module: 'AI' },
]

export function searchTCodes(query: string): TCodeItem[] {
  const q = query.trim().toLowerCase()
  if (!q) return ALL_TCODES
  return ALL_TCODES.filter(
    (item) =>
      item.tcode.toLowerCase().includes(q) ||
      (item.sapTcode && item.sapTcode.toLowerCase().includes(q)) ||
      item.name.toLowerCase().includes(q) ||
      item.module.toLowerCase().includes(q),
  )
}

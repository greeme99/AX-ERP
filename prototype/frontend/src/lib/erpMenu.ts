// Cleanroom 더존비즈온/비젠트로 UNIERP 스타일 2단 업무 메뉴 트리 모델
export interface ErpMenuItem {
  id: string
  tcode?: string
  label: string
  to: string
  roles?: string[]
}

export interface ErpMenuGroup {
  id: string
  label: string
  items: ErpMenuItem[]
}

export interface ErpModule {
  id: string
  label: string
  roles?: string[]
  groups: ErpMenuGroup[]
}

export const ERP_MODULES: ErpModule[] = [
  {
    id: 'common',
    label: '경영·공통',
    groups: [
      {
        id: 'common-my',
        label: '경영현황 · 결재',
        items: [
          { id: 'db-01', tcode: 'DB-01', label: '경영 대시보드', to: '/dashboard' },
          { id: 'wf-001', tcode: 'WF-001', label: '전자결재 승인함', to: '/approvals' },
        ],
      },
      {
        id: 'common-mdm',
        label: '기준정보 · 참조',
        items: [
          { id: 'mdm-01', tcode: 'MDM-01', label: '기준정보 (자재/고객/공급사)', to: '/mdm' },
          { id: 'ref-01', label: '참고 데이터', to: '/reference' },
        ],
      },
    ],
  },
  {
    id: 'sd',
    label: '영업·물류',
    groups: [
      {
        id: 'sd-core',
        label: '영업관리 (SD)',
        items: [
          { id: 'sd-001', tcode: 'SD-001', label: '수주관리 (ATP·여신)', to: '/sales?tab=orders' },
          { id: 'sd-002', tcode: 'SD-002', label: '견적관리', to: '/sales?tab=quotations' },
          { id: 'sd-003', tcode: 'SD-003', label: '가격정책 관리', to: '/sales?tab=price' },
          { id: 'sd-004', tcode: 'SD-004', label: '판매계약 관리', to: '/sales?tab=contracts' },
          { id: 'sd-005', tcode: 'SD-005', label: '반품관리', to: '/sales?tab=returns' },
          { id: 'sd-006', tcode: 'SD-006', label: '서비스오더', to: '/sales?tab=service' },
          { id: 'sd-007', tcode: 'SD-007', label: '영업 분석', to: '/sales?tab=analytics' },
          { id: 'sd-008', tcode: 'VF03', label: '거래명세서 출력', to: '/sales?tab=orders' },
        ],
      },
      {
        id: 'le-core',
        label: '물류·출하 (LE)',
        items: [
          { id: 'le-001', tcode: 'LE-001', label: '물류·출하 관리', to: '/logistics' },
        ],
      },
    ],
  },
  {
    id: 'mm',
    label: '구매·자재',
    groups: [
      {
        id: 'mm-core',
        label: '구매관리 (MM)',
        items: [
          { id: 'mm-001', tcode: 'ME21N', label: '구매요청(PR) · 발주(PO)', to: '/procurement?tab=orders' },
          { id: 'mm-003', tcode: 'ME61', label: '공급업체 평가', to: '/procurement?tab=evaluation' },
          { id: 'mm-004', tcode: 'ME31K', label: '구매계약 관리', to: '/procurement?tab=contracts' },
          { id: 'mm-005', tcode: 'ME57', label: '카테고리별 구매', to: '/procurement?tab=category' },
          { id: 'mm-006', tcode: 'VX01', label: '수입 통관관리', to: '/procurement?tab=customs' },
          { id: 'mm-007', tcode: 'MCE1', label: '구매 분석', to: '/procurement?tab=analytics' },
          { id: 'mm-008', tcode: 'ME9F', label: '구매발주서 출력', to: '/procurement?tab=orders' },
        ],
      },
      {
        id: 'wm-core',
        label: 'SCM · 재고 (WM)',
        items: [
          { id: 'scm-01', tcode: 'MD04', label: 'SCM 수요/공급계획', to: '/scm' },
          { id: 'wm-001', tcode: 'MIGO', label: '재고·입출고 현황', to: '/inventory' },
        ],
      },
    ],
  },
  {
    id: 'pp',
    label: '생산·품질',
    groups: [
      {
        id: 'pp-core',
        label: '생산 · 품질 (PP/QM)',
        items: [
          { id: 'pp-001', tcode: 'CO01', label: '생산오더·작업지시', to: '/production' },
          { id: 'qm-001', tcode: 'QA01', label: '품질검사 관리', to: '/quality' },
        ],
      },
    ],
  },
  {
    id: 'fi',
    label: '회계·원가',
    roles: ['관리자'],
    groups: [
      {
        id: 'fi-core',
        label: '재무회계 (FI)',
        items: [
          { id: 'fi-001', tcode: 'FB50', label: '전표관리', to: '/finance?tab=journals' },
          { id: 'fi-002', tcode: 'FBL5N', label: '채권·채무 관리', to: '/finance?tab=arap' },
          { id: 'fi-008', tcode: 'F.01', label: '손익·재무상태표', to: '/finance?tab=statements' },
          { id: 'fi-007', tcode: 'OB52', label: '결산관리', to: '/finance?tab=closing' },
          { id: 'fi-009', tcode: 'FB03', label: '회계전표 출력', to: '/finance?tab=journals' },
        ],
      },
      {
        id: 'co-core',
        label: '관리회계 (CO)',
        items: [
          { id: 'co-001', tcode: 'CK11N', label: '제조원가 (표준/실제)', to: '/finance?tab=cost' },
        ],
      },
    ],
  },
  {
    id: 'ai',
    label: '연계·AI',
    groups: [
      {
        id: 'ai-core',
        label: 'AI Copilot · 인터페이스',
        items: [
          { id: 'ai-001', tcode: 'ZAI', label: 'AI Agent Copilot', to: '/ai-agent' },
          { id: 'if-001', tcode: 'SM59', label: '연동 로그', to: '/integrations' },
        ],
      },
    ],
  },
]

export const ALL_ERP_MENU_ITEMS: ErpMenuItem[] = ERP_MODULES.flatMap((m) =>
  m.groups.flatMap((g) => g.items),
)

export function findMenuContext(fullPath: string): {
  module: ErpModule
  group: ErpMenuGroup
  item: ErpMenuItem
} | null {
  const exact = ALL_ERP_MENU_ITEMS.find((it) => it.to === fullPath)
  const pathname = fullPath.split('?')[0]
  const target = exact ?? ALL_ERP_MENU_ITEMS.find((it) => it.to.split('?')[0] === pathname)
  if (!target) return null
  for (const mod of ERP_MODULES) {
    for (const grp of mod.groups) {
      if (grp.items.some((i) => i.id === target.id)) {
        return { module: mod, group: grp, item: target }
      }
    }
  }
  return null
}

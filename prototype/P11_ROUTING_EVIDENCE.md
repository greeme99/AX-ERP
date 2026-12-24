# P11 MES 최종 공정 증거 및 복수 작업지시 대사

**전표/재고 반영 없음.** P10의 생산담당 제출/관리자 승인·반려·이력 보존을 유지한다.

- CloudEvent v1의 선택적 additive pair: `finalOperationCode` (문자열), `finalOperationSequence` (양의 정수). 둘 다 제공하거나 둘 다 없어야 한다. ERP 수신기를 먼저 배포하고 MES 발신기를 후속 배포한다. 구 ERP의 strict schema는 새 필드를 422로 거부하므로 순서 변경은 금지. MES outbox 재전송으로 유실 방지.
- 기존 계약 원문/ACK 보존: 구형 이벤트는 수신하되 공정 증거 없음으로 보류; 이전 수신 원문은 변경하지 않으며 동일 ID의 재전송은 기존 canonical JSON과 비교한다.
- ERP 생산오더 및 품목/UOM과 WO의 routing_step 코드 직접 일치만 후보. MES sequence는 ERP에 대응하는 순서 기준이 없으므로 보관하는 증거이며 ERP sequence 일치로 오인하지 않는다. 임의 코드 매핑/공정 추정 금지.
- 복수 ERP WO 중 사용자 직접 선택(작업지시+창고 composite key). 같은 ERP WO 및 LOT 중복 예약 차단. 오더별 최신 제출/승인의 계획량 합계가 오더 계획을 초과할 수 없고 반려 시 해당 예약 해제. 개별 배정의 양품+불량이 계획량 미달/초과하면 보류. 기존 ERP 실적이 있는 오더는 중간/최종 구분 없이 이중 반영 위험으로 대사 보류.
- 현장 E2E: PO 10, MES 공정 B의 WO 6/4, ERP 공정 A/B/B에서 B만 후보이며 서로 다른 B 작업지시로 검토/승인. 양쪽 6+6 동시 제출은 한 건만 성공. ERP 코드 불일치 및 구형 수신, 마감, 재고 미변경. 실제 Chromium에서 동일 창고의 서로 다른 WO 선택·검토 이력 표시.

## 재현
신규 격리 PostgreSQL의 ERP DB `erp_e2e`와 MES DB `mes_e2e`를 loopback으로 사용. ERP를 58000에서 기동한 뒤 전용 합성 키를 설정하고 `P11_E2E=1 python scripts/seed_p11_contract_e2e.py`; MES에서 `MES_E2E=1 P9_ERP_URL=http://127.0.0.1:58000/api/integrations/mes/work-order-completed P9_ERP_KEY=<동일 합성 키> node --test test/mes-integration.test.cjs`. ERP frontend build 후 Chromium script에 `P10_REVIEW=1 P11_REVIEW=1 ERP_P9_UI_URL=http://127.0.0.1:58000` 사용. 테스트 키는 기존 test fixture의 합성 키만 사용. 운영 URL/DB 금지.

검증: ERP pytest 186/186, ERP frontend production build, MES 실제 분리 PostgreSQL·HTTP 74/74(기존 66 + 연계 8), ERP 실제 Chromium 7/7. 두 오더 작업지시 예약 경합 200/409, 재고/전표 미변경. CI는 PR에서 확인.

# P13 ERP JWT 서명 검증 정합성 E2E
- 기존 JWT 서명 변조 테스트가 간헐 실패했던 원인을 합성 계정 HTTP 테스트에서 재현했다. SHA-256 서명 바이트의 base64url 마지막 자리 미사용 비트 때문에 다른 세 문자열이 동일한 서명 바이트로 디코딩된다. 기존 코드는 이를 허용하여 비정규 표기 토큰이 HTTP 200이었다.
- 서명 표준 발급 형태(패딩 없는 canonical base64url)를 constant-time 비교하도록 최소 변경. 동일 정상 토큰 200, 세 alias 및 패딩 추가 401. 실제 다른 바이트 서명 변조 시험도 첫 글자 변경 방식으로 결정론적으로 검증한다.
- 기존 발급 정상 JWT/세션/권한 흐름은 변경하지 않음. 비정규 토큰은 거부한다. 실제 운영 토큰/키/DB를 사용하지 않음.
- red: 실제 HTTP alias 200 → green: 세 alias·패딩 401. 전체 pytest 197/197, 실제 분리 PostgreSQL ERP–MES HTTP 8/8, ERP Chromium 7/7, PG migration 2/2 및 현재 권한 HTTP 4/4 통과. ERP 빌드 성공.

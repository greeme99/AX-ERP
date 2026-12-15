# AX-ERP

AX-ERP는 전자제조기업용 전사적 자원관리(ERP) 설계 명세(v1~v3)와 실행 가능한 `prototype/`(FastAPI + React + PostgreSQL)을 포함하는 저장소다.

## 구성

| 영역 | 경로 | 설명 |
|---|---|---|
| 설계 명세 | `1.0_AX_ERP_Menu_Structure.md` ~ `3.4_ERP_기능정의서_v3_4_Workflow.md` | 메뉴 구조, 기능정의서, 화면정의서, ERD, 인터페이스, AI Agent 설계 |
| 프로토타입 API | `prototype/app` | FastAPI + SQLAlchemy + Alembic (`:8000`, DB `erp_proto`) |
| 프로토타입 Web | `prototype/frontend` | React + TypeScript + Vite (`:5183`) |

> 참고 — 플랫폼 표준(`STD-ARC-01`, `STD-ARC-12`) 기반의 중앙 ERP Core API는 `AX-Platform/platform/apps/erp`(`:4020`, `axedp.erp`)에서 운영하며, `prototype/`은 독립 E2E 검증 및 프로토타이핑 용도로 PostgreSQL `erp_proto`와 MDM/WMS 이벤트 연동을 지원한다.

## 실행 방법

```bash
# 1. 백엔드 API (:8000)
cd prototype
DATABASE_URL="postgresql://greeme:CHANGE_ME@127.0.0.1:15432/erp_proto" \
  app/.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000

# 2. 프론트엔드 (:5183)
cd prototype/frontend
npm run dev
```

세부 실행 및 검증 절차는 [prototype/README.md](prototype/README.md)를 참고한다.

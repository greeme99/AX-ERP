import os
from pathlib import Path

from sqlalchemy import create_engine, text, inspect

BASE_DIR = Path(__file__).resolve().parent
SQLITE_PATH = BASE_DIR / "erp.db"

DATABASE_URL = os.environ.get("DATABASE_URL", f"sqlite:///{SQLITE_PATH}")
engine = create_engine(DATABASE_URL, future=True)
IS_SQLITE = engine.dialect.name == "sqlite"


def get_conn():
    """SQLAlchemy Connection 반환. 호출부에서 명시적으로 conn.commit()해야 반영된다."""
    conn = engine.connect()
    if IS_SQLITE:
        conn.execute(text("PRAGMA foreign_keys = ON"))
    return conn


def run(conn, sql, params=()):
    """기존 sqlite3 스타일 '?' 포지셔널 플레이스홀더 SQL을, SQLAlchemy text()의 named
    parameter로 자동 변환해 실행한다. main.py의 SQL 문자열을 그대로 재사용하기 위한 어댑터."""
    named_sql = sql
    param_dict = {}
    for i, value in enumerate(params):
        key = f"p{i}"
        named_sql = named_sql.replace("?", f":{key}", 1)
        param_dict[key] = value
    return conn.execute(text(named_sql), param_dict)


def insert_returning(conn, insert_sql, params, pk_col):
    """INSERT문 뒤에 RETURNING을 붙여 새로 생성된 PK를 반환한다.
    SQLite(3.35+)와 PostgreSQL 모두 RETURNING을 지원해 방언에 무관하게 동작한다."""
    sql = insert_sql.rstrip().rstrip(";") + f" RETURNING {pk_col}"
    row = run(conn, sql, params).mappings().fetchone()
    return row[pk_col]


def one(result):
    """Result에서 첫 행을 dict 또는 None으로 반환."""
    row = result.mappings().fetchone()
    return dict(row) if row is not None else None


def rows_to_list(result):
    return [dict(r) for r in result.mappings().fetchall()]


def _split_statements(script: str):
    return [s.strip() for s in script.split(";") if s.strip()]


def _alembic_config():
    """migrations/ 아래 마이그레이션을 이 프로세스의 DATABASE_URL로 실행하기 위한 Config.
    alembic.ini의 sqlalchemy.url을 애플리케이션과 동일한 값으로 덮어써 이중관리를 피한다."""
    from alembic.config import Config

    project_dir = BASE_DIR.parent
    cfg = Config(str(project_dir / "alembic.ini"))
    cfg.set_main_option("script_location", str(project_dir / "migrations"))
    cfg.set_main_option("sqlalchemy.url", DATABASE_URL.replace("%", "%%"))
    return cfg


def _verify_mes_schema(revision="0012"):
    """Fail closed if a previously stamped or partially migrated schema is incomplete."""
    insp = inspect(engine)
    required = {
        "company": {"company_id", "code", "name"},
        "app_user": {"user_id"},
        "user_role": {"user_id", "role_id"},
        "role": {"role_id", "name"},
        "mes_completion_inbox": {"event_id", "mes_work_order_id", "erp_order_no", "payload_json", "review_status", "received_at"},
        "mes_review": {"event_id", "revision", "state", "actor", "reason", "mapping", "work_order_id", "lot_no", "recorded_at"},
    }
    # Validate critical tables already promised by the current revision before advancing.
    if revision in {"0010", "0011", "0012"}:
        required["app_user"].add("is_active")
    if revision not in {"0011", "0012"}:
        required.pop("mes_completion_inbox")
    if revision != "0012":
        required.pop("mes_review")
    for table, expected in required.items():
        if not insp.has_table(table):
            raise RuntimeError(f"ERP schema incomplete: missing {table}; verify backup and Alembic history before startup")
        missing = expected - {c["name"] for c in insp.get_columns(table)}
        if missing:
            raise RuntimeError(f"ERP schema incomplete: {table} missing columns {sorted(missing)}")
    for table, expected in (("mes_completion_inbox", {"event_id"}), ("mes_review", {"event_id", "revision"})):
        if table not in required:
            continue
        if set(insp.get_pk_constraint(table).get("constrained_columns") or []) != expected:
            raise RuntimeError(f"ERP schema incomplete: invalid {table} primary key")
    if "mes_completion_inbox" not in required:
        return
    unique_columns = [set(x.get("column_names") or []) for x in insp.get_unique_constraints("mes_completion_inbox")]
    unique_columns += [set(x.get("column_names") or []) for x in insp.get_indexes("mes_completion_inbox") if x.get("unique")
                       and not any(k.endswith("_where") and v is not None for k,v in (x.get("dialect_options") or {}).items())]
    if {"mes_work_order_id"} not in unique_columns:
        raise RuntimeError("ERP schema incomplete: mes_completion_inbox requires unique mes_work_order_id")


def init_db(reset: bool = False):
    """Apply tracked additive migrations. Never guess or stamp an existing untracked schema."""
    if reset:
        raise RuntimeError("Automatic ERP database reset is disabled; use a new disposable test database")
    from alembic import command
    from alembic.migration import MigrationContext

    insp = inspect(engine)
    tables = set(insp.get_table_names())
    cfg = _alembic_config()
    has_version = "alembic_version" in tables
    is_new = not (tables - {"alembic_version"})
    if not is_new and (not has_version or "company" not in tables):
        raise RuntimeError("ERP untracked or partial schema; verify backup and actual baseline revision before migration")
    if has_version:
        with engine.connect() as conn:
            revision = MigrationContext.configure(conn).get_current_revision()
        if (not is_new and revision is None) or (is_new and revision is not None):
            raise RuntimeError("ERP untracked or inconsistent Alembic history; verify backup and actual schema")
        if not is_new:
            _verify_mes_schema(revision)
    command.upgrade(cfg, "head")
    _verify_mes_schema()
    return is_new

"""Migration checks use only a new temporary SQLite file; never an operational ERP DB."""
import pytest
from sqlalchemy import create_engine, inspect, text
from alembic import command
from app import database as db

@pytest.fixture
def isolated_db(monkeypatch,tmp_path):
    url=f"sqlite:///{tmp_path/'p12-erp.sqlite'}"
    engine=create_engine(url)
    monkeypatch.setattr(db,"engine",engine)
    monkeypatch.setattr(db,"DATABASE_URL",url)
    monkeypatch.setattr(db,"IS_SQLITE",True)
    yield engine
    engine.dispose()

def test_known_0010_upgrade_preserves_existing_records(isolated_db):
    command.upgrade(db._alembic_config(),"0010")
    with isolated_db.begin() as c:
        c.execute(text("INSERT INTO company(code,name) VALUES ('P12','Synthetic preserved')"))
    assert db.init_db() is False
    assert db.init_db() is False
    with isolated_db.connect() as c:
        assert c.execute(text("SELECT name FROM company WHERE code='P12'")).scalar_one()=="Synthetic preserved"
        assert c.execute(text("SELECT version_num FROM alembic_version")).scalar_one()=="0012"
    assert inspect(isolated_db).has_table("mes_completion_inbox")
    assert inspect(isolated_db).has_table("mes_review")

def test_0011_receipt_preserved_during_upgrade(isolated_db):
    command.upgrade(db._alembic_config(),"0011")
    with isolated_db.begin() as c:
        c.execute(text("""INSERT INTO mes_completion_inbox(event_id,mes_work_order_id,erp_order_no,payload_json,review_status)
                      VALUES ('OLD','MES-WO','ERP-ORDER','{}','PENDING_RECONCILIATION')"""))
    assert db.init_db() is False
    with isolated_db.connect() as c:
        assert c.execute(text("SELECT payload_json FROM mes_completion_inbox WHERE event_id='OLD'")).scalar_one()=="{}"
        assert c.execute(text("SELECT COUNT(*) FROM mes_review")).scalar_one()==0

def test_untracked_schema_not_silently_stamped(isolated_db):
    with isolated_db.begin() as c:
        c.execute(text("CREATE TABLE company(id INTEGER PRIMARY KEY,name TEXT)"))
        c.execute(text("INSERT INTO company VALUES (1,'preserve')"))
    with pytest.raises(RuntimeError,match="untracked"):
        db.init_db()
    assert not inspect(isolated_db).has_table("alembic_version")
    with isolated_db.connect() as c:
        assert c.execute(text("SELECT name FROM company")).scalar_one()=="preserve"

def test_wrong_head_missing_review_table_fails_closed(isolated_db):
    assert db.init_db() is True
    with isolated_db.begin() as c:
        c.execute(text("DROP TABLE mes_review"))
    with pytest.raises(RuntimeError,match="mes_review"):
        db.init_db()
    assert not inspect(isolated_db).has_table("mes_review")

def test_partial_schema_without_company_not_seeded(isolated_db):
    with isolated_db.begin() as c:
        c.execute(text("CREATE TABLE unrelated(id INTEGER PRIMARY KEY)"))
    with pytest.raises(RuntimeError,match="untracked"):
        db.init_db()
    assert not inspect(isolated_db).has_table("company")


def test_missing_0011_receipt_table_does_not_advance_revision(isolated_db):
    command.upgrade(db._alembic_config(),"0011")
    with isolated_db.begin() as c:
        c.execute(text("DROP TABLE mes_completion_inbox"))
    with pytest.raises(RuntimeError,match="mes_completion_inbox"):
        db.init_db()
    with isolated_db.connect() as c:
        assert c.execute(text("SELECT version_num FROM alembic_version")).scalar_one()=="0011"
    assert not inspect(isolated_db).has_table("mes_review")


def test_receipt_unique_identity_is_required(isolated_db):
    command.upgrade(db._alembic_config(),"0011")
    with isolated_db.begin() as c:
        c.execute(text("DROP TABLE mes_completion_inbox"))
        c.execute(text("""CREATE TABLE mes_completion_inbox(
             event_id TEXT PRIMARY KEY,mes_work_order_id TEXT,erp_order_no TEXT,payload_json TEXT,
             review_status TEXT,received_at TEXT)"""))
        c.execute(text("""CREATE UNIQUE INDEX incomplete_work_order_key
             ON mes_completion_inbox(mes_work_order_id) WHERE review_status='OTHER'"""))
    with pytest.raises(RuntimeError,match="unique mes_work_order_id"):
        db.init_db()
    with isolated_db.connect() as c:
        assert c.execute(text("SELECT version_num FROM alembic_version")).scalar_one()=="0011"

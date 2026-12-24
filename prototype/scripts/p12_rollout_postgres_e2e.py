"""P12 migration and stale-role E2E. Only a new disposable loopback PostgreSQL database."""
import json
import os
import sys
import time
from pathlib import Path
from urllib.parse import urlparse
from concurrent.futures import ThreadPoolExecutor

db = urlparse(os.environ.get("DATABASE_URL", ""))
assert db.scheme.startswith("postgresql") and db.hostname == "127.0.0.1" and db.path == "/erp_e2e"
assert os.environ.get("P12_E2E") == "1"
root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
sys.path.insert(0, str(root / "tests"))

import httpx
from sqlalchemy import inspect
from alembic import command
from app.database import engine, get_conn, init_db, _alembic_config, run, one, insert_returning
from app.seed import run_seed
from test_mes_completion_contract import event, PATH, KEY

def prepare():
    assert not inspect(engine).get_table_names(), "Only a brand-new synthetic DB is permitted"
    command.upgrade(_alembic_config(), "0010")
    run_seed()
    with get_conn() as c:
        counts = [one(run(c, f"SELECT COUNT(*) n FROM {t}"))["n"]
                  for t in ("company", "material", "inventory", "app_user")]
    command.upgrade(_alembic_config(), "0011")
    e = event("P12-LEGACY",lotNo="P12-LEGACY-LOT")
    del e["data"]["finalOperationCode"],e["data"]["finalOperationSequence"]
    e["id"]="P12-LEGACY"
    raw=json.dumps(e,ensure_ascii=False,sort_keys=True,separators=(",",":"))
    with get_conn() as c:
        run(c,"""INSERT INTO mes_completion_inbox(event_id,mes_work_order_id,erp_order_no,payload_json,review_status)
             VALUES (?,?,?,?,?)""",(e["id"],e["data"]["workOrderId"],e["data"]["erpOrderNo"],raw,"ERP_ORDER_UNMAPPED"))
        c.commit()
    assert init_db() is False
    assert init_db() is False
    with get_conn() as c:
        assert counts == [one(run(c,f"SELECT COUNT(*) n FROM {t}"))["n"]
                          for t in ("company","material","inventory","app_user")]
        assert one(run(c,"SELECT version_num FROM alembic_version"))["version_num"]=="0012"
        assert one(run(c,"SELECT payload_json FROM mes_completion_inbox WHERE event_id='P12-LEGACY'"))["payload_json"]==raw
    print("PostgreSQL 0010→0011→0012 legacy records preserved + restart 2/2")

def verify_http():
    base="http://127.0.0.1:58000"
    review="/api/integrations/mes/review"
    completions="/api/integrations/mes/completions"
    with httpx.Client(base_url=base,trust_env=False,timeout=10) as client:
        def token(role):
            r=client.post("/api/auth/login",json=dict(email=role+"@standard-erp.local",password="demo1234"))
            assert r.status_code==200,r.text
            return {"Authorization":"Bearer "+r.json()["access_token"]}
        pro,adm=token("production"),token("admin")
        with get_conn() as conn:
            item=one(run(conn,"SELECT material_id,plant_id FROM material WHERE code=?",("ERP-P7-ITEM",)))
            oid=insert_returning(conn,"INSERT INTO production_order(external_no,material_id,plant_id,qty,status) VALUES (?,?,?,10,'IN_PROGRESS')",
                ("P12-ROLE",item["material_id"],item["plant_id"]),"prod_order_id")
            run(conn,"INSERT INTO work_order(prod_order_id,routing_step) VALUES (?,?)",(oid,"ASSEMBLY"))
            conn.commit()
        receipt=event("P12-ROLE",itemCode="ERP-P7-ITEM",lotNo="P12-ROLE-LOT",goodQty="9")
        assert client.post(PATH,headers=KEY,json=receipt).status_code==200
        records=client.get(completions,headers=pro).json()
        e=next(row for row in records if row["erp_order_no"]=="P12-ROLE")
        legacy=next(row for row in records if row["event_id"]=="P12-LEGACY")
        assert client.post(PATH,headers=KEY,json=json.loads(legacy["payload_json"])).json()["status"]=="DUPLICATE"
        before=client.get("/api/inventory/transactions",headers=pro).json()
        mapping=client.get(review,params={"event_id":e["event_id"]},headers=pro).json()["options"][0]
        submit=dict(event_id=e["event_id"],action="SUBMITTED",revision=0,reason="P12 synthetic",mapping=mapping)
        approval=dict(event_id=e["event_id"],action="APPROVED",revision=1,reason="P12 synthetic")
        assert client.post(review,headers=pro,json=submit).status_code==200
        with get_conn() as conn:
            admin=one(run(conn,"""SELECT u.user_id,r.role_id FROM app_user u JOIN user_role ur ON ur.user_id=u.user_id
                        JOIN role r ON r.role_id=ur.role_id WHERE u.email=? AND r.name=?""",
                        ("admin@standard-erp.local","관리자")))
            # Simulate an in-flight admin revocation; authorization must see the committed update.
            run(conn,"DELETE FROM user_role WHERE user_id=? AND role_id=?",(admin["user_id"],admin["role_id"]))
            with ThreadPoolExecutor(max_workers=1) as pool:
                pending=pool.submit(httpx.post,base+review,headers=adm,json=approval,trust_env=False,timeout=10)
                time.sleep(.2)
                assert not pending.done(), "approval must wait for current role transaction"
                conn.commit()
                assert pending.result().status_code==403
        try:
            assert client.get(completions,headers=adm).status_code==403
            assert client.get(review,headers=adm,params={"event_id":e["event_id"]}).status_code==403
        finally:
            with get_conn() as conn:
                run(conn,"INSERT INTO user_role(user_id,role_id) VALUES (?,?)",(admin["user_id"],admin["role_id"]))
                run(conn,"UPDATE app_user SET is_active=? WHERE user_id=?",(False,admin["user_id"]))
                conn.commit()
        try:
            assert client.post(review,headers=adm,json=approval).status_code==403
            assert client.get(completions,headers=adm).status_code==403
        finally:
            with get_conn() as conn:
                run(conn,"UPDATE app_user SET is_active=? WHERE user_id=?",(True,admin["user_id"]))
                conn.commit()
        history=client.get(review,headers=pro,params={"event_id":e["event_id"]}).json()["history"]
        assert len(history)==1
        assert client.post(review,headers=adm,json=approval).status_code==200
        assert client.get("/api/inventory/transactions",headers=pro).json()==before
        print("Actual ERP HTTP: old receipt replay, concurrent role revoke 403, inactive reviewer 403, restore/approve no posting 4/4")

if __name__=="__main__":
    assert len(sys.argv)==2 and sys.argv[1] in ("prepare","verify_http")
    (prepare if sys.argv[1]=="prepare" else verify_http)()

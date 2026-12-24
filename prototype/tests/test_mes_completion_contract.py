"""Synthetic HTTP integration, never touches the actual ERP database."""
from datetime import date, datetime, timezone
from uuid import uuid4
import pytest
from app.database import get_conn, run, one

KEY = {"X-API-Key": "synthetic-p9-completion-key-only-0001"}

@pytest.fixture(autouse=True)
def completion_key(monkeypatch):
    monkeypatch.setenv("ERP_MES_COMPLETION_KEY",KEY["X-API-Key"])
PATH = "/api/integrations/mes/work-order-completed"

def event(order="P9-UNKNOWN", **changes):
    now = datetime.now(timezone.utc).isoformat()
    return {"specversion":"1.0","id":str(uuid4()),"source":"/domains/mes",
            "type":"com.ax.mes.work-order.completed.v1","time":now,
            "datacontenttype":"application/json","data":{
                "workOrderId":str(uuid4()),"workOrderNo":"MES-P9",
                "erpOrderNo":order,"itemCode":"FG-1001","unit":"EA","lotNo":"LOT-P9",
                "plannedQty":"10","goodQty":"7","defectQty":"1",
                "finalOperationStatus":"COMPLETED","completedAt":now,
                "businessDate":date.today().isoformat(),**changes}}

def count(table):
    with get_conn() as conn:
        return one(run(conn, f"SELECT COUNT(*) AS n FROM {table}"))["n"]

def test_completed_output_is_durably_staged_and_idempotent(client, tokens, plant_id):
    with get_conn() as conn:
        run(conn, "INSERT INTO production_order (external_no,material_id,plant_id,qty) VALUES (?,?,?,?)",
            ("P9-ERP-ORDER",1,plant_id,10))
        conn.commit()
    e=event("P9-ERP-ORDER")
    before=[count(t) for t in ("production_result","inventory_transaction","lot")]
    r=client.post(PATH,json=e,headers=KEY)
    assert r.status_code==200,r.text
    assert r.json()["status"]=="RECEIVED"
    assert r.json()["reviewStatus"]=="PENDING_RECONCILIATION"
    assert client.post(PATH,json=e,headers=KEY).json()["status"]=="DUPLICATE"
    e["data"]["goodQty"]="8"
    assert client.post(PATH,json=e,headers=KEY).status_code==409
    e["id"]=str(uuid4())
    assert client.post(PATH,json=e,headers=KEY).status_code==409
    assert before==[count(t) for t in ("production_result","inventory_transaction","lot")]
    with get_conn() as conn:
        assert one(run(conn,"SELECT status FROM production_order WHERE external_no=?",("P9-ERP-ORDER",)))["status"]=="PLANNED"
    r=client.get("/api/integrations/mes/completions",headers=tokens["production"])
    assert r.status_code==200 and any(x["erp_order_no"]=="P9-ERP-ORDER" for x in r.json())
    assert client.get("/api/integrations/mes/completions",headers=tokens["sales"]).status_code==403

def test_auth_and_bad_contract_rejected(client):
    e=event()
    assert client.post(PATH,json=e).status_code==401
    assert client.post(PATH,json=e,headers={"X-API-Key":"wms-demo-key-please-rotate"}).status_code==401
    assert client.post(PATH,json=e,headers={"X-API-Key":"mes-demo-key-please-rotate"}).status_code==401
    e["type"]="com.ax.mes.production-result.recorded.v1"
    assert client.post(PATH,json=e,headers=KEY).status_code==422
    for invalid in ("-1","NaN","1e3","1.2345"):
        assert client.post(PATH,json=event(goodQty=invalid),headers=KEY).status_code==422

def test_unmapped_and_exception_records_remain_reviewable(client):
    r=client.post(PATH,json=event(),headers=KEY)
    assert r.status_code==200 and r.json()["reviewStatus"]=="ERP_ORDER_UNMAPPED"
    r=client.post(PATH,json=event(finalOperationStatus="SKIPPED",goodQty="0",defectQty="0"),headers=KEY)
    assert r.status_code==200 and r.json()["reviewStatus"]=="OUTPUT_UNVERIFIED"

def test_closed_period_never_posts(client):
    with get_conn() as conn:
        run(conn,"INSERT INTO production_close(period,closed_date) VALUES (?,?)",("2098-02","2098-02-28"))
        conn.commit()
    try:
        r=client.post(PATH,json=event(businessDate="2098-02-01",completedAt="2098-02-01T01:00:00Z"),headers=KEY)
        assert r.status_code==200 and r.json()["reviewStatus"]=="PERIOD_CLOSED"
    finally:
        with get_conn() as conn:
            run(conn,"DELETE FROM production_close WHERE period=?",("2098-02",))
            conn.commit()

def test_legacy_mock_requires_explicit_opt_in(client, monkeypatch):
    monkeypatch.delenv("ERP_ENABLE_LEGACY_MES_MOCK",raising=False)
    r=client.post("/api/integrations/mes/production-result",json={"work_order_id":1,"qty_good":1,"warehouse_id":1},headers={"X-API-Key":"mes-demo-key-please-rotate"})
    assert r.status_code==410

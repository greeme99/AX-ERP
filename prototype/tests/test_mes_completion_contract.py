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
                "finalOperationStatus":"COMPLETED","finalOperationCode":"ASSEMBLY","finalOperationSequence":2,"completedAt":now,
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
    assert r.json()["reviewStatus"]=="ROUTING_CODE_UNMAPPED"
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


REVIEW = "/api/integrations/mes/review"


@pytest.fixture
def review_case(client, tokens, plant_id):
    from app.database import insert_returning
    no = str(uuid4())
    with get_conn() as c:
        mid = insert_returning(c, "INSERT INTO material(code,name,plant_id) VALUES (?,?,?)",
                               (no, "P10", plant_id), "material_id")
        oid = insert_returning(c, """INSERT INTO production_order(external_no,material_id,plant_id,qty,status)
            VALUES (?,?,?,10,'IN_PROGRESS')""", (no, mid, plant_id), "prod_order_id")
        run(c, "INSERT INTO work_order(prod_order_id) VALUES (?)", (oid,))
        c.commit()
    e = event(no, itemCode=no, lotNo=no, goodQty="9")
    assert client.post(PATH, json=e, headers=KEY).status_code == 200

    def read():
        return client.get(REVIEW, params={"event_id": e["id"]}, headers=tokens["production"]).json()

    body = dict(event_id=e["id"], action="SUBMITTED", reason="현장 확인", revision=0, mapping=read()["options"][0])

    def post(role="production", **changes):
        return client.post(REVIEW, json={**body, **changes}, headers=tokens[role]).status_code

    return e, read, post, body


def test_review_lifecycle(review_case, client, tokens):
    e, read, post, body = review_case
    tables = ("production_result", "inventory_transaction", "lot")
    before = list(map(count, tables))
    assert post("sales") == 403
    assert post(reason="  ") == 422
    assert post(mapping={**body["mapping"], "warehouse_id": -1}) == 409
    assert post() == 200
    assert post() == 409
    assert post(action="APPROVED", revision=1, mapping=None) == 403
    assert post("admin", action="REJECTED", revision=1, mapping=None) == 200
    assert post(revision=2, reason="재확인") == 200
    assert post("admin", action="APPROVED", revision=1, mapping=None) == 409
    assert post("admin", action="APPROVED", revision=3, mapping=None) == 200
    assert post("admin", action="APPROVED", revision=3, mapping=None) == 409
    assert [x["state"] for x in read()["history"]] == ["SUBMITTED","REJECTED","SUBMITTED","APPROVED"]
    assert client.post(PATH, json=e, headers=KEY).json()["status"] == "DUPLICATE"
    assert before == list(map(count, tables))


@pytest.mark.parametrize("changes", [
    {"goodQty":"7"}, {"goodQty":"10"}, {"plannedQty":"11","goodQty":"10"},
    {"unit":"KG"}, {"itemCode":"INVALID"}, {"lotNo":None}, {"finalOperationStatus":"SKIPPED"},
])
def test_review_invalid_output(review_case, client, changes):
    e, read, post, body = review_case
    other = event(e["data"]["erpOrderNo"], **{"itemCode":e["data"]["itemCode"], "goodQty":"9", **changes})
    assert client.post(PATH, json=other, headers=KEY).status_code == 200
    assert post(event_id=other["id"]) == 409


@pytest.mark.parametrize("sql", [
    "UPDATE work_order SET status='CLOSED' WHERE prod_order_id=?",
    "UPDATE production_order SET status='COMPLETED' WHERE prod_order_id=?",
    "UPDATE work_order SET routing_step='MISMATCH' WHERE prod_order_id=?",
    "UPDATE material SET plant_id=NULL WHERE material_id=(SELECT material_id FROM production_order WHERE prod_order_id=?)",
    "INSERT INTO lot(lot_no,material_id,warehouse_id,source_type) SELECT external_no,material_id,1,'TEST' FROM production_order WHERE prod_order_id=?",
])
def test_approval_rechecks_erp(review_case, sql):
    e, read, post, body = review_case
    assert post() == 200
    with get_conn() as c:
        run(c, sql, (body["mapping"]["prod_order_id"],))
        c.commit()
    assert post("admin", action="APPROVED", revision=1, mapping=None) == 409
    assert post("admin", action="REJECTED", revision=1, mapping=None) == 200


def test_reviewer_cannot_decide_own_submission(review_case):
    from app.mes_review import Decision, decide
    from fastapi import HTTPException
    e, read, post, body = review_case
    assert post() == 200
    actor = read()["history"][0]["actor"]
    for action in ("APPROVED", "REJECTED"):
        with pytest.raises(HTTPException) as exc:
            decide(Decision(event_id=e["id"], action=action, revision=1, reason="겸임"),
                   {"user_id": actor, "roles": ["생산담당", "관리자"]})
        assert exc.value.status_code == 403
    assert len(read()["history"]) == 1


def test_period_closed_after_submission(review_case):
    e, read, post, body = review_case
    assert post() == 200
    day = e["data"]["businessDate"]
    with get_conn() as c:
        run(c, "INSERT INTO production_close(period,closed_date) VALUES (?,?)", (day[:7], day))
        c.commit()
        try:
            assert post("admin", action="APPROVED", revision=1, mapping=None) == 409
        finally:
            run(c, "DELETE FROM production_close WHERE period=?", (day[:7],))
            c.commit()


def test_second_event_cannot_claim_reserved_work_order(review_case, client):
    e, read, post, body = review_case
    assert post() == 200
    duplicate = event(e["data"]["erpOrderNo"], itemCode=e["data"]["itemCode"], goodQty="9", lotNo=str(uuid4()))
    assert client.post(PATH, json=duplicate, headers=KEY).status_code == 200
    assert post(event_id=duplicate["id"]) == 409


def test_p11_legacy_receipt_is_preserved_and_cannot_be_submitted(review_case, client, tokens):
    """A pre-P11 receipt's canonical JSON must be byte-identical on retry."""
    import json
    e, _, _, _ = review_case
    legacy = event(e["data"]["erpOrderNo"], itemCode=e["data"]["itemCode"],
                   lotNo=str(uuid4()), goodQty="9")
    del legacy["data"]["finalOperationCode"], legacy["data"]["finalOperationSequence"]
    canonical = json.dumps(legacy, ensure_ascii=False, sort_keys=True, separators=(",",":"))
    with get_conn() as conn:
        run(conn, """INSERT INTO mes_completion_inbox(event_id,mes_work_order_id,erp_order_no,payload_json,review_status)
            VALUES (?,?,?,?,?)""", (legacy["id"],legacy["data"]["workOrderId"],legacy["data"]["erpOrderNo"],
                                  canonical,"PENDING_RECONCILIATION"))
        conn.commit()
    r = client.post(PATH,json=legacy,headers=KEY)
    assert r.status_code == 200 and r.json()["status"] == "DUPLICATE"
    assert client.get(REVIEW,params={"event_id":legacy["id"]},headers=tokens["production"]).json()["options"] == []
    with get_conn() as conn:
        assert one(run(conn,"SELECT payload_json FROM mes_completion_inbox WHERE event_id=?",(legacy["id"],)))["payload_json"] == canonical
    fresh = {**legacy, "id":str(uuid4()), "data":{**legacy["data"], "workOrderId":str(uuid4())}}
    assert client.post(PATH,json=fresh,headers=KEY).json()["reviewStatus"] == "ROUTING_EVIDENCE_MISSING"


@pytest.mark.parametrize("changes",[
    {"finalOperationCode":None}, {"finalOperationSequence":None},
    {"finalOperationSequence":0}, {"finalOperationSequence":-1},
    {"finalOperationSequence":True}, {"finalOperationSequence":"2"},
])
def test_p11_invalid_evidence_pair_rejected(client, changes):
    assert client.post(PATH,json=event(**changes),headers=KEY).status_code == 422


def test_p11_multi_work_orders_exact_code_and_total_capacity(review_case, client, tokens):
    e, _, _, body = review_case
    po = body["mapping"]["prod_order_id"]
    with get_conn() as conn:
        run(conn,"INSERT INTO work_order(prod_order_id,routing_step) VALUES (?,?)",(po,"PACK"))
        run(conn,"INSERT INTO work_order(prod_order_id,routing_step) VALUES (?,?)",(po,"ASSEMBLY"))
        run(conn,"INSERT INTO work_order(prod_order_id,routing_step) VALUES (?,?)",(po,"ASSEMBLY"))
        conn.commit()

    def receive(qty, code="ASSEMBLY", good=None):
        item=event(e["data"]["erpOrderNo"],itemCode=e["data"]["itemCode"],lotNo=str(uuid4()),
                   plannedQty=str(qty),goodQty=str(qty-1 if good is None else good),
                   finalOperationCode=code)
        assert client.post(PATH,json=item,headers=KEY).status_code==200
        return item
    def options(item):
        return client.get(REVIEW,params={"event_id":item["id"]},headers=tokens["production"]).json()["options"]
    def submit(item, candidate):
        return client.post(REVIEW,headers=tokens["production"],json=dict(
            event_id=item["id"],action="SUBMITTED",reason="현장 확인",revision=0,mapping=candidate))
    first=receive(6)
    opts=options(first)
    assert len({x["work_order_id"] for x in opts})==3
    assert {x["routing_step"] for x in opts}=={"ASSEMBLY"}
    assert submit(first,opts[0]).status_code==200
    second=receive(4)
    opts2=options(second)
    assert len({x["work_order_id"] for x in opts2})==2
    assert submit(second,opts2[0]).status_code==200
    third=receive(1)
    assert options(third)==[]
    assert submit(third,opts2[-1]).status_code==409
    assert options(receive(1,code="WRONG"))==[]
    # Actual shortage within the allocation is not valid final output.
    assert options(receive(4,good=1))==[]
    assert client.post(REVIEW,headers=tokens["admin"],json=dict(
        event_id=first["id"],action="REJECTED",reason="대사 보류",revision=1)).status_code==200
    assert options(third)
    assert submit(third,options(third)[0]).status_code==200
    # Successful review remains non-posting, including multi-WO orders.
    with get_conn() as conn:
        assert one(run(conn,"SELECT COUNT(*) n FROM production_result r JOIN work_order w ON w.work_order_id=r.work_order_id WHERE w.prod_order_id=?",(po,)))["n"]==0


@pytest.mark.parametrize("revoked_role",["관리자","생산담당"])
def test_p12_live_reconciliation_roles_revoked_after_token_issue(review_case,client,tokens,revoked_role):
    from app.auth import get_user_roles
    e, read, post, body = review_case
    # Preserve fixture account state; the old JWT must not authorize a currently revoked role.
    key="admin" if revoked_role=="관리자" else "production"
    if key=="admin": assert post()==200
    with get_conn() as conn:
        row=one(run(conn,"""SELECT u.user_id,r.role_id FROM app_user u JOIN user_role ur ON ur.user_id=u.user_id
                  JOIN role r ON r.role_id=ur.role_id WHERE u.email=? AND r.name=?""",
                  (key+"@standard-erp.local", revoked_role)))
        run(conn,"DELETE FROM user_role WHERE user_id=? AND role_id=?",(row["user_id"],row["role_id"]))
        conn.commit()
    try:
        assert client.get("/api/integrations/mes/completions",headers=tokens[key]).status_code==403
        assert client.get(REVIEW,params={"event_id":e["id"]},headers=tokens[key]).status_code==403
        if key=="admin": assert post("admin",action="APPROVED",revision=1,mapping=None)==403
        else: assert post()==403
    finally:
        with get_conn() as conn:
            run(conn,"INSERT INTO user_role(user_id,role_id) VALUES (?,?)",(row["user_id"],row["role_id"]))
            conn.commit()
    assert len(read()["history"])==(1 if key=="admin" else 0)


def test_p12_deactivated_reviewer_cannot_use_stale_access_token(review_case,client,tokens):
    e, read, post, body=review_case
    assert post()==200
    with get_conn() as conn:
        admin=one(run(conn,"SELECT user_id,is_active FROM app_user WHERE email=?",("admin@standard-erp.local",)))
        run(conn,"UPDATE app_user SET is_active=? WHERE user_id=?",(False,admin["user_id"]))
        conn.commit()
    try:
        assert client.get("/api/integrations/mes/completions",headers=tokens["admin"]).status_code==403
        assert client.get(REVIEW,params={"event_id":e["id"]},headers=tokens["admin"]).status_code==403
        assert post("admin",action="APPROVED",revision=1,mapping=None)==403
        assert post("admin",action="REJECTED",revision=1,mapping=None)==403
    finally:
        with get_conn() as conn:
            run(conn,"UPDATE app_user SET is_active=? WHERE user_id=?",(admin["is_active"],admin["user_id"]))
            conn.commit()
    assert len(read()["history"])==1
    assert post("admin",action="APPROVED",revision=1,mapping=None)==200

"""Manual reconciliation only. Never create stock, results or journals."""
import json
from decimal import Decimal
from typing import Literal

from fastapi import Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from .auth import require_roles
from .database import IS_SQLITE, get_conn, one, rows_to_list, run
from .mes_completion import CompletionEvent, Nonempty, review_status

reviewer = require_roles("관리자", "생산담당")


class Decision(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    event_id: Nonempty
    revision: int = Field(ge=0)
    action: Literal["SUBMITTED", "APPROVED", "REJECTED"]
    reason: Nonempty
    mapping: dict | None = None


def candidates(conn, p, event_id):
    # The ERP has no reliable step sequence. Never infer the last of several WOs.
    if review_status(conn, p) != "PENDING_RECONCILIATION" or not p.lotNo:
        return []
    if Decimal(p.goodQty) + Decimal(p.defectQty) != Decimal(p.plannedQty):
        return []
    options = rows_to_list(run(conn, """
        SELECT o.prod_order_id, o.qty, m.material_id, w.work_order_id, w.routing_step,
               f.plant_id, f.name AS plant, h.warehouse_id, h.name AS warehouse
        FROM production_order o
        JOIN material m ON m.material_id=o.material_id AND m.plant_id=o.plant_id
        JOIN plant f ON f.plant_id=o.plant_id
        JOIN warehouse h ON h.plant_id=f.plant_id AND h.warehouse_type='FG'
        JOIN work_order w ON w.prod_order_id=o.prod_order_id
        WHERE o.external_no=? AND o.status='IN_PROGRESS' AND w.status='OPEN'
          AND m.material_type='FG' AND TRIM(w.routing_step)<>''
          AND (SELECT COUNT(*) FROM work_order x WHERE x.prod_order_id=o.prod_order_id)=1
          AND NOT EXISTS (SELECT 1 FROM production_result r WHERE r.work_order_id=w.work_order_id)
          AND NOT EXISTS (SELECT 1 FROM lot WHERE lot_no=?)
          AND NOT EXISTS (
              SELECT 1 FROM mes_review a WHERE a.event_id<>?
              AND (a.work_order_id=w.work_order_id OR a.lot_no=?)
              AND a.state<>'REJECTED' AND a.revision=(
                  SELECT MAX(b.revision) FROM mes_review b WHERE b.event_id=a.event_id))
        ORDER BY h.warehouse_id
    """, (p.erpOrderNo, p.lotNo, event_id, p.lotNo)))
    return [dict(row, qty=str(row["qty"])) for row in options
            if Decimal(str(row["qty"])) == Decimal(p.plannedQty)]


def context(conn, event_id):
    receipt = one(run(conn, "SELECT payload_json FROM mes_completion_inbox WHERE event_id=?", (event_id,)))
    if not receipt:
        raise HTTPException(404, "수신 내역 없음")
    history = rows_to_list(run(conn, "SELECT * FROM mes_review WHERE event_id=? ORDER BY revision", (event_id,)))
    for row in history:
        row["mapping"] = json.loads(row["mapping"])
    return CompletionEvent.model_validate_json(receipt["payload_json"]).data, history


def detail(event_id: str, user: dict = Depends(reviewer)):
    with get_conn() as conn:
        p, history = context(conn, event_id)
        last = history[-1] if history else {}
        return dict(history=history, options=candidates(conn, p, event_id),
                    submit="생산담당" in user["roles"],
                    decide="관리자" in user["roles"] and last.get("actor") != int(user["user_id"]))


def decide(body: Decision, user: dict = Depends(reviewer)):
    submitting = body.action == "SUBMITTED"
    actor = int(user["user_id"])
    if ("생산담당" if submitting else "관리자") not in user["roles"]:
        raise HTTPException(403, "역할 권한 없음")
    with get_conn() as conn:
        # Serialize reservations including previously absent LOTs and period closures.
        if IS_SQLITE:
            run(conn, "BEGIN IMMEDIATE")
        else:
            run(conn, "LOCK TABLE mes_review IN SHARE ROW EXCLUSIVE MODE")
            run(conn, """LOCK TABLE production_order, work_order, material, plant, warehouse,
                       production_result, production_close, lot IN SHARE MODE""")
        p, history = context(conn, body.event_id)
        last = history[-1] if history else {}
        allowed = (None, "REJECTED") if submitting else ("SUBMITTED",)
        if last.get("state") not in allowed or body.revision != len(history):
            raise HTTPException(409, "검토 상태가 변경되었습니다. 새로고침하세요.")
        if not submitting and last["actor"] == actor:
            raise HTTPException(403, "본인 제출 건은 결정할 수 없습니다.")
        mapping = body.mapping if submitting else last["mapping"]
        if not submitting and body.mapping is not None:
            raise HTTPException(422, "승인 시 매핑 변경 불가")
        if body.action != "REJECTED":
            valid = candidates(conn, p, body.event_id)
            mapping = next((x for x in valid if x == mapping), None)
            if not mapping:
                raise HTTPException(409, "오더·공정·수량·마감·창고·LOT 재확인 필요")
        run(conn, """INSERT INTO mes_review
            (event_id,revision,state,actor,reason,mapping,work_order_id,lot_no)
            VALUES (?,?,?,?,?,?,?,?)""",
            (body.event_id, body.revision + 1, body.action, actor, body.reason,
             json.dumps(mapping, ensure_ascii=False), mapping["work_order_id"], p.lotNo))
        conn.commit()
        return {"revision": body.revision + 1, "state": body.action}

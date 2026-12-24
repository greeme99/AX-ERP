"""Manual reconciliation only. Never create stock, results or journals."""
import json
from decimal import Decimal
from typing import Literal

from fastapi import Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from .auth import require_roles, require_current_roles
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
    # ERP supplies routing_step code but not a reliable step sequence; compare exact codes.
    # Sequence is recorded as MES provenance, not an invented ERP routing order.
    if review_status(conn, p) != "PENDING_RECONCILIATION" or not p.lotNo:
        return []
    if Decimal(p.goodQty) + Decimal(p.defectQty) != Decimal(p.plannedQty):
        return []
    if not p.finalOperationCode or p.finalOperationSequence is None:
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
          AND m.material_type='FG' AND TRIM(w.routing_step)=?
          AND NOT EXISTS (SELECT 1 FROM production_result r WHERE r.work_order_id=w.work_order_id)
          AND NOT EXISTS (SELECT 1 FROM lot WHERE lot_no=?)
          AND NOT EXISTS (
              SELECT 1 FROM mes_review a WHERE a.event_id<>?
              AND (a.work_order_id=w.work_order_id OR a.lot_no=?)
              AND a.state<>'REJECTED' AND a.revision=(
                  SELECT MAX(b.revision) FROM mes_review b WHERE b.event_id=a.event_id))
        ORDER BY w.work_order_id,h.warehouse_id
    """, (p.erpOrderNo, p.finalOperationCode, p.lotNo, event_id, p.lotNo)))
    # Current reservations are based on append-only latest decisions, not mutable source IDs.
    # An ERP order may have multiple explicit same-code WO allocations, but their planned
    # quantity combined cannot exceed the order; reject when legacy results exist because
    # ERP has no step-level output authority to distinguish intermediate vs final quantities.
    reservations = rows_to_list(run(conn, """
        SELECT a.mapping, i.payload_json FROM mes_review a
        JOIN mes_completion_inbox i ON i.event_id=a.event_id
        WHERE a.event_id<>? AND a.state<>'REJECTED' AND a.revision=(
            SELECT MAX(b.revision) FROM mes_review b WHERE b.event_id=a.event_id)
    """, (event_id,)))
    capacity = {}
    for row in reservations:
        order_id = json.loads(row["mapping"])["prod_order_id"]
        planned = CompletionEvent.model_validate_json(row["payload_json"]).data.plannedQty
        capacity[order_id] = capacity.get(order_id, Decimal(0)) + Decimal(planned)
    return [dict(row, qty=str(row["qty"])) for row in options
            if Decimal(p.plannedQty) > 0
            and capacity.get(row["prod_order_id"], Decimal(0)) + Decimal(p.plannedQty) <= Decimal(str(row["qty"]))
            and not one(run(conn, """SELECT 1 FROM production_result r JOIN work_order w
                   ON w.work_order_id=r.work_order_id WHERE w.prod_order_id=? LIMIT 1""",
                   (row["prod_order_id"],)))]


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
        roles = require_current_roles(conn, user, "관리자", "생산담당")
        p, history = context(conn, event_id)
        last = history[-1] if history else {}
        return dict(history=history, options=candidates(conn, p, event_id),
                    submit="생산담당" in roles,
                    decide="관리자" in roles and last.get("actor") != int(user["user_id"]))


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
            # Prevent concurrent deactivation/role revocation during the authorization+decision transaction.
            run(conn, "LOCK TABLE app_user, user_role, role IN SHARE MODE")
        require_current_roles(conn, user, "생산담당" if submitting else "관리자")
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

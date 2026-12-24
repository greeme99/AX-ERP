"""Versioned AX-MES completed-WO contract. Receipt is not an inventory posting."""
import json
from datetime import date, datetime
from typing import Annotated, Literal

from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, StringConstraints, Field, field_validator, model_validator
from .database import get_conn, one, run, rows_to_list
from .auth import require_current_roles

Nonempty = Annotated[str, StringConstraints(strict=True, strip_whitespace=True, min_length=1, max_length=200)]
Quantity = Annotated[str, StringConstraints(strict=True, pattern=r"^(0|[1-9][0-9]{0,11})(\.[0-9]{1,3})?$")]

class Output(BaseModel):
    model_config = ConfigDict(extra="forbid")
    workOrderId: Nonempty
    workOrderNo: Nonempty
    erpOrderNo: Nonempty
    itemCode: Nonempty
    unit: Nonempty
    lotNo: Nonempty | None
    plannedQty: Quantity
    goodQty: Quantity
    defectQty: Quantity
    finalOperationStatus: Literal["COMPLETED", "SKIPPED", "MISSING"]
    finalOperationCode: Nonempty | None = None
    finalOperationSequence: int | None = Field(default=None, strict=True, ge=1)

    @model_validator(mode='after')
    def evidence_pair(self):
        if (self.finalOperationCode is None) != (self.finalOperationSequence is None):
            raise ValueError('finalOperationCode and finalOperationSequence must be provided together')
        return self
    completedAt: Nonempty
    businessDate: Nonempty

    @field_validator("businessDate")
    @classmethod
    def valid_date(cls, value):
        if date.fromisoformat(value).isoformat() != value:
            raise ValueError("businessDate must be YYYY-MM-DD")
        return value

    @field_validator("completedAt")
    @classmethod
    def valid_time(cls, value):
        if datetime.fromisoformat(value.replace("Z","+00:00")).tzinfo is None:
            raise ValueError("completedAt must include time zone")
        return value

class CompletionEvent(BaseModel):
    model_config = ConfigDict(extra="forbid")
    specversion: Literal["1.0"]
    id: Nonempty
    source: Literal["/domains/mes"]
    type: Literal["com.ax.mes.work-order.completed.v1"]
    time: Nonempty
    datacontenttype: Literal["application/json"]
    data: Output

    @field_validator("time")
    @classmethod
    def valid_time(cls, value):
        return Output.valid_time(value)

def review_status(conn, p):
    from decimal import Decimal
    if p.finalOperationStatus != "COMPLETED" or Decimal(p.goodQty)+Decimal(p.defectQty)<=0:
        return "OUTPUT_UNVERIFIED"
    if one(run(conn, "SELECT close_id FROM production_close WHERE period=?", (p.businessDate[:7],))):
        return "PERIOD_CLOSED"
    po=one(run(conn, """SELECT p.prod_order_id, p.qty, p.status, m.code, m.uom FROM production_order p
        JOIN material m ON m.material_id=p.material_id WHERE p.external_no=?""", (p.erpOrderNo,)))
    if not po:
        return "ERP_ORDER_UNMAPPED"
    if po["code"] != p.itemCode or po["uom"] != p.unit:
        return "ITEM_UOM_MISMATCH"
    if po["status"] in ("COMPLETED","CANCELLED"):
        return "ERP_ORDER_CLOSED"
    if Decimal(p.goodQty) > Decimal(str(po["qty"])):
        return "QUANTITY_REVIEW"
    if p.finalOperationCode is None:
        return "ROUTING_EVIDENCE_MISSING"
    if not one(run(conn, "SELECT 1 AS matched FROM work_order WHERE prod_order_id=? AND TRIM(routing_step)=? LIMIT 1",
                   (po["prod_order_id"], p.finalOperationCode))):
        return "ROUTING_CODE_UNMAPPED"
    # ERP WO/plant/warehouse/lot authority and partial allocations need explicit reconciliation.
    return "PENDING_RECONCILIATION"

def receive(event: CompletionEvent):
    p=event.data
    canonical=json.dumps(event.model_dump(exclude_unset=True), ensure_ascii=False, sort_keys=True, separators=(",",":"))
    with get_conn() as conn:
        status=review_status(conn,p)
        inserted=one(run(conn, """INSERT INTO mes_completion_inbox
            (event_id,mes_work_order_id,erp_order_no,payload_json,review_status)
            VALUES (?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING event_id""",
            (event.id,p.workOrderId,p.erpOrderNo,canonical,status)))
        if inserted:
            conn.commit()
            return {"status":"RECEIVED","eventId":event.id,"reviewStatus":status}
        seen=one(run(conn,"SELECT * FROM mes_completion_inbox WHERE event_id=?", (event.id,)))
        if seen and seen["payload_json"]==canonical:
            return {"status":"DUPLICATE","eventId":event.id,"reviewStatus":seen["review_status"]}
        raise HTTPException(409,"동일 이벤트 ID 또는 MES 작업지시에 다른 완료 실적이 존재합니다. 대사 필요")

def list_completions(user: dict):
    with get_conn() as conn:
        require_current_roles(conn, user, "관리자", "생산담당")
        return rows_to_list(run(conn,"SELECT * FROM mes_completion_inbox ORDER BY received_at DESC,event_id DESC LIMIT 100"))

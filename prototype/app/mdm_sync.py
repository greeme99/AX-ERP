# AX-ERP Prototype(:8000) MDM 기준정보 동기화 수신 라우터를 제공한다(ADR-025 S-3).
"""MDM Multi-Target Fan-Out Relay 소비자 (AX-ERP Prototype FastAPI).

기존 Alembic 스키마(material/customer/vendor/bom)를 변경하지 않고,
경량 상관·멱등 보조 테이블(mdm_inbox_events, mdm_entity_map)을 통해
품목·거래처·EBOM 이벤트를 멱등하게 동기화한다.
"""
import json
import os
from datetime import datetime, timezone

from fastapi import APIRouter, Body, Header, HTTPException

from .database import get_conn, insert_returning, one, run

router = APIRouter(prefix="/api/v1/internal/events", tags=["mdm-sync"])

ITEM_TYPE_MAP = {
    "PRODUCT": "FG",
    "SEMI_PRODUCT": "SF",
    "RAW_MATERIAL": "RM",
    "COMPONENT": "RM",
    "CONSUMABLE": "RM",
}


def map_item_type(mdm_type: str | None) -> str:
    """MDM 5종 품목유형을 Prototype 3종(FG/SF/RM)으로 변환한다."""
    if not mdm_type:
        return "FG"
    return ITEM_TYPE_MAP.get(mdm_type.upper(), "FG")


def _verify_secret(provided: str | None) -> None:
    expected = os.environ.get("INTERNAL_EVENT_SECRET", "").strip()
    if expected and provided != expected:
        raise HTTPException(401, "유효하지 않은 X-Internal-Event-Secret 헤더입니다")


def _ensure_sync_tables(conn) -> None:
    run(
        conn,
        """
        CREATE TABLE IF NOT EXISTS mdm_inbox_events (
            event_id     VARCHAR(64) PRIMARY KEY,
            event_type   VARCHAR(200) NOT NULL,
            processed_at VARCHAR(40) NOT NULL
        )
        """,
    )
    run(
        conn,
        """
        CREATE TABLE IF NOT EXISTS mdm_entity_map (
            entity_type   VARCHAR(30) NOT NULL,
            mdm_id        VARCHAR(64) NOT NULL,
            local_id      INTEGER NOT NULL,
            business_code VARCHAR(100) NOT NULL,
            status        VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
            updated_at    VARCHAR(40) NOT NULL,
            PRIMARY KEY (entity_type, mdm_id)
        )
        """,
    )


def _already_processed(conn, event_id: str) -> bool:
    return one(run(conn, "SELECT event_id FROM mdm_inbox_events WHERE event_id=?", (event_id,))) is not None


def _mark_processed(conn, event_id: str, event_type: str, payload: dict) -> None:
    now = datetime.now(timezone.utc).isoformat()
    run(
        conn,
        "INSERT INTO mdm_inbox_events (event_id, event_type, processed_at) VALUES (?,?,?)",
        (event_id, event_type, now),
    )
    run(
        conn,
        "INSERT INTO integration_event_log (source_system, event_type, payload_json, status) VALUES (?,?,?,?)",
        ("MDM", event_type, json.dumps(payload, ensure_ascii=False), "PROCESSED"),
    )


def _upsert_map(conn, entity_type: str, mdm_id: str, local_id: int, business_code: str, status: str) -> None:
    now = datetime.now(timezone.utc).isoformat()
    existing = one(
        run(
            conn,
            "SELECT local_id FROM mdm_entity_map WHERE entity_type=? AND mdm_id=?",
            (entity_type, mdm_id),
        )
    )
    if existing:
        run(
            conn,
            "UPDATE mdm_entity_map SET local_id=?, business_code=?, status=?, updated_at=? "
            "WHERE entity_type=? AND mdm_id=?",
            (local_id, business_code, status, now, entity_type, mdm_id),
        )
    else:
        run(
            conn,
            "INSERT INTO mdm_entity_map (entity_type, mdm_id, local_id, business_code, status, updated_at) "
            "VALUES (?,?,?,?,?,?)",
            (entity_type, mdm_id, local_id, business_code, status, now),
        )


def _assert_envelope(envelope: dict) -> tuple[str, str, dict]:
    event_id = envelope.get("id")
    event_type = envelope.get("type")
    data = envelope.get("data")
    if not event_id or not event_type or not isinstance(data, dict):
        raise HTTPException(400, "CloudEvents envelope 필수 필드(id, type, data)가 누락되었습니다")
    return str(event_id), str(event_type), data


@router.post("/mdm-item-upserted")
def mdm_item_upserted(
    body: dict = Body(...),
    x_internal_event_secret: str | None = Header(default=None),
):
    _verify_secret(x_internal_event_secret)
    event_id, event_type, data = _assert_envelope(body)
    mdm_id = data.get("id")
    item_code = data.get("itemCode")
    item_name = data.get("itemName")
    if not mdm_id or not item_code or not item_name:
        raise HTTPException(400, "item payload 필수 필드(id, itemCode, itemName)가 누락되었습니다")

    mat_type = map_item_type(data.get("itemType"))
    uom = data.get("baseUom") or "EA"
    status = data.get("status") or "ACTIVE"

    conn = get_conn()
    try:
        _ensure_sync_tables(conn)
        if _already_processed(conn, event_id):
            conn.commit()
            return {"applied": False, "reason": "DUPLICATE_EVENT"}

        existing = one(run(conn, "SELECT material_id FROM material WHERE code=?", (item_code,)))
        if existing:
            material_id = int(existing["material_id"])
            run(
                conn,
                "UPDATE material SET name=?, material_type=?, uom=? WHERE material_id=?",
                (item_name, mat_type, uom, material_id),
            )
        else:
            material_id = int(
                insert_returning(
                    conn,
                    "INSERT INTO material (code, name, material_type, uom, plant_id, reorder_point, target_stock) "
                    "VALUES (?,?,?,?,?,?,?)",
                    (item_code, item_name, mat_type, uom, None, 0, 0),
                    "material_id",
                )
            )

        _upsert_map(conn, "ITEM", str(mdm_id), material_id, str(item_code), str(status))
        _mark_processed(conn, event_id, event_type, body)
        conn.commit()
        return {"applied": True, "materialId": material_id, "itemCode": item_code}
    finally:
        conn.close()


@router.post("/mdm-item-deactivated")
def mdm_item_deactivated(
    body: dict = Body(...),
    x_internal_event_secret: str | None = Header(default=None),
):
    _verify_secret(x_internal_event_secret)
    event_id, event_type, data = _assert_envelope(body)
    mdm_id = data.get("id")
    if not mdm_id:
        raise HTTPException(400, "item deactivated payload 필수 필드(id)가 누락되었습니다")

    status = data.get("status") or "INACTIVE"
    conn = get_conn()
    try:
        _ensure_sync_tables(conn)
        if _already_processed(conn, event_id):
            conn.commit()
            return {"applied": False, "reason": "DUPLICATE_EVENT"}

        now = datetime.now(timezone.utc).isoformat()
        run(
            conn,
            "UPDATE mdm_entity_map SET status=?, updated_at=? WHERE entity_type='ITEM' AND mdm_id=?",
            (status, now, str(mdm_id)),
        )
        _mark_processed(conn, event_id, event_type, body)
        conn.commit()
        return {"applied": True, "mdmId": mdm_id, "status": status}
    finally:
        conn.close()


@router.post("/mdm-partner-upserted")
def mdm_partner_upserted(
    body: dict = Body(...),
    x_internal_event_secret: str | None = Header(default=None),
):
    _verify_secret(x_internal_event_secret)
    event_id, event_type, data = _assert_envelope(body)
    mdm_id = data.get("id")
    partner_code = data.get("partnerCode")
    partner_name = data.get("partnerName")
    if not mdm_id or not partner_code or not partner_name:
        raise HTTPException(400, "partner payload 필수 필드(id, partnerCode, partnerName)가 누락되었습니다")

    roles = data.get("roles") or []
    status = data.get("status") or "ACTIVE"

    conn = get_conn()
    try:
        _ensure_sync_tables(conn)
        if _already_processed(conn, event_id):
            conn.commit()
            return {"applied": False, "reason": "DUPLICATE_EVENT"}

        synced = {}
        for role_obj in roles:
            role = (role_obj.get("role") or "").upper()
            payment_term = role_obj.get("paymentTerm") or "NET30"
            currency = role_obj.get("currency") or "KRW"

            if role == "CUSTOMER":
                mapped = one(
                    run(
                        conn,
                        "SELECT local_id FROM mdm_entity_map WHERE entity_type='CUSTOMER' AND mdm_id=?",
                        (str(mdm_id),),
                    )
                )
                existing = (
                    one(run(conn, "SELECT customer_id FROM customer WHERE customer_id=?", (mapped["local_id"],)))
                    if mapped
                    else (
                        one(run(conn, "SELECT customer_id FROM customer WHERE code=?", (str(partner_code),)))
                        or one(run(conn, "SELECT customer_id FROM customer WHERE name=?", (partner_name,)))
                    )
                )
                if existing:
                    cid = int(existing["customer_id"])
                    run(
                        conn,
                        "UPDATE customer SET code=?, name=?, currency=?, payment_term=? WHERE customer_id=?",
                        (str(partner_code), partner_name, currency, payment_term, cid),
                    )
                else:
                    cid = int(
                        insert_returning(
                            conn,
                            "INSERT INTO customer (code, name, credit_limit, currency, payment_term) VALUES (?,?,?,?,?)",
                            (str(partner_code), partner_name, 0, currency, payment_term),
                            "customer_id",
                        )
                    )
                _upsert_map(conn, "CUSTOMER", str(mdm_id), cid, str(partner_code), str(status))
                synced["customerId"] = cid

            elif role == "VENDOR":
                mapped = one(
                    run(
                        conn,
                        "SELECT local_id FROM mdm_entity_map WHERE entity_type='VENDOR' AND mdm_id=?",
                        (str(mdm_id),),
                    )
                )
                existing = (
                    one(run(conn, "SELECT vendor_id FROM vendor WHERE vendor_id=?", (mapped["local_id"],)))
                    if mapped
                    else (
                        one(run(conn, "SELECT vendor_id FROM vendor WHERE code=?", (str(partner_code),)))
                        or one(run(conn, "SELECT vendor_id FROM vendor WHERE name=?", (partner_name,)))
                    )
                )
                if existing:
                    vid = int(existing["vendor_id"])
                    run(
                        conn,
                        "UPDATE vendor SET code=?, name=?, payment_term=? WHERE vendor_id=?",
                        (str(partner_code), partner_name, payment_term, vid),
                    )
                else:
                    vid = int(
                        insert_returning(
                            conn,
                            "INSERT INTO vendor (code, name, payment_term, lead_time_days) VALUES (?,?,?,?)",
                            (str(partner_code), partner_name, payment_term, 7),
                            "vendor_id",
                        )
                    )
                _upsert_map(conn, "VENDOR", str(mdm_id), vid, str(partner_code), str(status))
                synced["vendorId"] = vid

        _mark_processed(conn, event_id, event_type, body)
        conn.commit()
        return {"applied": True, "partnerCode": partner_code, **synced}
    finally:
        conn.close()


@router.post("/mdm-bom-released")
def mdm_bom_released(
    body: dict = Body(...),
    x_internal_event_secret: str | None = Header(default=None),
):
    _verify_secret(x_internal_event_secret)
    event_id, event_type, data = _assert_envelope(body)
    parent_mdm_id = data.get("parentItemId")
    lines = data.get("lines") or []
    if not parent_mdm_id:
        raise HTTPException(400, "bom payload 필수 필드(parentItemId)가 누락되었습니다")

    conn = get_conn()
    try:
        _ensure_sync_tables(conn)
        if _already_processed(conn, event_id):
            conn.commit()
            return {"applied": False, "reason": "DUPLICATE_EVENT"}

        parent_map = one(
            run(
                conn,
                "SELECT local_id FROM mdm_entity_map WHERE entity_type='ITEM' AND mdm_id=?",
                (str(parent_mdm_id),),
            )
        )
        if not parent_map:
            raise HTTPException(409, f"상위 품목이 아직 동기화되지 않았습니다: {parent_mdm_id}")
        parent_material_id = int(parent_map["local_id"])

        resolved_lines: list[tuple[int, float]] = []
        for line in lines:
            comp_mdm_id = line.get("componentItemId")
            comp_map = one(
                run(
                    conn,
                    "SELECT local_id FROM mdm_entity_map WHERE entity_type='ITEM' AND mdm_id=?",
                    (str(comp_mdm_id),),
                )
            )
            if not comp_map:
                raise HTTPException(409, f"하위 품목이 아직 동기화되지 않았습니다: {comp_mdm_id}")
            resolved_lines.append((int(comp_map["local_id"]), float(line.get("quantity", 0))))

        run(conn, "DELETE FROM bom WHERE parent_material_id=?", (parent_material_id,))
        for child_material_id, qty in resolved_lines:
            run(
                conn,
                "INSERT INTO bom (parent_material_id, child_material_id, qty) VALUES (?,?,?)",
                (parent_material_id, child_material_id, qty),
            )

        _mark_processed(conn, event_id, event_type, body)
        conn.commit()
        return {"applied": True, "parentMaterialId": parent_material_id, "lineCount": len(resolved_lines)}
    finally:
        conn.close()


@router.post("/wms-warehouse-synced")
def wms_warehouse_synced(
    body: dict = Body(...),
    x_internal_event_secret: str | None = Header(default=None),
):
    _verify_secret(x_internal_event_secret)
    event_id, event_type, data = _assert_envelope(body)
    wh_id = data.get("id")
    wh_code = data.get("warehouseCode")
    wh_name = data.get("warehouseName")
    if not wh_id or not wh_code or not wh_name:
        raise HTTPException(400, "warehouse payload 필수 필드(id, warehouseCode, warehouseName)가 누락되었습니다")

    status = data.get("status") or "ACTIVE"
    wh_type = "FG" if "FG" in str(wh_code).upper() else "RM"

    conn = get_conn()
    try:
        _ensure_sync_tables(conn)
        if _already_processed(conn, event_id):
            conn.commit()
            return {"applied": False, "reason": "DUPLICATE_EVENT"}

        existing = one(run(conn, "SELECT warehouse_id FROM warehouse WHERE code=?", (wh_code,)))
        if existing:
            local_wid = int(existing["warehouse_id"])
            run(
                conn,
                "UPDATE warehouse SET name=?, warehouse_type=? WHERE warehouse_id=?",
                (wh_name, wh_type, local_wid),
            )
        else:
            plant = one(run(conn, "SELECT plant_id FROM plant ORDER BY plant_id LIMIT 1"))
            plant_id = int(plant["plant_id"]) if plant else None
            local_wid = int(
                insert_returning(
                    conn,
                    "INSERT INTO warehouse (code, plant_id, name, warehouse_type) VALUES (?,?,?,?)",
                    (wh_code, plant_id, wh_name, wh_type),
                    "warehouse_id",
                )
            )

        _upsert_map(conn, "WAREHOUSE", str(wh_id), local_wid, str(wh_code), str(status))
        _mark_processed(conn, event_id, event_type, body)
        conn.commit()
        return {"applied": True, "warehouseId": local_wid, "warehouseCode": wh_code}
    finally:
        conn.close()

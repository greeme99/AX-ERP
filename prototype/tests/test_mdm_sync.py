# AX-ERP Prototype MDM 기준정보 동기화 라우터 단위 테스트(ADR-025 S-3).
import uuid

from fastapi.testclient import TestClient

from app.main import app
from app.mdm_sync import map_item_type

client = TestClient(app)


def test_map_item_type():
    assert map_item_type("PRODUCT") == "FG"
    assert map_item_type("SEMI_PRODUCT") == "SF"
    assert map_item_type("RAW_MATERIAL") == "RM"
    assert map_item_type("COMPONENT") == "RM"
    assert map_item_type("CONSUMABLE") == "RM"
    assert map_item_type(None) == "FG"


def test_mdm_item_partner_bom_sync_and_idempotency():
    run_tag = uuid.uuid4().hex[:8]
    parent_mdm_id = str(uuid.uuid4())
    child_mdm_id = str(uuid.uuid4())
    partner_mdm_id = str(uuid.uuid4())

    ev_parent = {
        "specversion": "1.0",
        "id": str(uuid.uuid4()),
        "source": "/domains/mdm",
        "type": "com.ax.mdm.item.created.v1",
        "time": "2026-12-06T00:00:00Z",
        "datacontenttype": "application/json",
        "data": {
            "id": parent_mdm_id,
            "itemCode": f"PRD-TEST-{run_tag}",
            "itemName": "동기화 테스트 완제품",
            "itemType": "PRODUCT",
            "baseUom": "EA",
            "status": "ACTIVE",
            "companyCode": "AX",
        },
    }
    r1 = client.post("/api/v1/internal/events/mdm-item-upserted", json=ev_parent)
    assert r1.status_code == 200
    assert r1.json()["applied"] is True

    # 동일 이벤트 재전송 시 멱등 무부작용 확인
    r2 = client.post("/api/v1/internal/events/mdm-item-upserted", json=ev_parent)
    assert r2.status_code == 200
    assert r2.json() == {"applied": False, "reason": "DUPLICATE_EVENT"}

    ev_child = {
        "specversion": "1.0",
        "id": str(uuid.uuid4()),
        "source": "/domains/mdm",
        "type": "com.ax.mdm.item.created.v1",
        "time": "2026-12-06T00:00:01Z",
        "datacontenttype": "application/json",
        "data": {
            "id": child_mdm_id,
            "itemCode": f"RM-TEST-{run_tag}",
            "itemName": "동기화 테스트 원자재",
            "itemType": "RAW_MATERIAL",
            "baseUom": "EA",
            "status": "ACTIVE",
            "companyCode": "AX",
        },
    }
    assert client.post("/api/v1/internal/events/mdm-item-upserted", json=ev_child).status_code == 200

    ev_bom = {
        "specversion": "1.0",
        "id": str(uuid.uuid4()),
        "source": "/domains/mdm",
        "type": "com.ax.mdm.bom.released.v1",
        "time": "2026-12-06T00:00:02Z",
        "datacontenttype": "application/json",
        "data": {
            "id": str(uuid.uuid4()),
            "parentItemId": parent_mdm_id,
            "bomType": "EBOM",
            "version": "1",
            "effectiveFrom": "2026-12-06",
            "lines": [
                {
                    "sequence": 1,
                    "componentItemId": child_mdm_id,
                    "quantity": "2.000000",
                    "scrapRate": "0.0000",
                }
            ],
        },
    }
    r_bom = client.post("/api/v1/internal/events/mdm-bom-released", json=ev_bom)
    assert r_bom.status_code == 200
    assert r_bom.json()["applied"] is True
    assert r_bom.json()["lineCount"] == 1

    ev_partner = {
        "specversion": "1.0",
        "id": str(uuid.uuid4()),
        "source": "/domains/mdm",
        "type": "com.ax.mdm.partner.created.v1",
        "time": "2026-12-06T00:00:03Z",
        "datacontenttype": "application/json",
        "data": {
            "id": partner_mdm_id,
            "partnerCode": f"CUST-TEST-{run_tag}",
            "partnerName": f"동기화 테스트 고객사 {run_tag}",
            "countryCode": "KR",
            "status": "ACTIVE",
            "companyCode": "AX",
            "roles": [
                {"role": "CUSTOMER", "paymentTerm": "NET30", "currency": "KRW", "isActive": True}
            ],
        },
    }
    r_partner = client.post("/api/v1/internal/events/mdm-partner-upserted", json=ev_partner)
    assert r_partner.status_code == 200
    assert r_partner.json()["applied"] is True
    assert "customerId" in r_partner.json()

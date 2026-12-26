#!/usr/bin/env python3
"""Self-contained Wave 1 O2C + Keycloak RS256 JWKS E2E test runner for ax-erp-api."""

import base64
import json
import os
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding, rsa

KID = "ax-erp-e2e-kid-1"
AUDIENCE = "ax-erp-api"
INTERNAL_SECRET = "e2e-internal-secret"
API_PORT = int(os.environ.get("E2E_API_PORT", "14020"))
DATABASE_URL = os.environ.get(
    "DATABASE_URL", "postgresql://erp_e2e:erp_e2e_password@127.0.0.1:15439/axedp_e2e"
)
PG_CONTAINER = os.environ.get("PG_CONTAINER", "ax-erp-wave1-e2e-pg")


def b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def int_to_b64url(n: int) -> str:
    length = (n.bit_length() + 7) // 8
    return b64url(n.to_bytes(length, "big"))


def sign_rs256_jwt(private_key, claims: dict, kid: str = KID) -> str:
    header = {"alg": "RS256", "typ": "JWT", "kid": kid}
    h_b64 = b64url(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    p_b64 = b64url(json.dumps(claims, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{h_b64}.{p_b64}".encode("ascii")
    sig = private_key.sign(signing_input, padding.PKCS1v15(), hashes.SHA256())
    return f"{h_b64}.{p_b64}.{b64url(sig)}"


def start_jwks_server(jwks_doc: dict):
    body = json.dumps(jwks_doc).encode("utf-8")

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.path.endswith("/protocol/openid-connect/certs"):
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            else:
                self.send_response(404)
                self.end_headers()

        def log_message(self, format, *args):
            pass

    server = HTTPServer(("127.0.0.1", 0), Handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, port


def http_json(method: str, url: str, payload=None, headers=None):
    hdrs = {"Accept": "application/json"}
    if headers:
        hdrs.update(headers)
    data = None
    if payload is not None:
        data = json.dumps(payload).encode("utf-8")
        hdrs["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=hdrs, method=method)
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            raw = resp.read().decode("utf-8")
            return resp.status, (json.loads(raw) if raw else None)
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8")
        try:
            body = json.loads(raw) if raw else None
        except json.JSONDecodeError:
            body = raw
        return e.code, body


def wait_for_health(base_url: str, timeout_s: float = 20.0):
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        try:
            code, body = http_json("GET", f"{base_url}/health")
            if code == 200 and isinstance(body, dict) and body.get("status") == "ok":
                return
        except Exception:
            pass
        time.sleep(0.25)
    raise RuntimeError("ax-erp-api /health did not become ready in time")


def psql_scalar(sql: str) -> str:
    cmd = [
        "docker",
        "exec",
        PG_CONTAINER,
        "psql",
        "-U",
        "erp_e2e",
        "-d",
        "axedp_e2e",
        "-t",
        "-A",
        "-c",
        sql,
    ]
    out = subprocess.check_output(cmd, text=True).strip()
    return out


def check(label: str, cond: bool, detail: str = ""):
    if not cond:
        raise AssertionError(f"FAIL: {label} ({detail})")
    print(f"PASS: {label}")


def main() -> int:
    services_dir = Path(__file__).resolve().parents[2]
    api_bin = os.environ.get("AX_ERP_API_BIN") or str(services_dir / "target" / "debug" / "ax-erp-api")
    if not Path(api_bin).exists():
        print(f"ERROR: ax-erp-api binary not found at {api_bin}. Build it first.", file=sys.stderr)
        return 1

    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    pub = private_key.public_key().public_numbers()
    jwks_doc = {
        "keys": [
            {
                "kty": "RSA",
                "use": "sig",
                "alg": "RS256",
                "kid": KID,
                "n": int_to_b64url(pub.n),
                "e": int_to_b64url(pub.e),
            }
        ]
    }
    jwks_server, jwks_port = start_jwks_server(jwks_doc)
    issuer = f"http://127.0.0.1:{jwks_port}/realms/ax-enterprise"

    now = datetime.now(timezone.utc)
    valid_jwt = sign_rs256_jwt(
        private_key,
        {
            "sub": "e2e-user-1",
            "iss": issuer,
            "aud": AUDIENCE,
            "exp": int((now + timedelta(hours=1)).timestamp()),
            "company_code": "AX01",
            "roles": ["erp:admin"],
            "preferred_username": "e2e-admin",
        },
    )
    bad_iss_jwt = sign_rs256_jwt(
        private_key,
        {
            "sub": "e2e-user-1",
            "iss": "http://wrong-issuer.local/realms/other",
            "aud": AUDIENCE,
            "exp": int((now + timedelta(hours=1)).timestamp()),
            "company_code": "AX01",
            "roles": ["erp:admin"],
        },
    )

    env = os.environ.copy()
    env.update(
        {
            "DATABASE_URL": DATABASE_URL,
            "PORT": str(API_PORT),
            "AUTH_REQUIRED": "true",
            "KEYCLOAK_ISSUER": issuer,
            "KEYCLOAK_AUDIENCE": AUDIENCE,
            "INTERNAL_EVENT_SECRET": INTERNAL_SECRET,
            "RUST_LOG": "ax_erp_api=warn",
        }
    )

    proc = subprocess.Popen([api_bin], env=env)
    base_url = f"http://127.0.0.1:{API_PORT}"
    auth_headers = {"Authorization": f"Bearer {valid_jwt}"}
    secret_headers = {"X-Internal-Event-Secret": INTERNAL_SECRET}

    try:
        wait_for_health(base_url)

        # 1. Public health
        code, body = http_json("GET", f"{base_url}/health")
        check("GET /health public", code == 200 and body == {"status": "ok"}, f"{code} {body}")

        # 2. Protected route rejects missing token
        code, _ = http_json("GET", f"{base_url}/customers")
        check("GET /customers rejects missing Bearer token (401)", code == 401, f"got {code}")

        # 3. Protected route rejects wrong issuer JWT
        code, _ = http_json("GET", f"{base_url}/customers", headers={"Authorization": f"Bearer {bad_iss_jwt}"})
        check("GET /customers rejects wrong-issuer RS256 JWT (401)", code == 401, f"got {code}")

        # 4. Internal event endpoint rejects invalid secret
        item_id = str(uuid.uuid4())
        item_event_id = str(uuid.uuid4())
        item_env = {
            "id": item_event_id,
            "type": "mdm.item.upserted",
            "source": "urn:ax:mdm",
            "time": now.isoformat(),
            "data": {
                "id": item_id,
                "itemCode": f"ITEM-{item_id[:8]}",
                "itemName": "Wave1 E2E Product",
                "itemType": "PRODUCT",
                "baseUom": "EA",
                "companyCode": "AX01",
            },
        }
        code, _ = http_json(
            "POST",
            f"{base_url}/internal/events/mdm-item-upserted",
            item_env,
            headers={"X-Internal-Event-Secret": "wrong"},
        )
        check("Internal MDM sync rejects bad secret (401)", code == 401, f"got {code}")

        # 5. MDM item upsert + idempotent replay
        code, body = http_json("POST", f"{base_url}/internal/events/mdm-item-upserted", item_env, secret_headers)
        check("MDM item upsert applied", code == 200 and body == {"applied": True}, f"{code} {body}")
        code, body = http_json("POST", f"{base_url}/internal/events/mdm-item-upserted", item_env, secret_headers)
        check("MDM item upsert replay ignored", code == 200 and body == {"applied": False}, f"{code} {body}")

        # 6. WMS warehouse sync
        wh_id = str(uuid.uuid4())
        wh_code = f"WH-{wh_id[:6].upper()}"
        wh_env = {
            "id": str(uuid.uuid4()),
            "type": "wms.warehouse.synced",
            "source": "urn:ax:wms",
            "time": now.isoformat(),
            "data": {
                "id": wh_id,
                "companyCode": "AX01",
                "warehouseCode": wh_code,
                "warehouseName": "E2E Main Warehouse",
            },
        }
        code, body = http_json("POST", f"{base_url}/internal/events/wms-warehouse-synced", wh_env, secret_headers)
        check("WMS warehouse sync applied", code == 200 and body == {"applied": True}, f"{code} {body}")

        # 7. Create customer (with valid Keycloak RS256 JWT)
        code, cust = http_json(
            "POST",
            f"{base_url}/customers",
            {"customerName": "Wave1 E2E Customer", "companyCode": "AX01", "currency": "KRW"},
            auth_headers,
        )
        check("POST /customers (RS256 JWT)", code == 201 and "id" in cust, f"{code} {cust}")

        # 8. Create Sales Order (10 EA @ 1000)
        code, so = http_json(
            "POST",
            f"{base_url}/sales-orders",
            {
                "customerId": cust["id"],
                "companyCode": "AX01",
                "currency": "KRW",
                "lines": [{"lineNo": 1, "itemId": item_id, "quantity": "10", "uom": "EA", "unitPrice": "1000"}],
            },
            auth_headers,
        )
        check("POST /sales-orders DRAFT", code == 201 and so["status"] == "DRAFT", f"{code} {so}")
        so_id = so["id"]

        # 9. Confirm Sales Order -> ShipmentInstruction + Outbox (2 events)
        code, confirmed = http_json(
            "POST",
            f"{base_url}/sales-orders/{so_id}/confirm",
            {"warehouseCode": wh_code},
            auth_headers,
        )
        check("POST /sales-orders/:id/confirm", code == 200 and confirmed["status"] == "CONFIRMED", f"{code} {confirmed}")

        si_line_id = psql_scalar(
            f"SELECT sil.id FROM erp.shipment_instruction_lines sil "
            f"JOIN erp.shipment_instructions si ON si.id = sil.shipment_instruction_id "
            f"WHERE si.sales_order_id = '{so_id}' LIMIT 1;"
        )
        check("ShipmentInstructionLine persisted", len(si_line_id) == 36, f"got '{si_line_id}'")

        # 10. WMS Goods Issue (10 EA) -> SO ISSUED, BillingDue created
        gi_event_id = str(uuid.uuid4())
        gi_env = {
            "id": gi_event_id,
            "type": "wms.goods-issue.completed",
            "source": "urn:ax:wms",
            "time": now.isoformat(),
            "data": {"refType": "SHIPMENT_INSTRUCTION", "refId": si_line_id, "quantity": "10"},
        }
        code, body = http_json("POST", f"{base_url}/internal/events/wms-goods-issue", gi_env)
        check("WMS goods-issue applied", code == 200 and body == {"applied": True}, f"{code} {body}")

        # 11. Replay identical WMS Goods Issue -> idempotent false
        code, body = http_json("POST", f"{base_url}/internal/events/wms-goods-issue", gi_env)
        check("WMS goods-issue replay ignored", code == 200 and body == {"applied": False}, f"{code} {body}")

        code, so_after = http_json("GET", f"{base_url}/sales-orders/{so_id}", headers=auth_headers)
        check("SalesOrder status is ISSUED", code == 200 and so_after["status"] == "ISSUED", f"{code} {so_after}")

        # 12. Issue Invoice -> totalAmount 10000, BillingDue BILLED, AR OPEN, RevenueRecognition 10000
        code, inv = http_json("POST", f"{base_url}/invoices", {"salesOrderId": so_id}, auth_headers)
        check(
            "POST /invoices totalAmount == 10000",
            code == 201 and Decimal(str(inv["totalAmount"])) == Decimal("10000"),
            f"{code} {inv}",
        )
        inv_id = inv["id"]

        due_check = psql_scalar(f"SELECT COUNT(*) || ':' || MIN(status) FROM erp.billing_dues WHERE sales_order_id = '{so_id}';")
        ar_check = psql_scalar(f"SELECT COUNT(*) || ':' || MIN(status) FROM erp.ar_entries WHERE invoice_id = '{inv_id}';")
        rev_check = psql_scalar(f"SELECT COUNT(*) || ':' || SUM(amount)::numeric(18,2) FROM erp.revenue_recognitions WHERE invoice_id = '{inv_id}';")
        outbox_count = psql_scalar("SELECT COUNT(*) FROM erp.outbox;")

        check("BillingDue count=1 BILLED", due_check == "1:BILLED", due_check)
        check("ArEntry count=1 OPEN", ar_check == "1:OPEN", ar_check)
        check("RevenueRecognition count=1 10000.00", rev_check == "1:10000.00", rev_check)
        check("Outbox contains 3 Wave 1 events", outbox_count == "3", outbox_count)

        # 13. Phase 2 Procurement/MM flow: Vendor -> PO -> Approve -> Partial GR -> Full GR
        code, vendor = http_json(
            "POST",
            f"{base_url}/vendors",
            {"vendorName": "E2E Supplier", "companyCode": "AX01", "currency": "KRW"},
            auth_headers,
        )
        check("POST /vendors (RS256 JWT)", code == 201 and "id" in vendor, f"{code} {vendor}")

        code, po = http_json(
            "POST",
            f"{base_url}/purchase-orders",
            {
                "vendorId": vendor["id"],
                "poType": "STANDARD",
                "companyCode": "AX01",
                "lines": [{"lineNo": 1, "itemId": item_id, "orderedQty": "10", "uom": "EA", "unitPrice": "500"}],
            },
            auth_headers,
        )
        check("POST /purchase-orders DRAFT", code == 201 and po["status"] == "DRAFT", f"{code} {po}")
        po_id = po["id"]
        po_line_id = po["lines"][0]["id"]

        code, approved = http_json("POST", f"{base_url}/purchase-orders/{po_id}/approve", {}, auth_headers)
        check("POST /purchase-orders/:id/approve", code == 200 and approved["status"] == "APPROVED", f"{code} {approved}")

        code, gr1 = http_json(
            "POST",
            f"{base_url}/purchase-orders/{po_id}/goods-receipts",
            {"warehouseCode": wh_code, "lines": [{"purchaseOrderLineId": po_line_id, "quantity": "4"}]},
            auth_headers,
        )
        check("Partial goods receipt (4/10)", code == 201 and "grNo" in gr1, f"{code} {gr1}")
        code, po_mid = http_json("GET", f"{base_url}/purchase-orders/{po_id}", headers=auth_headers)
        check("PO status is PARTIALLY_RECEIVED", code == 200 and po_mid["status"] == "PARTIALLY_RECEIVED", f"{code} {po_mid}")

        code, gr2 = http_json(
            "POST",
            f"{base_url}/purchase-orders/{po_id}/goods-receipts",
            {"warehouseCode": wh_code, "lines": [{"purchaseOrderLineId": po_line_id, "quantity": "6"}]},
            auth_headers,
        )
        check("Remaining goods receipt (10/10)", code == 201 and "grNo" in gr2, f"{code} {gr2}")
        code, po_done = http_json("GET", f"{base_url}/purchase-orders/{po_id}", headers=auth_headers)
        check("PO status is RECEIVED", code == 200 and po_done["status"] == "RECEIVED", f"{code} {po_done}")

        total_outbox = psql_scalar("SELECT COUNT(*) FROM erp.outbox;")
        check("Outbox contains 6 total events (Wave1 3 + MM 3)", total_outbox == "6", total_outbox)

        print("ALL WAVE 1 O2C + PHASE 2 MM E2E CHECKS PASSED")
        return 0
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
        jwks_server.shutdown()


if __name__ == "__main__":
    raise SystemExit(main())

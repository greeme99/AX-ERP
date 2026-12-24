"""Synthetic-only cross-repository fixture. Never point at an operating ERP instance."""
import os
import sys
from pathlib import Path
from urllib.parse import urlparse

db = urlparse(os.environ.get("DATABASE_URL", ""))
assert db.hostname == "127.0.0.1" and db.path == "/erp_e2e" and os.environ.get("P11_E2E") == "1"
root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
sys.path.insert(0, str(root / "tests"))

import httpx
from app.database import get_conn, insert_returning, run
from test_mes_completion_contract import event, PATH, KEY

with get_conn() as conn:
    material = insert_returning(conn,
        "INSERT INTO material(code,name,plant_id) VALUES ('ERP-P7-ITEM','Synthetic',1)", (), "material_id")
    ui_p9 = os.environ.get("P11_BROWSER_E2E") == "1"
    for order, steps in {
        "P9-OUTPUT":["ASSEMBLY","B"] if ui_p9 else ["B"], "P10-UI":["ASSEMBLY","ASSEMBLY"], "P11-PARTIAL":["A","B","B"],
        "P11-UI":["PACK","ASSEMBLY","ASSEMBLY"], "P11-RACE":["B","B"],
    }.items():
        oid = insert_returning(conn,
            "INSERT INTO production_order(external_no,material_id,plant_id,qty,status) VALUES (?,?,1,10,'IN_PROGRESS')",
            (order,material), "prod_order_id")
        for step in steps:
            run(conn,"INSERT INTO work_order(prod_order_id,routing_step) VALUES (?,?)",(oid,step))
    conn.commit()

fixtures = [("P10-UI","10","9","ASSEMBLY"),("P11-UI","6","5","ASSEMBLY")]
if os.environ.get("P11_BROWSER_E2E") == "1":
    fixtures.insert(0,("P9-OUTPUT","10","7","B"))
for order, planned, good, code in fixtures:
    response=httpx.post(trust_env=False,url="http://127.0.0.1:58000"+PATH,
        json=event(order,itemCode="ERP-P7-ITEM",lotNo=order+"-LOT",plannedQty=planned,goodQty=good,finalOperationCode=code,finalOperationSequence=2),headers=KEY)
    assert response.status_code==200,response.text

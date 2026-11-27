# 영업(SD)·구매(MM) 확장 API — ATP 가용재고, 고객 여신한도, 발주 한도 점검
from fastapi import APIRouter, Depends, HTTPException

from .auth import current_user
from .database import get_conn, one, rows_to_list, run

router = APIRouter(prefix="/api", tags=["sales-mm-ext"])

DEFAULT_CREDIT_LIMIT = 500_000_000
PO_APPROVAL_LIMIT = 100_000_000


@router.get("/sales/atp")
def get_sales_atp(user: dict = Depends(current_user)):
    conn = get_conn()
    try:
        materials = rows_to_list(
            run(conn, "SELECT material_id, code, name, material_type, uom FROM material ORDER BY material_id")
        )
        inv_rows = rows_to_list(
            run(conn, "SELECT material_id, COALESCE(SUM(qty), 0) AS on_hand FROM inventory GROUP BY material_id")
        )
        res_rows = rows_to_list(
            run(
                conn,
                """SELECT l.material_id, COALESCE(SUM(l.qty), 0) AS reserved
                   FROM sales_order_line l
                   JOIN sales_order o ON o.so_id = l.so_id
                   WHERE o.status NOT IN ('DELIVERED', 'INVOICED', 'CANCELLED')
                   GROUP BY l.material_id""",
            )
        )
        inv_map = {r["material_id"]: float(r["on_hand"]) for r in inv_rows}
        res_map = {r["material_id"]: float(r["reserved"]) for r in res_rows}
        result = []
        for m in materials:
            mid = m["material_id"]
            on_hand = inv_map.get(mid, 0.0)
            reserved = res_map.get(mid, 0.0)
            result.append({
                "material_id": mid,
                "code": m["code"],
                "name": m["name"],
                "material_type": m["material_type"],
                "uom": m["uom"],
                "on_hand": on_hand,
                "reserved": reserved,
                "atp": on_hand - reserved,
            })
        return result
    finally:
        conn.close()


@router.get("/sales/credit-status/{customer_id}")
def get_credit_status(customer_id: int, user: dict = Depends(current_user)):
    conn = get_conn()
    try:
        cust = one(run(conn, "SELECT customer_id, code, name FROM customer WHERE customer_id=?", (customer_id,)))
        if cust is None:
            raise HTTPException(404, "고객을 찾을 수 없음")
        ar_row = one(
            run(
                conn,
                "SELECT COALESCE(SUM(amount), 0) AS open_ar FROM sales_invoice WHERE customer_id=? AND status='OPEN'",
                (customer_id,),
            )
        )
        so_row = one(
            run(
                conn,
                """SELECT COALESCE(SUM(l.qty * l.price), 0) AS open_so
                   FROM sales_order o
                   JOIN sales_order_line l ON l.so_id = o.so_id
                   WHERE o.customer_id=? AND o.status NOT IN ('INVOICED', 'CANCELLED')""",
                (customer_id,),
            )
        )
        open_ar = float(ar_row["open_ar"] if ar_row else 0)
        open_so = float(so_row["open_so"] if so_row else 0)
        exposure = open_ar + open_so
        remaining = DEFAULT_CREDIT_LIMIT - exposure
        return {
            "customer_id": customer_id,
            "customer_name": cust["name"],
            "credit_limit": DEFAULT_CREDIT_LIMIT,
            "open_ar": open_ar,
            "open_so": open_so,
            "exposure": exposure,
            "remaining": remaining,
            "exceeded": remaining < 0,
        }
    finally:
        conn.close()


@router.get("/purchase-requisitions/{pr_id}")
def get_pr_detail(pr_id: int, user: dict = Depends(current_user)):
    conn = get_conn()
    try:
        pr = one(run(conn, "SELECT * FROM purchase_requisition WHERE pr_id=?", (pr_id,)))
        if pr is None:
            raise HTTPException(404, "PR을 찾을 수 없음")
        lines = rows_to_list(
            run(
                conn,
                "SELECT l.*, m.name AS material_name FROM pr_line l "
                "JOIN material m ON m.material_id = l.material_id WHERE l.pr_id=?",
                (pr_id,),
            )
        )
        return {**pr, "lines": lines}
    finally:
        conn.close()

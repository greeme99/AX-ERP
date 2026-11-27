"""AX-ERP 재무/관리회계(FI/CO) 확장 API — GL계정, AR/AP 수금·지급, 손익·재무상태, 제조원가, 결산마감."""
from fastapi import APIRouter, Body, Depends, HTTPException

from .auth import require_roles
from .database import get_conn, run, one, rows_to_list
from .helpers import post_accounting, write_audit_log

router = APIRouter(prefix="/api/accounting", tags=["finance-ext"])

DEFAULT_CLOSING_STEPS = [
    ("2026-11", 1, "수불마감 및 재고 이동 이력 확정", "자재/재고", "DONE", "이물류"),
    ("2026-11", 2, "고정자산 당월 감가상각비 전표 계상", "고정자산", "DONE", "김자산"),
    ("2026-11", 3, "외화 채권/채무 기말 환율 평가", "외화/금융", "IN_PROGRESS", "박자금"),
    ("2026-11", 4, "제조간접비 실제원가 정산 및 차이 배부", "손익/전표", "OPEN", "최원가"),
    ("2026-11", 5, "손익 계정 마감 및 당기순손익 이월", "손익/전표", "OPEN", "정회계"),
]


def _ensure_closing_table(conn) -> None:
    run(
        conn,
        """CREATE TABLE IF NOT EXISTS fi_closing_step (
            step_id INTEGER PRIMARY KEY AUTOINCREMENT,
            period TEXT NOT NULL,
            step_no INTEGER NOT NULL,
            step_name TEXT NOT NULL,
            category TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'OPEN',
            handled_by TEXT NOT NULL DEFAULT '관리자',
            completed_at TEXT
        )""",
    )
    cnt = one(run(conn, "SELECT COUNT(*) AS cnt FROM fi_closing_step"))
    if cnt and cnt["cnt"] == 0:
        for period, step_no, name, cat, st, handler in DEFAULT_CLOSING_STEPS:
            run(
                conn,
                "INSERT INTO fi_closing_step (period, step_no, step_name, category, status, handled_by) VALUES (?,?,?,?,?,?)",
                (period, step_no, name, cat, st, handler),
            )


@router.get("/gl-accounts")
def list_gl_accounts(user: dict = Depends(require_roles("관리자"))):
    conn = get_conn()
    try:
        return rows_to_list(run(conn, "SELECT * FROM gl_account ORDER BY code"))
    finally:
        conn.close()


@router.get("/ar-ap")
def list_ar_ap(user: dict = Depends(require_roles("관리자"))):
    conn = get_conn()
    try:
        ar_rows = rows_to_list(
            run(
                conn,
                """SELECT a.invoice_id AS ar_id, a.so_id, a.customer_id, a.amount, a.status, a.invoice_date, c.name AS customer_name
                   FROM sales_invoice a LEFT JOIN customer c ON c.customer_id = a.customer_id
                   ORDER BY a.invoice_id DESC""",
            )
        )
        ap_rows = rows_to_list(
            run(
                conn,
                """SELECT p.*, v.name AS vendor_name
                   FROM ap_invoice p LEFT JOIN vendor v ON v.vendor_id = p.vendor_id
                   ORDER BY p.ap_id DESC""",
            )
        )
        return {"ar": ar_rows, "ap": ap_rows}
    finally:
        conn.close()


@router.post("/ar/{ar_id}/collect")
def collect_ar(ar_id: int, user: dict = Depends(require_roles("관리자"))):
    conn = get_conn()
    try:
        row = one(run(conn, "SELECT * FROM sales_invoice WHERE invoice_id=?", (ar_id,)))
        if not row:
            raise HTTPException(404, "매출채권(AR)을 찾을 수 없습니다")
        if row["status"] == "PAID":
            raise HTTPException(400, "이미 수금 완료된 채권입니다")
        run(conn, "UPDATE sales_invoice SET status='PAID' WHERE invoice_id=?", (ar_id,))
        amt = float(row["amount"] or 0)
        if amt > 0:
            post_accounting(conn, "AR_COLLECT", f"AR#{ar_id} 수금 처리", [("1010", amt, 0), ("1120", 0, amt)])
        write_audit_log(conn, user["user_id"], "AR_COLLECT", "sales_invoice", ar_id, f"amount={amt}")
        conn.commit()
        return {"ar_id": ar_id, "status": "PAID", "amount": amt}
    finally:
        conn.close()


@router.post("/ap/{ap_id}/pay")
def pay_ap(ap_id: int, user: dict = Depends(require_roles("관리자"))):
    conn = get_conn()
    try:
        row = one(run(conn, "SELECT * FROM ap_invoice WHERE ap_id=?", (ap_id,)))
        if not row:
            raise HTTPException(404, "매입채무(AP)를 찾을 수 없습니다")
        if row["status"] == "PAID":
            raise HTTPException(400, "이미 지급 완료된 채무입니다")
        run(conn, "UPDATE ap_invoice SET status='PAID' WHERE ap_id=?", (ap_id,))
        amt = float(row["amount"] or 0)
        if amt > 0:
            post_accounting(conn, "AP_PAY", f"AP#{ap_id} 지급 처리", [("2010", amt, 0), ("1010", 0, amt)])
        write_audit_log(conn, user["user_id"], "AP_PAY", "ap_invoice", ap_id, f"amount={amt}")
        conn.commit()
        return {"ap_id": ap_id, "status": "PAID", "amount": amt}
    finally:
        conn.close()


@router.get("/statements")
def get_financial_statements(user: dict = Depends(require_roles("관리자"))):
    conn = get_conn()
    try:
        ar_open = one(run(conn, "SELECT COALESCE(SUM(amount),0) AS s FROM sales_invoice WHERE status != 'PAID'"))["s"]
        ar_paid = one(run(conn, "SELECT COALESCE(SUM(amount),0) AS s FROM sales_invoice WHERE status = 'PAID'"))["s"]
        ap_open = one(run(conn, "SELECT COALESCE(SUM(amount),0) AS s FROM ap_invoice WHERE status != 'PAID'"))["s"]
        ap_paid = one(run(conn, "SELECT COALESCE(SUM(amount),0) AS s FROM ap_invoice WHERE status = 'PAID'"))["s"]
        so_rev = one(run(conn, "SELECT COALESCE(SUM(qty * price),0) AS s FROM sales_order_line"))["s"]
        po_cost = one(run(conn, "SELECT COALESCE(SUM(qty * price),0) AS s FROM po_line"))["s"]
        summary = one(run(conn, "SELECT * FROM finance_summary_monthly ORDER BY period DESC LIMIT 1"))

        revenue = float(so_rev or 0) or float((summary or {}).get("revenue") or 0)
        cogs = float(po_cost or 0) or float((summary or {}).get("cogs") or 0)
        gross_profit = revenue - cogs
        opex = float((summary or {}).get("opex") or round(revenue * 0.12))
        operating_profit = gross_profit - opex
        op_margin = round((operating_profit / revenue) * 100, 1) if revenue > 0 else 0.0

        cash = 500_000_000 + float(ar_paid or 0) - float(ap_paid or 0)
        assets = cash + float(ar_open or 0)
        liabilities = float(ap_open or 0)
        equity = assets - liabilities

        return {
            "pl": [
                {"label": "매출액", "value": revenue, "highlight": False},
                {"label": "(-) 매출원가", "value": -cogs, "highlight": False},
                {"label": "매출총이익", "value": gross_profit, "highlight": False},
                {"label": "(-) 판매관리비", "value": -opex, "highlight": False},
                {"label": "영업이익", "value": operating_profit, "highlight": True},
            ],
            "bs": [
                {"label": "현금성자산", "value": cash, "highlight": False},
                {"label": "매출채권(미수)", "value": float(ar_open or 0), "highlight": False},
                {"label": "자산 합계", "value": assets, "highlight": False},
                {"label": "매입채무(미지급)", "value": liabilities, "highlight": False},
                {"label": "자본(순자산)", "value": equity, "highlight": True},
            ],
            "operating_margin_pct": op_margin,
        }
    finally:
        conn.close()


@router.get("/mfg-cost")
def get_manufacturing_cost(user: dict = Depends(require_roles("관리자"))):
    conn = get_conn()
    try:
        mats = rows_to_list(
            run(conn, "SELECT material_id, code, name, material_type FROM material WHERE material_type IN ('FG','SF') ORDER BY code")
        )
        results = []
        for m in mats:
            mid = m["material_id"]
            bom_row = one(
                run(
                    conn,
                    """SELECT COALESCE(SUM(b.qty * 15000), 0) AS mat_cost
                       FROM bom b WHERE b.parent_material_id = ?""",
                    (mid,),
                )
            )
            mat_cost = float((bom_row or {}).get("mat_cost") or 0) or 45000.0
            labor = round(mat_cost * 0.25)
            overhead = round((mat_cost + labor) * 0.15)
            std_cost = mat_cost + labor + overhead

            wo_stat = one(
                run(
                    conn,
                    """SELECT COALESCE(SUM(r.qty_good), 0) AS good_qty,
                              COALESCE(SUM(r.qty_defect), 0) AS defect_qty
                       FROM production_result r
                       JOIN work_order w ON w.work_order_id = r.work_order_id
                       JOIN production_order o ON o.prod_order_id = w.prod_order_id
                       WHERE o.material_id = ?""",
                    (mid,),
                )
            )
            good = float((wo_stat or {}).get("good_qty") or 0)
            defect = float((wo_stat or {}).get("defect_qty") or 0)
            actual_cost = round(std_cost * ((good + defect) / good)) if good > 0 else None
            variance = round(actual_cost - std_cost) if actual_cost is not None else None
            results.append(
                {
                    "material_id": mid,
                    "code": m["code"],
                    "name": m["name"],
                    "material_type": m["material_type"],
                    "material_cost": round(mat_cost),
                    "labor_cost": labor,
                    "overhead_cost": overhead,
                    "std_cost": round(std_cost),
                    "actual_cost": actual_cost,
                    "variance": variance,
                }
            )
        return results
    finally:
        conn.close()


@router.get("/closing")
def list_closing_steps(period: str = "2026-11", user: dict = Depends(require_roles("관리자"))):
    conn = get_conn()
    try:
        _ensure_closing_table(conn)
        conn.commit()
        return rows_to_list(run(conn, "SELECT * FROM fi_closing_step WHERE period=? ORDER BY step_no", (period,)))
    finally:
        conn.close()


@router.post("/closing/{step_id}/toggle")
def toggle_closing_step(step_id: int, body: dict = Body(default={}), user: dict = Depends(require_roles("관리자"))):
    conn = get_conn()
    try:
        _ensure_closing_table(conn)
        row = one(run(conn, "SELECT * FROM fi_closing_step WHERE step_id=?", (step_id,)))
        if not row:
            raise HTTPException(404, "결산 단계를 찾을 수 없습니다")
        next_status = "OPEN" if row["status"] == "DONE" else "DONE"
        run(
            conn,
            "UPDATE fi_closing_step SET status=?, completed_at=CASE WHEN ?='DONE' THEN datetime('now') ELSE NULL END WHERE step_id=?",
            (next_status, next_status, step_id),
        )
        conn.commit()
        return one(run(conn, "SELECT * FROM fi_closing_step WHERE step_id=?", (step_id,)))
    finally:
        conn.close()

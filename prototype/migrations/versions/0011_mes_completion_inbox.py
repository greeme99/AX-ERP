"""Durable, non-posting MES completion inbox. Existing ERP data remains unchanged."""
from alembic import op

revision = "0011"
down_revision = "0010"
branch_labels = None
depends_on = None

def upgrade():
    op.execute("""
        CREATE TABLE mes_completion_inbox (
          event_id TEXT PRIMARY KEY,
          mes_work_order_id TEXT NOT NULL UNIQUE,
          erp_order_no TEXT NOT NULL,
          payload_json TEXT NOT NULL,
          review_status TEXT NOT NULL,
          received_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
    """)

def downgrade():
    # Do not automatically drop received operational evidence.
    raise RuntimeError("Export/reconcile MES completion evidence before manual rollback")

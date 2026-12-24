"""Append-only reconciliation decisions, independent of MES receipts."""
from alembic import op

revision = "0012"
down_revision = "0011"
branch_labels = depends_on = None


def upgrade():
    op.execute("""
        CREATE TABLE mes_review (
            event_id TEXT NOT NULL REFERENCES mes_completion_inbox(event_id),
            revision INTEGER NOT NULL CHECK (revision > 0),
            state TEXT NOT NULL CHECK (state IN ('SUBMITTED','REJECTED','APPROVED')),
            actor INTEGER NOT NULL REFERENCES app_user(user_id),
            reason TEXT NOT NULL,
            mapping TEXT NOT NULL,
            work_order_id INTEGER NOT NULL REFERENCES work_order(work_order_id),
            lot_no TEXT NOT NULL,
            recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY(event_id, revision)
        )
    """)


def downgrade():
    raise RuntimeError("Archive review history before manual rollback")

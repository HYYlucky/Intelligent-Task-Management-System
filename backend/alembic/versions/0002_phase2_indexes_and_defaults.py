"""Phase 2 indexes and defaults

Revision ID: 0002_phase2_indexes_and_defaults
Revises: 0001_initial_schema
Create Date: 2026-04-18
"""

from __future__ import annotations

from alembic import op
import sqlalchemy as sa

revision = "0002_phase2_indexes_and_defaults"
down_revision = "0001_initial_schema"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.alter_column("tasks", "status", server_default="pending")
    op.alter_column("tasks", "priority", server_default="medium")
    op.alter_column("subtasks", "status", server_default="pending")

    op.create_index("ix_tasks_status", "tasks", ["status"], unique=False)
    op.create_index("ix_tasks_priority", "tasks", ["priority"], unique=False)
    op.create_index("ix_tasks_created_at", "tasks", ["created_at"], unique=False)
    op.create_index("ix_tasks_updated_at", "tasks", ["updated_at"], unique=False)
    op.create_index("ix_tasks_title", "tasks", ["title"], unique=False)

    op.create_index("ix_task_tags_tag_id", "task_tags", ["tag_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_task_tags_tag_id", table_name="task_tags")

    op.drop_index("ix_tasks_title", table_name="tasks")
    op.drop_index("ix_tasks_updated_at", table_name="tasks")
    op.drop_index("ix_tasks_created_at", table_name="tasks")
    op.drop_index("ix_tasks_priority", table_name="tasks")
    op.drop_index("ix_tasks_status", table_name="tasks")

    op.alter_column("subtasks", "status", server_default=sa.text("'todo'"))
    op.alter_column("tasks", "priority", server_default=sa.text("'normal'"))
    op.alter_column("tasks", "status", server_default=sa.text("'todo'"))


"""Add individual seat inventory and booking assignments.

Revision ID: 20261212_03
Revises: 20261212_02
Create Date: 2026-12-12 19:20:00
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "20261212_03"
down_revision: Union[str, None] = "20261212_02"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "events",
        sa.Column(
            "booking_mode",
            sa.Enum(
                "legacy_aggregate",
                "assigned_seats",
                name="event_booking_mode",
                native_enum=False,
                create_constraint=False,
                length=16,
            ),
            server_default=sa.text("'legacy_aggregate'"),
            nullable=False,
        ),
    )
    op.create_check_constraint(
        "ck_events_booking_mode",
        "events",
        "booking_mode IN ('legacy_aggregate', 'assigned_seats')",
    )
    op.create_table(
        "seats",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("event_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("row_label", sa.String(length=16), nullable=False),
        sa.Column("seat_number", sa.Integer(), nullable=False),
        sa.Column("retired_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "seat_number > 0",
            name="ck_seats_number_positive",
        ),
        sa.CheckConstraint(
            "length(trim(row_label)) > 0",
            name="ck_seats_row_label_nonempty",
        ),
        sa.ForeignKeyConstraint(
            ["event_id"],
            ["events.id"],
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "event_id",
            "row_label",
            "seat_number",
            name="uq_seats_event_row_number",
        ),
    )
    op.create_table(
        "booking_seats",
        sa.Column("booking_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("seat_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column(
            "assigned_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("released_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "released_at IS NULL OR released_at >= assigned_at",
            name="ck_booking_seats_release_after_assignment",
        ),
        sa.ForeignKeyConstraint(
            ["booking_id"],
            ["bookings.id"],
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["seat_id"],
            ["seats.id"],
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("booking_id", "seat_id"),
    )
    op.create_index(
        "uq_booking_seats_active_seat",
        "booking_seats",
        ["seat_id"],
        unique=True,
        postgresql_where=sa.text("released_at IS NULL"),
    )


def downgrade() -> None:
    op.drop_index("uq_booking_seats_active_seat", table_name="booking_seats")
    op.drop_table("booking_seats")
    op.drop_table("seats")
    op.drop_constraint("ck_events_booking_mode", "events", type_="check")
    op.drop_column("events", "booking_mode")

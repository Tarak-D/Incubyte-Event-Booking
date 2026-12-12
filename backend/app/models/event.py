from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from enum import Enum
from uuid import UUID, uuid4

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    Enum as SqlEnum,
    Integer,
    Numeric,
    String,
    UniqueConstraint,
    Uuid,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship, validates

from app.core.identity import normalize_event_code
from app.db.base import Base


class EventBookingMode(str, Enum):
    LEGACY_AGGREGATE = "legacy_aggregate"
    ASSIGNED_SEATS = "assigned_seats"


class Event(Base):
    __tablename__ = "events"
    __table_args__ = (
        UniqueConstraint("event_code", name="uq_events_event_code"),
        CheckConstraint("ticket_price > 0", name="ck_events_ticket_price_positive"),
        CheckConstraint("available_seats >= 0", name="ck_events_seats_nonnegative"),
        CheckConstraint(
            "booking_mode IN ('legacy_aggregate', 'assigned_seats')",
            name="ck_events_booking_mode",
        ),
    )

    id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid4)
    event_code: Mapped[str] = mapped_column(String(50), nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    venue: Mapped[str] = mapped_column(String(200), nullable=False)
    category: Mapped[str] = mapped_column(String(80), nullable=False)
    event_datetime: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ticket_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    available_seats: Mapped[int] = mapped_column(Integer, nullable=False)
    booking_mode: Mapped[EventBookingMode] = mapped_column(
        SqlEnum(
            EventBookingMode,
            name="event_booking_mode",
            native_enum=False,
            create_constraint=False,
            values_callable=lambda enum_type: [member.value for member in enum_type],
        ),
        nullable=False,
        default=EventBookingMode.LEGACY_AGGREGATE,
        server_default=text("'legacy_aggregate'"),
    )
    seats: Mapped[list[Seat]] = relationship(back_populates="event")

    @validates("event_code")
    def normalize_code(self, _: str, value: str) -> str:
        return normalize_event_code(value)

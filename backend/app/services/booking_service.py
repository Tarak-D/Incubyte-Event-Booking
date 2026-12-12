from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import ApiError
from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.models.user import User


def create_booking(
    session: Session,
    event_id: UUID,
    user: User,
    tickets: int,
) -> Booking:
    event = session.scalar(
        select(Event).where(Event.id == event_id).with_for_update()
    )
    if event is None:
        raise ApiError(404, "EVENT_NOT_FOUND", "Event not found.")
    if event.event_datetime <= datetime.now(timezone.utc):
        raise ApiError(
            409,
            "EVENT_ALREADY_STARTED",
            "Tickets cannot be booked after the event has started.",
        )
    if tickets > event.available_seats:
        raise ApiError(
            409,
            "INSUFFICIENT_SEATS",
            "The requested ticket quantity exceeds available seats.",
        )
    total_price = event.ticket_price * tickets
    if total_price > Decimal("9999999999.99"):
        raise ApiError(
            409,
            "BOOKING_TOTAL_LIMIT",
            "The booking total exceeds the supported amount.",
        )

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=tickets,
        total_price=total_price,
        status=BookingStatus.CONFIRMED,
        event=event,
    )
    event.available_seats -= tickets
    session.add(booking)
    session.flush()
    return booking


def list_user_bookings(session: Session, user_id: UUID) -> list[Booking]:
    return list(
        session.scalars(
            select(Booking)
            .where(Booking.user_id == user_id)
            .order_by(Booking.booked_at.desc(), Booking.id)
        )
    )


def cancel_booking(
    session: Session,
    booking_id: UUID,
    user: User,
) -> tuple[Booking, int]:
    booking = session.scalar(
        select(Booking)
        .where(Booking.id == booking_id)
        .with_for_update(of=Booking)
    )
    if booking is None:
        raise ApiError(404, "BOOKING_NOT_FOUND", "Booking not found.")
    if booking.user_id != user.id:
        raise ApiError(
            403,
            "BOOKING_NOT_OWNED",
            "Only the booking owner can cancel this booking.",
        )
    if booking.status == BookingStatus.CANCELLED:
        raise ApiError(
            409,
            "BOOKING_ALREADY_CANCELLED",
            "This booking has already been cancelled.",
        )

    event = session.scalar(
        select(Event).where(Event.id == booking.event_id).with_for_update()
    )
    if event is None:
        raise ApiError(404, "EVENT_NOT_FOUND", "Event not found.")
    if event.event_datetime <= datetime.now(timezone.utc):
        raise ApiError(
            409,
            "EVENT_ALREADY_STARTED",
            "A booking cannot be cancelled after the event has started.",
        )

    event.available_seats += booking.tickets
    booking.status = BookingStatus.CANCELLED
    session.flush()
    return booking, event.available_seats

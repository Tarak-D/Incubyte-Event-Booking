from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID

from sqlalchemy import String, cast, func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, lazyload, selectinload

from app.core.exceptions import ApiError
from app.models.booking import Booking, BookingStatus
from app.models.booking_seat import BookingSeat
from app.models.event import Event, EventBookingMode
from app.models.seat import Seat
from app.models.user import User
from app.services.seat_service import count_available_seats


def create_booking(
    session: Session,
    event_id: UUID,
    user: User,
    tickets: int | None,
    seat_ids: list[UUID] | None = None,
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
    assignments: list[BookingSeat] = []
    if event.booking_mode == EventBookingMode.LEGACY_AGGREGATE:
        if tickets is None or seat_ids is not None:
            raise ApiError(
                409,
                "TICKET_QUANTITY_REQUIRED",
                "Provide a ticket quantity for this event.",
            )
        booking_quantity = tickets
        if booking_quantity > event.available_seats:
            raise ApiError(
                409,
                "INSUFFICIENT_SEATS",
                "The requested ticket quantity exceeds available seats.",
            )
    else:
        if tickets is not None or not seat_ids:
            raise ApiError(
                409,
                "SEAT_SELECTION_REQUIRED",
                "Select individual seats before booking this event.",
            )
        if len(seat_ids) != len(set(seat_ids)):
            raise ApiError(
                422,
                "DUPLICATE_SEAT_SELECTION",
                "A seat can only be selected once.",
            )
        selected_seats = list(
            session.scalars(
                select(Seat)
                .where(
                    Seat.event_id == event_id,
                    Seat.id.in_(seat_ids),
                    Seat.retired_at.is_(None),
                )
                .order_by(Seat.id)
                .with_for_update()
            )
        )
        if len(selected_seats) != len(seat_ids):
            raise ApiError(
                409,
                "SEAT_UNAVAILABLE",
                "One or more selected seats are booked, retired, or not part of this event.",
            )
        active_seat_ids = set(
            session.scalars(
                select(BookingSeat.seat_id).where(
                    BookingSeat.seat_id.in_(seat_ids),
                    BookingSeat.released_at.is_(None),
                )
            )
        )
        if active_seat_ids:
            raise ApiError(
                409,
                "SEAT_UNAVAILABLE",
                "One or more selected seats are no longer available.",
            )
        booking_quantity = len(selected_seats)
        if event.available_seats < booking_quantity:
            raise ApiError(
                409,
                "SEAT_UNAVAILABLE",
                "The selected seats are no longer available.",
            )
        assignments = [BookingSeat(seat=seat) for seat in selected_seats]

    if event.booking_mode == EventBookingMode.ASSIGNED_SEATS:
        booking_quantity = len(assignments)
    if booking_quantity < 1:
        raise ApiError(
            422,
            "INVALID_TICKET_QUANTITY",
            "The booking must include at least one ticket or seat.",
        )
    total_price = event.ticket_price * booking_quantity
    if total_price > Decimal("9999999999.99"):
        raise ApiError(
            409,
            "BOOKING_TOTAL_LIMIT",
            "The booking total exceeds the supported amount.",
        )

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=booking_quantity,
        total_price=total_price,
        status=BookingStatus.CONFIRMED,
        event=event,
    )
    booking.seat_assignments.extend(assignments)
    event.available_seats -= booking_quantity
    session.add(booking)
    session.flush()
    return booking


def ensure_booking_integrity_error(error: IntegrityError) -> None:
    original_error = getattr(error, "orig", None)
    diagnostic = getattr(original_error, "diag", None)
    if getattr(diagnostic, "constraint_name", None) == "uq_booking_seats_active_seat":
        raise ApiError(
            409,
            "SEAT_UNAVAILABLE",
            "One or more selected seats are no longer available.",
        ) from error
    raise error


def list_user_bookings(session: Session, user_id: UUID) -> list[Booking]:
    return list(
        session.scalars(
            select(Booking)
            .where(Booking.user_id == user_id)
            .options(
                selectinload(Booking.seat_assignments).selectinload(BookingSeat.seat)
            )
            .order_by(Booking.booked_at.desc(), Booking.id)
        )
    )


def list_admin_bookings(
    session: Session,
    status: BookingStatus | None,
    search: str | None,
    limit: int,
    offset: int,
) -> tuple[list[tuple[Booking, str, str, Event]], int]:
    filters = []
    if status is not None:
        filters.append(Booking.status == status)
    if search:
        pattern = f"%{search.strip()}%"
        filters.append(
            or_(
                cast(Booking.id, String).ilike(pattern),
                User.name.ilike(pattern),
                User.email.ilike(pattern),
                Event.event_code.ilike(pattern),
                Event.name.ilike(pattern),
            )
        )

    booking_joins = (
        select(Booking, User.name, User.email, Event)
        .options(lazyload(Booking.event))
        .join(User, Booking.user_id == User.id)
        .join(Event, Booking.event_id == Event.id)
        .where(*filters)
    )
    total = session.scalar(
        select(func.count(Booking.id))
        .select_from(Booking)
        .join(User, Booking.user_id == User.id)
        .join(Event, Booking.event_id == Event.id)
        .where(*filters)
    )
    rows = session.execute(
        booking_joins
        .order_by(Booking.booked_at.desc(), Booking.id)
        .offset(offset)
        .limit(limit)
    ).all()
    return [
        (booking, customer_name, customer_email, event)
        for booking, customer_name, customer_email, event in rows
    ], int(total or 0)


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

    if event.booking_mode == EventBookingMode.ASSIGNED_SEATS:
        assignments = list(
            session.scalars(
                select(BookingSeat)
                .where(BookingSeat.booking_id == booking.id)
                .with_for_update()
            )
        )
        active_assignments = [
            assignment
            for assignment in assignments
            if assignment.released_at is None
        ]
        if len(active_assignments) != booking.tickets:
            raise ApiError(
                409,
                "BOOKING_SEAT_ASSIGNMENTS_MISMATCH",
                "The booking's seat assignments are inconsistent; it cannot be cancelled safely.",
            )
        now = datetime.now(timezone.utc)
        for assignment in active_assignments:
            assignment.released_at = max(now, assignment.assigned_at)
        booking.status = BookingStatus.CANCELLED
        session.flush()
        event.available_seats = count_available_seats(session, event.id)
    else:
        event.available_seats += booking.tickets
        booking.status = BookingStatus.CANCELLED
    session.flush()
    return booking, event.available_seats

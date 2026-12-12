from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import and_, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import ApiError
from app.models.booking import Booking, BookingStatus
from app.models.booking_seat import BookingSeat
from app.models.event import Event, EventBookingMode
from app.models.seat import Seat
from app.schemas.events import SeatLayoutEntry, SeatStatus
from app.services.event_service import get_event_for_update


def derive_seat_status(seat: Seat, has_active_assignment: bool) -> SeatStatus:
    if seat.retired_at is not None:
        return SeatStatus.RETIRED
    if has_active_assignment:
        return SeatStatus.BOOKED
    return SeatStatus.AVAILABLE


def ensure_seat_identity_error(error: IntegrityError) -> None:
    original_error = getattr(error, "orig", None)
    diagnostic = getattr(original_error, "diag", None)
    if getattr(diagnostic, "constraint_name", None) == "uq_seats_event_row_number":
        raise ApiError(
            409,
            "DUPLICATE_SEAT",
            "A seat with this row label and number already exists for the event.",
        ) from error
    raise error


def count_available_seats(session: Session, event_id: UUID) -> int:
    available = session.scalar(
        select(func.count(Seat.id))
        .outerjoin(
            BookingSeat,
            and_(
                BookingSeat.seat_id == Seat.id,
                BookingSeat.released_at.is_(None),
            ),
        )
        .where(
            Seat.event_id == event_id,
            Seat.retired_at.is_(None),
            BookingSeat.seat_id.is_(None),
        )
    )
    return int(available or 0)


def get_event_seat_layout(
    session: Session,
    event_id: UUID,
) -> tuple[Event, list[tuple[Seat, SeatStatus]]]:
    event = session.get(Event, event_id)
    if event is None:
        raise ApiError(404, "EVENT_NOT_FOUND", "Event not found.")

    rows = session.execute(
        select(Seat, BookingSeat.seat_id)
        .outerjoin(
            BookingSeat,
            and_(
                BookingSeat.seat_id == Seat.id,
                BookingSeat.released_at.is_(None),
            ),
        )
        .where(Seat.event_id == event_id)
        .order_by(Seat.row_label, Seat.seat_number, Seat.id)
    ).all()
    seats = [
        (seat, derive_seat_status(seat, active_seat_id is not None))
        for seat, active_seat_id in rows
    ]
    return event, seats


def configure_event_seats(
    session: Session,
    event_id: UUID,
    layout: list[SeatLayoutEntry],
) -> Event:
    seat_keys = [(seat.row_label, seat.seat_number) for seat in layout]
    if not seat_keys or len(seat_keys) != len(set(seat_keys)):
        raise ApiError(
            422,
            "INVALID_SEAT_LAYOUT",
            "The layout must contain unique row and seat-number combinations.",
        )

    event = get_event_for_update(session, event_id)
    if event.booking_mode == EventBookingMode.LEGACY_AGGREGATE:
        active_legacy_booking = session.scalar(
            select(Booking.id)
            .where(
                Booking.event_id == event_id,
                Booking.status == BookingStatus.CONFIRMED,
            )
            .limit(1)
        )
        if active_legacy_booking is not None:
            raise ApiError(
                409,
                "ACTIVE_LEGACY_BOOKINGS",
                "Seat mode cannot be enabled while confirmed legacy bookings exist.",
            )

    existing_seats = list(
        session.scalars(
            select(Seat)
            .where(Seat.event_id == event_id)
            .order_by(Seat.row_label, Seat.seat_number)
            .with_for_update()
        )
    )
    existing_by_key = {
        (seat.row_label, seat.seat_number): seat for seat in existing_seats
    }
    existing_ids = [seat.id for seat in existing_seats]
    history_seat_ids: set[UUID] = set()
    active_seat_ids: set[UUID] = set()
    if existing_ids:
        assignments = session.execute(
            select(BookingSeat.seat_id, BookingSeat.released_at).where(
                BookingSeat.seat_id.in_(existing_ids)
            )
        ).all()
        for seat_id, released_at in assignments:
            history_seat_ids.add(seat_id)
            if released_at is None:
                active_seat_ids.add(seat_id)

    requested_keys = set(seat_keys)
    if any(
        key in requested_keys and seat.retired_at is not None
        for key, seat in existing_by_key.items()
    ):
        raise ApiError(
            409,
            "SEAT_RETIRED",
            "A retired seat cannot be reactivated.",
        )
    removed_seats = [
        seat
        for key, seat in existing_by_key.items()
        if key not in requested_keys
    ]
    if any(seat.id in active_seat_ids for seat in removed_seats):
        raise ApiError(
            409,
            "SEAT_CURRENTLY_BOOKED",
            "A currently booked seat cannot be removed from the layout.",
        )

    now = datetime.now(timezone.utc)
    for seat in existing_seats:
        key = (seat.row_label, seat.seat_number)
        if key not in requested_keys:
            if seat.id in history_seat_ids:
                seat.retired_at = now
            else:
                session.delete(seat)

    for entry in layout:
        if (entry.row_label, entry.seat_number) not in existing_by_key:
            session.add(
                Seat(
                    event_id=event_id,
                    row_label=entry.row_label,
                    seat_number=entry.seat_number,
                )
            )

    event.booking_mode = EventBookingMode.ASSIGNED_SEATS
    session.flush()
    event.available_seats = count_available_seats(session, event_id)
    session.flush()
    return event


def remove_event_seat(
    session: Session,
    event_id: UUID,
    seat_id: UUID,
) -> tuple[UUID, bool, int]:
    event = get_event_for_update(session, event_id)
    if event.booking_mode != EventBookingMode.ASSIGNED_SEATS:
        raise ApiError(
            409,
            "SEAT_INVENTORY_NOT_CONFIGURED",
            "Configure an individual seat layout before removing seats.",
        )

    seat = session.scalar(
        select(Seat)
        .where(Seat.id == seat_id, Seat.event_id == event_id)
        .with_for_update()
    )
    if seat is None:
        raise ApiError(404, "SEAT_NOT_FOUND", "Seat not found.")

    assignments = list(
        session.scalars(
            select(BookingSeat).where(BookingSeat.seat_id == seat_id)
        )
    )
    if any(assignment.released_at is None for assignment in assignments):
        raise ApiError(
            409,
            "SEAT_CURRENTLY_BOOKED",
            "A currently booked seat cannot be removed.",
        )

    retired = bool(assignments)
    if retired:
        seat.retired_at = datetime.now(timezone.utc)
    else:
        session.delete(seat)

    session.flush()
    event.available_seats = count_available_seats(session, event_id)
    session.flush()
    return seat_id, retired, event.available_seats

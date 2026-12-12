from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import and_, delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import ApiError
from app.models.booking import Booking, BookingStatus
from app.models.booking_seat import BookingSeat
from app.models.event import Event, EventBookingMode
from app.models.seat import Seat
from app.schemas.events import EventSearchQuery, EventWrite

MAX_SEAT_COUNT = 2_147_483_647


def create_event(session: Session, values: EventWrite) -> Event:
    event = Event(**values.model_dump())
    session.add(event)
    session.flush()
    return event


def get_event_for_update(session: Session, event_id: UUID) -> Event:
    event = session.scalar(
        select(Event).where(Event.id == event_id).with_for_update()
    )
    if event is None:
        raise ApiError(404, "EVENT_NOT_FOUND", "Event not found.")
    return event


def is_event_code_violation(error: IntegrityError) -> bool:
    original_error = getattr(error, "orig", None)
    diagnostic = getattr(original_error, "diag", None)
    return getattr(diagnostic, "constraint_name", None) == "uq_events_event_code"


def list_upcoming_events(session: Session) -> list[Event]:
    now = datetime.now(timezone.utc)
    return list(
        session.scalars(
            select(Event)
            .where(Event.event_datetime > now)
            .order_by(Event.event_datetime, Event.id)
        )
    )


def search_upcoming_events(
    session: Session,
    criteria: EventSearchQuery,
) -> list[Event]:
    if criteria.start_date and criteria.end_date and criteria.start_date > criteria.end_date:
        raise ApiError(
            422,
            "VALIDATION_ERROR",
            "Request validation failed.",
            [{"field": "start_date", "message": "Must be on or before end_date."}],
        )
    if (
        criteria.min_price is not None
        and criteria.max_price is not None
        and criteria.min_price > criteria.max_price
    ):
        raise ApiError(
            422,
            "VALIDATION_ERROR",
            "Request validation failed.",
            [{"field": "min_price", "message": "Must be less than or equal to max_price."}],
        )

    now = datetime.now(timezone.utc)
    statement = select(Event).where(Event.event_datetime > now)

    for field in ("name", "venue", "category"):
        value = getattr(criteria, field)
        if value is not None:
            statement = statement.where(
                func.lower(getattr(Event, field)).contains(value.strip().lower())
            )

    start_datetime = criteria.start_datetime()
    if start_datetime is not None:
        statement = statement.where(Event.event_datetime >= start_datetime)
    end_datetime = criteria.end_datetime_exclusive()
    if end_datetime is not None:
        statement = statement.where(Event.event_datetime < end_datetime)
    if criteria.min_price is not None:
        statement = statement.where(Event.ticket_price >= criteria.min_price)
    if criteria.max_price is not None:
        statement = statement.where(Event.ticket_price <= criteria.max_price)

    return list(session.scalars(statement.order_by(Event.event_datetime, Event.id)))


def update_event(
    session: Session,
    event_id: UUID,
    values: EventWrite,
) -> Event:
    event = get_event_for_update(session, event_id)
    if event.booking_mode == EventBookingMode.ASSIGNED_SEATS:
        available_seats = session.scalar(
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
        if values.available_seats != int(available_seats or 0):
            raise ApiError(
                409,
                "SEAT_AVAILABILITY_MANAGED_BY_LAYOUT",
                "Available seats for this event are managed by its individual seat layout.",
            )
    else:
        confirmed_tickets = session.scalar(
            select(func.coalesce(func.sum(Booking.tickets), 0)).where(
                Booking.event_id == event_id,
                Booking.status == BookingStatus.CONFIRMED,
            )
        )
        if values.available_seats < int(confirmed_tickets or 0):
            raise ApiError(
                409,
                "SEAT_CAPACITY_BELOW_BOOKED",
                "Available seats cannot be reduced below confirmed ticket quantities.",
            )

    for field, value in values.model_dump().items():
        setattr(event, field, value)
    session.flush()
    return event


def delete_event(session: Session, event_id: UUID) -> None:
    event = get_event_for_update(session, event_id)
    has_bookings = session.scalar(
        select(Booking.id).where(Booking.event_id == event_id).limit(1)
    )
    if has_bookings is not None:
        raise ApiError(
            409,
            "EVENT_HAS_BOOKING_HISTORY",
            "Events with booking history cannot be deleted.",
        )
    session.execute(delete(Seat).where(Seat.event_id == event_id))
    session.delete(event)
    session.flush()


def add_seats(session: Session, event_id: UUID, seats: int) -> Event:
    event = get_event_for_update(session, event_id)
    if event.booking_mode == EventBookingMode.ASSIGNED_SEATS:
        raise ApiError(
            409,
            "INDIVIDUAL_SEATS_REQUIRED",
            "Add individual seats through the event seat layout.",
        )
    if event.available_seats + seats > MAX_SEAT_COUNT:
        raise ApiError(
            409,
            "SEAT_COUNT_LIMIT",
            "The requested seat addition exceeds the supported seat limit.",
        )
    event.available_seats += seats
    session.flush()
    return event


def ensure_event_code_error(error: IntegrityError) -> None:
    if is_event_code_violation(error):
        raise ApiError(
            409,
            "DUPLICATE_EVENT_CODE",
            "An event with this event code already exists.",
        ) from error
    raise error

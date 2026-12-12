from sqlalchemy import CheckConstraint, UniqueConstraint, inspect

from app.models import (
    Booking,
    BookingSeat,
    Event,
    EventBookingMode,
    Seat,
)


def test_existing_events_default_to_legacy_aggregate_booking() -> None:
    booking_mode = Event.__table__.c.booking_mode

    assert booking_mode.default.arg is EventBookingMode.LEGACY_AGGREGATE
    assert booking_mode.server_default.arg.text == "'legacy_aggregate'"
    assert any(
        isinstance(constraint, CheckConstraint)
        and "booking_mode IN" in str(constraint.sqltext)
        for constraint in Event.__table__.constraints
    )


def test_seat_identity_is_unique_within_an_event() -> None:
    unique_constraints = {
        tuple(column.name for column in constraint.columns)
        for constraint in Seat.__table__.constraints
        if isinstance(constraint, UniqueConstraint)
    }

    assert ("event_id", "row_label", "seat_number") in unique_constraints
    assert Seat.__table__.c.retired_at.nullable


def test_event_booking_and_seat_relationships_are_registered() -> None:
    assert inspect(Event).relationships["seats"].mapper.class_ is Seat
    assert inspect(Seat).relationships["event"].mapper.class_ is Event
    assert inspect(Booking).relationships["seat_assignments"].mapper.class_ is BookingSeat
    assert inspect(BookingSeat).relationships["booking"].mapper.class_ is Booking
    assert inspect(BookingSeat).relationships["seat"].mapper.class_ is Seat


def test_active_seat_assignment_index_is_postgresql_partial_unique() -> None:
    active_assignment_index = next(
        index
        for index in BookingSeat.__table__.indexes
        if index.name == "uq_booking_seats_active_seat"
    )

    assert active_assignment_index.unique
    assert str(active_assignment_index.dialect_options["postgresql"]["where"]) == (
        "released_at IS NULL"
    )

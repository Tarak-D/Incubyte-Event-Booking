from uuid import uuid4

import pytest
from pydantic import ValidationError

from app.schemas.bookings import CreateBookingRequest


def test_booking_request_accepts_legacy_quantity_or_unique_seat_ids() -> None:
    assert CreateBookingRequest.model_validate({"tickets": 2}).tickets == 2
    seat_ids = [uuid4(), uuid4()]
    assert CreateBookingRequest.model_validate(
        {"seat_ids": [str(seat_id) for seat_id in seat_ids]}
    ).seat_ids == seat_ids


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"tickets": 1, "seat_ids": [str(uuid4())]},
        {"tickets": 0},
        {"seat_ids": []},
    ],
)
def test_booking_request_requires_exactly_one_valid_selection(
    payload: dict[str, object],
) -> None:
    with pytest.raises(ValidationError):
        CreateBookingRequest.model_validate(payload)


def test_booking_request_rejects_duplicate_seat_ids() -> None:
    seat_id = str(uuid4())

    with pytest.raises(ValidationError):
        CreateBookingRequest.model_validate({"seat_ids": [seat_id, seat_id]})

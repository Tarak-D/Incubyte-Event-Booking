from datetime import datetime, timezone
from unittest.mock import Mock
from uuid import uuid4

import pytest
from pydantic import ValidationError

from app.core.exceptions import ApiError
from app.models.seat import Seat
from app.schemas.events import SeatLayoutEntry, SeatLayoutWrite, SeatStatus
from app.services.seat_service import configure_event_seats, derive_seat_status


def test_seat_layout_normalizes_row_labels_and_requires_unique_seats() -> None:
    layout = SeatLayoutWrite.model_validate(
        {
            "seats": [
                {"row_label": " a ", "seat_number": 1},
                {"row_label": "b", "seat_number": 2},
            ]
        }
    )

    assert [(seat.row_label, seat.seat_number) for seat in layout.seats] == [
        ("A", 1),
        ("B", 2),
    ]
    with pytest.raises(ValidationError):
        SeatLayoutWrite.model_validate(
            {
                "seats": [
                    {"row_label": "a", "seat_number": 1},
                    {"row_label": " A ", "seat_number": 1},
                ]
            }
        )


@pytest.mark.parametrize(
    "payload",
    [
        {"seats": []},
        {"seats": [{"row_label": " ", "seat_number": 1}]},
        {"seats": [{"row_label": "A", "seat_number": 0}]},
        {"seats": [{"row_label": "A", "seat_number": 2_147_483_648}]},
        {"seats": [{"row_label": "A", "seat_number": 1.5}]},
        {"seats": [{"row_label": "ß" * 16, "seat_number": 1}]},
        {"seats": [{"row_label": "A", "seat_number": 1, "extra": True}]},
    ],
)
def test_invalid_seat_layout_values_are_rejected(payload: dict[str, object]) -> None:
    with pytest.raises(ValidationError):
        SeatLayoutWrite.model_validate(payload)


def test_seat_status_is_derived_from_retirement_and_active_assignment() -> None:
    seat = Seat(event_id=uuid4(), row_label="A", seat_number=1)

    assert derive_seat_status(seat, has_active_assignment=False) == SeatStatus.AVAILABLE
    assert derive_seat_status(seat, has_active_assignment=True) == SeatStatus.BOOKED

    seat.retired_at = datetime.now(timezone.utc)
    assert derive_seat_status(seat, has_active_assignment=False) == SeatStatus.RETIRED


def test_service_rejects_duplicate_seats_before_database_access() -> None:
    session = Mock()
    duplicate_seats = [
        SeatLayoutEntry(row_label="a", seat_number=1),
        SeatLayoutEntry(row_label=" A ", seat_number=1),
    ]

    with pytest.raises(ApiError) as raised:
        configure_event_seats(session, uuid4(), duplicate_seats)

    assert raised.value.code == "INVALID_SEAT_LAYOUT"
    session.scalar.assert_not_called()

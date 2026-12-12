from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal
from enum import Enum
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StrictInt,
    field_validator,
    model_validator,
)

from app.core.identity import normalize_event_code
from app.models.event import EventBookingMode


class EventWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")

    event_code: str = Field(min_length=3, max_length=50)
    name: str = Field(min_length=1, max_length=200)
    venue: str = Field(min_length=1, max_length=200)
    category: str = Field(min_length=1, max_length=80)
    event_datetime: datetime
    ticket_price: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    available_seats: StrictInt = Field(ge=0, le=2_147_483_647)

    @field_validator("event_code")
    @classmethod
    def validate_event_code(cls, value: str) -> str:
        normalized = normalize_event_code(value)
        if not normalized or any(
            character not in "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-"
            for character in normalized
        ):
            raise ValueError("Event code may contain only letters, numbers, '_' or '-'.")
        return normalized

    @field_validator("name", "venue", "category")
    @classmethod
    def validate_nonempty_text(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("This field must not be empty.")
        return normalized

    @field_validator("event_datetime")
    @classmethod
    def require_timezone(cls, value: datetime) -> datetime:
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("Event date and time must include a timezone.")
        return value.astimezone(timezone.utc)


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    event_code: str
    name: str
    venue: str
    category: str
    event_datetime: datetime
    ticket_price: Decimal
    available_seats: int
    booking_mode: EventBookingMode


class AddSeatsRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    seats: StrictInt = Field(gt=0, le=2_147_483_647)


class AddSeatsResponse(BaseModel):
    id: UUID
    available_seats: int


class SeatStatus(str, Enum):
    AVAILABLE = "available"
    BOOKED = "booked"
    RETIRED = "retired"


class SeatLayoutEntry(BaseModel):
    model_config = ConfigDict(extra="forbid")

    row_label: str = Field(min_length=1, max_length=16)
    seat_number: StrictInt = Field(gt=0, le=2_147_483_647)

    @field_validator("row_label")
    @classmethod
    def normalize_row_label(cls, value: str) -> str:
        normalized = value.strip().upper()
        if not normalized:
            raise ValueError("Row label must not be empty.")
        if len(normalized) > 16:
            raise ValueError("Row label must not exceed 16 characters.")
        return normalized


class SeatLayoutWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")

    seats: list[SeatLayoutEntry] = Field(min_length=1)

    @model_validator(mode="after")
    def require_unique_seats(self) -> "SeatLayoutWrite":
        seat_keys = [
            (seat.row_label, seat.seat_number)
            for seat in self.seats
        ]
        if len(seat_keys) != len(set(seat_keys)):
            raise ValueError("Row labels and seat numbers must be unique.")
        return self


class EventSeatResponse(BaseModel):
    id: UUID
    row_label: str
    seat_number: int
    status: SeatStatus


class EventSeatLayoutResponse(BaseModel):
    event_id: UUID
    booking_mode: EventBookingMode
    seats: list[EventSeatResponse]


class SeatRemovalResponse(BaseModel):
    seat_id: UUID
    retired: bool
    available_seats: int


class EventSearchQuery(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    venue: str | None = Field(default=None, min_length=1, max_length=200)
    category: str | None = Field(default=None, min_length=1, max_length=80)
    start_date: date | None = None
    end_date: date | None = None
    min_price: Decimal | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    max_price: Decimal | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)

    def start_datetime(self) -> datetime | None:
        if self.start_date is None:
            return None
        return datetime.combine(self.start_date, time.min, tzinfo=timezone.utc)

    def end_datetime_exclusive(self) -> datetime | None:
        if self.end_date is None:
            return None
        return datetime.combine(
            self.end_date + timedelta(days=1),
            time.min,
            tzinfo=timezone.utc,
        )

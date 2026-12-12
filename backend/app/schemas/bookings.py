from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StrictInt, model_validator

from app.models.booking import BookingStatus


class CreateBookingRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    tickets: StrictInt | None = Field(default=None, gt=0)
    seat_ids: list[UUID] | None = Field(default=None, min_length=1)

    @model_validator(mode="after")
    def require_one_booking_selection(self) -> "CreateBookingRequest":
        if (self.tickets is None) == (self.seat_ids is None):
            raise ValueError("Provide either tickets or seat_ids, but not both.")
        if self.seat_ids is not None and len(self.seat_ids) != len(set(self.seat_ids)):
            raise ValueError("Seat IDs must be unique.")
        return self


class BookingSeatSummary(BaseModel):
    seat_id: UUID
    row_label: str
    seat_number: int


class BookingEventSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    event_code: str
    name: str
    event_datetime: datetime


class BookingResponse(BaseModel):
    id: UUID
    user_id: UUID
    event_id: UUID
    event: BookingEventSummary
    tickets: int
    total_price: Decimal
    booked_at: datetime
    status: BookingStatus
    seats: list[BookingSeatSummary] = Field(default_factory=list)


class AdminBookingResponse(BaseModel):
    id: UUID
    customer_name: str
    customer_email: str
    event_id: UUID
    event_code: str
    event_name: str
    tickets: int
    total_price: Decimal
    booked_at: datetime
    status: BookingStatus


class AdminBookingsPageResponse(BaseModel):
    items: list[AdminBookingResponse]
    total: int
    limit: int
    offset: int


class CancelBookingResponse(BaseModel):
    id: UUID
    status: BookingStatus
    tickets_restored: int
    available_seats: int

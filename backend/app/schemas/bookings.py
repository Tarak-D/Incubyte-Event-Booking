from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StrictInt

from app.models.booking import BookingStatus


class CreateBookingRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    tickets: StrictInt = Field(gt=0)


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


class CancelBookingResponse(BaseModel):
    id: UUID
    status: BookingStatus
    tickets_restored: int
    available_seats: int

from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.exceptions import ApiError
from app.db.session import get_db
from app.models.user import User
from app.schemas.bookings import (
    BookingEventSummary,
    BookingResponse,
    BookingSeatSummary,
    CancelBookingResponse,
)
from app.services.booking_service import cancel_booking, list_user_bookings

router = APIRouter(prefix="/api/bookings", tags=["bookings"])


@router.get("/me", response_model=list[BookingResponse])
def get_my_bookings(
    session: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[BookingResponse]:
    bookings = list_user_bookings(session, current_user.id)
    return [
        BookingResponse(
            id=booking.id,
            user_id=booking.user_id,
            event_id=booking.event_id,
            event=BookingEventSummary.model_validate(booking.event),
            tickets=booking.tickets,
            total_price=booking.total_price,
            booked_at=booking.booked_at,
            status=booking.status,
            seats=[
                BookingSeatSummary(
                    seat_id=assignment.seat_id,
                    row_label=assignment.seat.row_label,
                    seat_number=assignment.seat.seat_number,
                )
                for assignment in booking.seat_assignments
            ],
        )
        for booking in bookings
    ]


@router.post("/{booking_id}/cancel", response_model=CancelBookingResponse)
def post_cancel_booking(
    booking_id: UUID,
    session: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> CancelBookingResponse:
    booking, available_seats = cancel_booking(session, booking_id, current_user)
    session.commit()
    return CancelBookingResponse(
        id=booking.id,
        status=booking.status,
        tickets_restored=booking.tickets,
        available_seats=available_seats,
    )

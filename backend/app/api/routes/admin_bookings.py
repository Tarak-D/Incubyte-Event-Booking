from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.dependencies import get_db, require_roles
from app.models.booking import BookingStatus
from app.models.user import User, UserRole
from app.schemas.bookings import (
    AdminBookingResponse,
    AdminBookingsPageResponse,
)
from app.services.booking_service import list_admin_bookings

router = APIRouter(prefix="/api/admin/bookings", tags=["admin bookings"])


@router.get("", response_model=AdminBookingsPageResponse)
def get_admin_bookings(
    status: BookingStatus | None = Query(default=None),
    search: str | None = Query(default=None, max_length=100),
    limit: int = Query(default=25, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    session: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
) -> AdminBookingsPageResponse:
    normalized_search = search.strip() if search else ""
    bookings, total = list_admin_bookings(
        session,
        status=status,
        search=normalized_search or None,
        limit=limit,
        offset=offset,
    )
    return AdminBookingsPageResponse(
        items=[
            AdminBookingResponse(
                id=booking.id,
                customer_name=customer_name,
                customer_email=customer_email,
                event_id=event.id,
                event_code=event.event_code,
                event_name=event.name,
                tickets=booking.tickets,
                total_price=booking.total_price,
                booked_at=booking.booked_at,
                status=booking.status,
            )
            for booking, customer_name, customer_email, event in bookings
        ],
        total=total,
        limit=limit,
        offset=offset,
    )

from uuid import UUID

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import require_roles
from app.db.session import get_db
from app.models.event import Event
from app.models.user import User, UserRole
from app.schemas.events import (
    AddSeatsRequest,
    AddSeatsResponse,
    EventResponse,
    EventSearchQuery,
    EventWrite,
)
from app.schemas.bookings import (
    BookingEventSummary,
    BookingResponse,
    CreateBookingRequest,
)
from app.services.booking_service import create_booking
from app.services.event_service import (
    add_seats,
    create_event,
    delete_event,
    ensure_event_code_error,
    list_upcoming_events,
    search_upcoming_events,
    update_event,
)

router = APIRouter(prefix="/api/events", tags=["events"])


@router.post(
    "",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
)
def post_event(
    request: EventWrite,
    session: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
) -> Event:
    try:
        event = create_event(session, request)
        session.commit()
        session.refresh(event)
    except IntegrityError as error:
        session.rollback()
        ensure_event_code_error(error)
    return event


@router.get("", response_model=list[EventResponse])
def get_events(session: Session = Depends(get_db)) -> list[Event]:
    return list_upcoming_events(session)


@router.get("/search", response_model=list[EventResponse])
def get_event_search(
    criteria: EventSearchQuery = Depends(),
    session: Session = Depends(get_db),
) -> list[Event]:
    return search_upcoming_events(session, criteria)


@router.put("/{event_id}", response_model=EventResponse)
def put_event(
    event_id: UUID,
    request: EventWrite,
    session: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
) -> Event:
    try:
        event = update_event(session, event_id, request)
        session.commit()
        session.refresh(event)
    except IntegrityError as error:
        session.rollback()
        ensure_event_code_error(error)
    return event


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_event(
    event_id: UUID,
    session: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
) -> Response:
    delete_event(session, event_id)
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{event_id}/add-seats", response_model=AddSeatsResponse)
def post_add_seats(
    event_id: UUID,
    request: AddSeatsRequest,
    session: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
) -> AddSeatsResponse:
    event = add_seats(session, event_id, request.seats)
    session.commit()
    return AddSeatsResponse(id=event.id, available_seats=event.available_seats)


@router.post(
    "/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
def post_booking(
    event_id: UUID,
    request: CreateBookingRequest,
    session: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
) -> BookingResponse:
    booking = create_booking(session, event_id, current_user, request.tickets)
    session.commit()
    session.refresh(booking)
    return BookingResponse(
        id=booking.id,
        user_id=booking.user_id,
        event_id=booking.event_id,
        event=BookingEventSummary.model_validate(booking.event),
        tickets=booking.tickets,
        total_price=booking.total_price,
        booked_at=booking.booked_at,
        status=booking.status,
    )

from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from threading import Barrier
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, func, select

from app.core.security import create_access_token, hash_password
from app.db.session import SessionLocal
from app.main import app
from app.models.booking import Booking, BookingStatus
from app.models.booking_seat import BookingSeat
from app.models.event import Event
from app.models.seat import Seat
from app.models.user import User, UserRole


@pytest.fixture
def cleanup_data() -> Iterator[dict[str, list]]:
    data: dict[str, list] = {"emails": [], "event_ids": []}
    yield data
    with SessionLocal.begin() as session:
        event_ids = data["event_ids"]
        emails = data["emails"]
        if event_ids:
            seat_ids = select(Seat.id).where(Seat.event_id.in_(event_ids))
            session.execute(
                delete(BookingSeat).where(BookingSeat.seat_id.in_(seat_ids))
            )
            session.execute(delete(Booking).where(Booking.event_id.in_(event_ids)))
            session.execute(delete(Seat).where(Seat.event_id.in_(event_ids)))
            session.execute(delete(Event).where(Event.id.in_(event_ids)))
        if emails:
            user_ids = select(User.id).where(User.email.in_(emails))
            session.execute(delete(Booking).where(Booking.user_id.in_(user_ids)))
            session.execute(delete(User).where(User.email.in_(emails)))


def create_account(
    cleanup_data: dict[str, list],
    role: UserRole = UserRole.CUSTOMER,
) -> tuple[UUID, str]:
    email = f"{role.value.lower()}-{uuid4().hex}@example.com"
    password = "Account-password-123"
    user = User(
        name=role.value.title(),
        email=email,
        password_hash=hash_password(password),
        role=role,
    )
    with SessionLocal.begin() as session:
        session.add(user)
        session.flush()
        user_id = user.id
    cleanup_data["emails"].append(email)
    return user_id, create_access_token(user_id)


def event_payload(
    *,
    code: str | None = None,
    event_datetime: datetime | None = None,
    seats: int = 12,
    price: str = "25.50",
) -> dict[str, object]:
    return {
        "event_code": code or f"EVT-{uuid4().hex[:12]}",
        "name": "City Music Festival",
        "venue": "Central Hall",
        "category": "music",
        "event_datetime": (
            event_datetime or datetime.now(timezone.utc) + timedelta(days=14)
        ).isoformat(),
        "ticket_price": price,
        "available_seats": seats,
    }


def seat_layout_payload(*seats: tuple[str, int]) -> dict[str, object]:
    return {
        "seats": [
            {"row_label": row_label, "seat_number": seat_number}
            for row_label, seat_number in seats
        ]
    }


def create_event(
    client: TestClient,
    admin_token: str,
    cleanup_data: dict[str, list],
    payload: dict[str, object] | None = None,
) -> dict[str, object]:
    response = client.post(
        "/api/events",
        json=payload or event_payload(),
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert response.status_code == 201, response.text
    event = response.json()
    cleanup_data["event_ids"].append(UUID(event["id"]))
    return event


def test_admin_event_crud_and_public_search(
    client: TestClient,
    cleanup_data: dict[str, list],
) -> None:
    _, admin_token = create_account(cleanup_data, UserRole.ADMIN)
    event_code_suffix = uuid4().hex[:12]
    normalized_code = f"CITY-{event_code_suffix.upper()}"
    updated_code = f"CITY-UPDATED-{event_code_suffix.upper()}"
    payload = event_payload(code=f"  city-{event_code_suffix}  ")
    payload["name"] = f"City Music Festival {event_code_suffix}"

    created = create_event(client, admin_token, cleanup_data, payload)

    assert created["event_code"] == normalized_code
    assert created["available_seats"] == 12
    listed = client.get("/api/events")
    assert listed.status_code == 200
    assert created["id"] in {event["id"] for event in listed.json()}

    searched = client.get(
        f"/api/events/search?name={event_code_suffix}&venue=central&category=MUSIC"
    )
    assert searched.status_code == 200
    assert created["id"] in {event["id"] for event in searched.json()}

    updated_payload = {
        **payload,
        "event_code": updated_code,
        "ticket_price": "31.00",
        "available_seats": 20,
    }
    updated = client.put(
        f"/api/events/{created['id']}",
        json=updated_payload,
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert updated.status_code == 200
    assert updated.json()["event_code"] == updated_code
    assert updated.json()["ticket_price"] == "31.00"
    assert updated.json()["available_seats"] == 20

    deleted = client.delete(
        f"/api/events/{created['id']}",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert deleted.status_code == 204
    remaining_event_ids = {
        event["id"] for event in client.get("/api/events").json()
    }
    assert created["id"] not in remaining_event_ids


def test_admin_routes_require_admin_role(
    client: TestClient,
    cleanup_data: dict[str, list],
) -> None:
    _, admin_token = create_account(cleanup_data, UserRole.ADMIN)
    _, customer_token = create_account(cleanup_data)
    payload = event_payload()

    assert client.post("/api/events", json=payload).status_code == 401
    assert client.post(
        "/api/events",
        json=payload,
        headers={"Authorization": f"Bearer {customer_token}"},
    ).status_code == 403
    event = create_event(client, admin_token, cleanup_data, payload)
    event_url = f"/api/events/{event['id']}"
    customer_headers = {"Authorization": f"Bearer {customer_token}"}
    assert client.put(event_url, json=event_payload(), headers=customer_headers).status_code == 403
    assert client.delete(event_url, headers=customer_headers).status_code == 403
    assert client.post(
        f"{event_url}/add-seats",
        json={"seats": 1},
        headers=customer_headers,
    ).status_code == 403
    assert client.post(
        f"{event_url}/book",
        json={"tickets": 1},
        headers={"Authorization": f"Bearer {admin_token}"},
    ).status_code == 403


def test_event_validation_and_duplicate_code(
    client: TestClient,
    cleanup_data: dict[str, list],
) -> None:
    _, admin_token = create_account(cleanup_data, UserRole.ADMIN)
    headers = {"Authorization": f"Bearer {admin_token}"}
    first_code = f"UNIQUE-{uuid4().hex[:12]}"
    event = create_event(
        client,
        admin_token,
        cleanup_data,
        event_payload(code=first_code),
    )
    second_event = create_event(
        client,
        admin_token,
        cleanup_data,
        event_payload(code=f"ANOTHER-{uuid4().hex[:12]}"),
    )
    duplicate = client.post(
        "/api/events",
        json=event_payload(code=event["event_code"].lower()),
        headers=headers,
    )
    assert duplicate.status_code == 409
    assert duplicate.json()["error"]["code"] == "DUPLICATE_EVENT_CODE"

    invalid_cases = [
        {**event_payload(), "event_code": "!!"},
        {**event_payload(), "event_datetime": "2027-03-01T12:00:00"},
        {**event_payload(), "ticket_price": "0"},
        {**event_payload(), "available_seats": -1},
        {**event_payload(), "available_seats": 1.5},
        {**event_payload(), "available_seats": 2_147_483_648},
    ]
    for invalid_payload in invalid_cases:
        response = client.post("/api/events", json=invalid_payload, headers=headers)
        assert response.status_code == 422, response.text

    update_duplicate = client.put(
        f"/api/events/{event['id']}",
        json=event_payload(code=second_event["event_code"]),
        headers=headers,
    )
    assert update_duplicate.status_code == 409


def test_event_search_filters_date_and_price_ranges(
    client: TestClient,
    cleanup_data: dict[str, list],
) -> None:
    _, admin_token = create_account(cleanup_data, UserRole.ADMIN)
    search_term = f"festival-{uuid4().hex[:12]}"
    payload = event_payload(
        event_datetime=datetime(2027, 5, 12, 18, tzinfo=timezone.utc),
        price="42.50",
    )
    payload["name"] = f"City {search_term}"
    event = create_event(
        client,
        admin_token,
        cleanup_data,
        payload,
    )
    response = client.get(
        "/api/events/search?start_date=2027-05-12&end_date=2027-05-12"
        f"&min_price=40&max_price=45&name={search_term}"
    )
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [event["id"]]

    invalid = client.get(
        "/api/events/search?start_date=2027-05-13&end_date=2027-05-12"
    )
    assert invalid.status_code == 422
    invalid_price = client.get(
        "/api/events/search?min_price=100&max_price=50"
    )
    assert invalid_price.status_code == 422


def test_add_seats_and_update_cannot_drop_below_confirmed_tickets(
    client: TestClient,
    cleanup_data: dict[str, list],
) -> None:
    _, admin_token = create_account(cleanup_data, UserRole.ADMIN)
    _, customer_token = create_account(cleanup_data)
    event = create_event(
        client,
        admin_token,
        cleanup_data,
        event_payload(seats=4),
    )
    event_url = f"/api/events/{event['id']}"
    headers = {"Authorization": f"Bearer {admin_token}"}

    added = client.post(
        f"{event_url}/add-seats",
        json={"seats": 3},
        headers=headers,
    )
    assert added.status_code == 200
    assert added.json()["available_seats"] == 7
    assert client.post(
        f"{event_url}/add-seats",
        json={"seats": 0},
        headers=headers,
    ).status_code == 422
    assert client.post(
        f"{event_url}/add-seats",
        json={"seats": 1},
        headers={"Authorization": f"Bearer {customer_token}"},
    ).status_code == 403

    booked = client.post(
        f"{event_url}/book",
        json={"tickets": 3},
        headers={"Authorization": f"Bearer {customer_token}"},
    )
    assert booked.status_code == 201
    reduced = client.put(
        event_url,
        json={**event_payload(seats=2), "event_code": event["event_code"]},
        headers=headers,
    )
    assert reduced.status_code == 409
    assert reduced.json()["error"]["code"] == "SEAT_CAPACITY_BELOW_BOOKED"


def test_booking_price_snapshot_and_customer_booking_isolation(
    client: TestClient,
    cleanup_data: dict[str, list],
) -> None:
    _, admin_token = create_account(cleanup_data, UserRole.ADMIN)
    _, customer_token = create_account(cleanup_data)
    _, other_customer_token = create_account(cleanup_data)
    event = create_event(client, admin_token, cleanup_data, event_payload(price="19.95"))
    event_url = f"/api/events/{event['id']}"

    booked = client.post(
        f"{event_url}/book",
        json={"tickets": 2},
        headers={"Authorization": f"Bearer {customer_token}"},
    )
    assert booked.status_code == 201
    booking = booked.json()
    assert booking["total_price"] == "39.90"
    assert booking["status"] == "confirmed"

    changed = client.put(
        event_url,
        json={**event_payload(price="99.00"), "event_code": event["event_code"]},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert changed.status_code == 200
    my_bookings = client.get(
        "/api/bookings/me",
        headers={"Authorization": f"Bearer {customer_token}"},
    )
    assert [item["id"] for item in my_bookings.json()] == [booking["id"]]
    assert my_bookings.json()[0]["total_price"] == "39.90"
    assert client.get(
        "/api/bookings/me",
        headers={"Authorization": f"Bearer {other_customer_token}"},
    ).json() == []
    assert client.get("/api/bookings/me").status_code == 401


def test_insufficient_and_past_event_booking_do_not_change_seats(
    client: TestClient,
    cleanup_data: dict[str, list],
) -> None:
    _, admin_token = create_account(cleanup_data, UserRole.ADMIN)
    _, customer_token = create_account(cleanup_data)
    event = create_event(client, admin_token, cleanup_data, event_payload(seats=1))
    headers = {"Authorization": f"Bearer {customer_token}"}

    too_many = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=headers,
    )
    assert too_many.status_code == 409
    assert too_many.json()["error"]["code"] == "INSUFFICIENT_SEATS"
    invalid_quantity = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 0},
        headers=headers,
    )
    assert invalid_quantity.status_code == 422
    fractional_quantity = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 1.5},
        headers=headers,
    )
    assert fractional_quantity.status_code == 422
    listed_event = next(
        item
        for item in client.get("/api/events").json()
        if item["id"] == event["id"]
    )
    assert listed_event["available_seats"] == 1

    past = create_event(
        client,
        admin_token,
        cleanup_data,
        event_payload(
            event_datetime=datetime.now(timezone.utc) - timedelta(days=1),
            seats=5,
        ),
    )
    assert past["id"] not in {item["id"] for item in client.get("/api/events").json()}
    response = client.post(
        f"/api/events/{past['id']}/book",
        json={"tickets": 1},
        headers=headers,
    )
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "EVENT_ALREADY_STARTED"


def test_booking_cancellation_owner_repeat_and_restoration(
    client: TestClient,
    cleanup_data: dict[str, list],
) -> None:
    _, admin_token = create_account(cleanup_data, UserRole.ADMIN)
    _, customer_token = create_account(cleanup_data)
    _, other_customer_token = create_account(cleanup_data)
    event = create_event(client, admin_token, cleanup_data, event_payload(seats=8))
    event_url = f"/api/events/{event['id']}"
    booking_response = client.post(
        f"{event_url}/book",
        json={"tickets": 3},
        headers={"Authorization": f"Bearer {customer_token}"},
    )
    booking = booking_response.json()

    forbidden = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers={"Authorization": f"Bearer {other_customer_token}"},
    )
    assert forbidden.status_code == 403
    cancelled = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers={"Authorization": f"Bearer {customer_token}"},
    )
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "cancelled"
    assert cancelled.json()["tickets_restored"] == 3
    assert cancelled.json()["available_seats"] == 8
    repeated = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers={"Authorization": f"Bearer {customer_token}"},
    )
    assert repeated.status_code == 409
    assert repeated.json()["error"]["code"] == "BOOKING_ALREADY_CANCELLED"
    deletion = client.delete(
        f"/api/events/{event['id']}",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert deletion.status_code == 409
    assert deletion.json()["error"]["code"] == "EVENT_HAS_BOOKING_HISTORY"


def test_cancellation_after_event_start_is_rejected(
    client: TestClient,
    cleanup_data: dict[str, list],
) -> None:
    _, admin_token = create_account(cleanup_data, UserRole.ADMIN)
    _, customer_token = create_account(cleanup_data)
    event = create_event(client, admin_token, cleanup_data, event_payload(seats=4))
    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 1},
        headers={"Authorization": f"Bearer {customer_token}"},
    ).json()
    updated = client.put(
        f"/api/events/{event['id']}",
        json={
            **event_payload(
                code=event["event_code"],
                event_datetime=datetime.now(timezone.utc) - timedelta(minutes=1),
                seats=3,
            ),
        },
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert updated.status_code == 200

    cancelled = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers={"Authorization": f"Bearer {customer_token}"},
    )
    assert cancelled.status_code == 409
    assert cancelled.json()["error"]["code"] == "EVENT_ALREADY_STARTED"
    with SessionLocal() as session:
        persisted_booking = session.get(Booking, UUID(booking["id"]))
        available_seats = session.scalar(
            select(Event.available_seats).where(Event.id == UUID(event["id"]))
        )
    assert persisted_booking is not None
    assert persisted_booking.status == BookingStatus.CONFIRMED
    assert available_seats == 3


def test_event_delete_rejects_booking_history(
    client: TestClient,
    cleanup_data: dict[str, list],
) -> None:
    _, admin_token = create_account(cleanup_data, UserRole.ADMIN)
    _, customer_token = create_account(cleanup_data)
    event = create_event(client, admin_token, cleanup_data)
    client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 1},
        headers={"Authorization": f"Bearer {customer_token}"},
    )

    response = client.delete(
        f"/api/events/{event['id']}",
        headers={"Authorization": f"Bearer {admin_token}"},
    )

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "EVENT_HAS_BOOKING_HISTORY"
    assert client.get(
        "/api/bookings/me",
        headers={"Authorization": f"Bearer {customer_token}"},
    ).json()


def test_concurrent_bookings_cannot_oversell(
    cleanup_data: dict[str, list],
) -> None:
    admin, admin_token = create_account(cleanup_data, UserRole.ADMIN)
    customer_one, token_one = create_account(cleanup_data)
    customer_two, token_two = create_account(cleanup_data)
    del admin, customer_one, customer_two
    with TestClient(app) as setup_client:
        event = create_event(
            setup_client,
            admin_token,
            cleanup_data,
            event_payload(seats=1),
        )

    barrier = Barrier(2)

    def book(token: str) -> int:
        with TestClient(app) as client:
            barrier.wait(timeout=5)
            return client.post(
                f"/api/events/{event['id']}/book",
                json={"tickets": 1},
                headers={"Authorization": f"Bearer {token}"},
            ).status_code

    with ThreadPoolExecutor(max_workers=2) as executor:
        statuses = list(executor.map(book, [token_one, token_two]))

    assert sorted(statuses) == [201, 409]
    with SessionLocal() as session:
        remaining_seats = session.scalar(
            select(Event.available_seats).where(Event.id == UUID(event["id"]))
        )
        booking_count = session.scalar(
            select(func.count()).select_from(Booking).where(
                Booking.event_id == UUID(event["id"]),
                Booking.status == BookingStatus.CONFIRMED,
            )
        )
    assert remaining_seats == 0
    assert booking_count == 1


def test_concurrent_customers_cannot_book_the_same_individual_seat(
    cleanup_data: dict[str, list],
) -> None:
    _, admin_token = create_account(cleanup_data, UserRole.ADMIN)
    _, token_one = create_account(cleanup_data)
    _, token_two = create_account(cleanup_data)

    with TestClient(app) as setup_client:
        event = create_event(
            setup_client,
            admin_token,
            cleanup_data,
            event_payload(seats=0),
        )
        configured = setup_client.put(
            f"/api/events/{event['id']}/seats",
            json=seat_layout_payload(("A", 1)),
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert configured.status_code == 200
        seat_id = configured.json()["seats"][0]["id"]

    barrier = Barrier(2)

    def book(token: str) -> tuple[int, dict[str, object]]:
        with TestClient(app) as client:
            barrier.wait(timeout=5)
            response = client.post(
                f"/api/events/{event['id']}/book",
                json={"seat_ids": [seat_id]},
                headers={"Authorization": f"Bearer {token}"},
            )
            return response.status_code, response.json()

    with ThreadPoolExecutor(max_workers=2) as executor:
        results = list(executor.map(book, [token_one, token_two]))

    successes = [body for status_code, body in results if status_code == 201]
    conflicts = [
        body for status_code, body in results if status_code == 409
    ]
    assert len(successes) == 1
    assert len(conflicts) == 1
    assert conflicts[0]["error"]["code"] == "SEAT_UNAVAILABLE"

    with SessionLocal() as session:
        active_assignments = session.scalar(
            select(func.count())
            .select_from(BookingSeat)
            .where(
                BookingSeat.seat_id == UUID(seat_id),
                BookingSeat.released_at.is_(None),
            )
        )
        confirmed_bookings = session.scalar(
            select(func.count())
            .select_from(Booking)
            .where(
                Booking.event_id == UUID(event["id"]),
                Booking.status == BookingStatus.CONFIRMED,
            )
        )

    assert active_assignments == 1
    assert confirmed_bookings == 1


def test_admin_booking_list_requires_admin_role(
    client: TestClient,
    cleanup_data: dict[str, list],
) -> None:
    _, customer_token = create_account(cleanup_data)

    assert client.get("/api/admin/bookings").status_code == 401
    assert client.get(
        "/api/admin/bookings",
        headers={"Authorization": f"Bearer {customer_token}"},
    ).status_code == 403


def test_admin_booking_list_returns_real_records_and_filters_status_and_search(
    client: TestClient,
    cleanup_data: dict[str, list],
) -> None:
    _, admin_token = create_account(cleanup_data, UserRole.ADMIN)
    customer_id, customer_token = create_account(cleanup_data)
    other_customer_id, other_customer_token = create_account(cleanup_data)
    event = create_event(client, admin_token, cleanup_data, event_payload(price="19.95"))
    event_url = f"/api/events/{event['id']}"

    confirmed_response = client.post(
        f"{event_url}/book",
        json={"tickets": 2},
        headers={"Authorization": f"Bearer {customer_token}"},
    )
    cancelled_response = client.post(
        f"{event_url}/book",
        json={"tickets": 1},
        headers={"Authorization": f"Bearer {other_customer_token}"},
    )
    assert confirmed_response.status_code == 201
    assert cancelled_response.status_code == 201
    cancelled_booking = cancelled_response.json()
    assert client.post(
        f"/api/bookings/{cancelled_booking['id']}/cancel",
        headers={"Authorization": f"Bearer {other_customer_token}"},
    ).status_code == 200

    with SessionLocal() as session:
        customer = session.get(User, customer_id)
        other_customer = session.get(User, other_customer_id)
        assert customer is not None
        assert other_customer is not None
        customer_name = customer.name
        customer_email = customer.email
        other_customer_email = other_customer.email

    headers = {"Authorization": f"Bearer {admin_token}"}
    confirmed = client.get(
        f"/api/admin/bookings?status=confirmed&search={customer_email}",
        headers=headers,
    )
    assert confirmed.status_code == 200
    confirmed_page = confirmed.json()
    assert confirmed_page["total"] == 1
    assert confirmed_page["limit"] == 25
    assert confirmed_page["offset"] == 0
    assert len(confirmed_page["items"]) == 1

    record = confirmed_page["items"][0]
    assert record["id"] == confirmed_response.json()["id"]
    assert record["customer_name"] == customer_name
    assert record["customer_email"] == customer_email
    assert record["event_id"] == event["id"]
    assert record["event_code"] == event["event_code"]
    assert record["event_name"] == event["name"]
    assert record["tickets"] == 2
    assert record["total_price"] == "39.90"
    assert record["status"] == "confirmed"
    assert "booked_at" in record
    assert "cancelled_at" not in record
    assert not {"password", "password_hash", "access_token"}.intersection(record)

    cancelled = client.get(
        "/api/admin/bookings?status=cancelled&search=" + other_customer_email,
        headers=headers,
    )
    assert cancelled.status_code == 200
    assert cancelled.json()["total"] == 1
    assert cancelled.json()["items"][0]["id"] == cancelled_booking["id"]
    assert cancelled.json()["items"][0]["status"] == "cancelled"

    customer_bookings = client.get(
        "/api/bookings/me",
        headers={"Authorization": f"Bearer {customer_token}"},
    )
    assert customer_bookings.status_code == 200
    assert [item["id"] for item in customer_bookings.json()] == [
        confirmed_response.json()["id"]
    ]


def test_admin_booking_list_returns_empty_page_for_unmatched_filter(
    client: TestClient,
    cleanup_data: dict[str, list],
) -> None:
    _, admin_token = create_account(cleanup_data, UserRole.ADMIN)

    response = client.get(
        f"/api/admin/bookings?search=missing-booking-{uuid4().hex}"
        "&status=cancelled&limit=10&offset=0",
        headers={"Authorization": f"Bearer {admin_token}"},
    )

    assert response.status_code == 200
    assert response.json() == {"items": [], "total": 0, "limit": 10, "offset": 0}


def test_admin_booking_list_supports_pagination(
    client: TestClient,
    cleanup_data: dict[str, list],
) -> None:
    _, admin_token = create_account(cleanup_data, UserRole.ADMIN)
    _, customer_token = create_account(cleanup_data)
    event = create_event(client, admin_token, cleanup_data)
    event_url = f"/api/events/{event['id']}"
    headers = {"Authorization": f"Bearer {customer_token}"}

    first_booking = client.post(
        f"{event_url}/book",
        json={"tickets": 1},
        headers=headers,
    )
    second_booking = client.post(
        f"{event_url}/book",
        json={"tickets": 1},
        headers=headers,
    )
    assert first_booking.status_code == 201
    assert second_booking.status_code == 201

    with SessionLocal() as session:
        customer_id = UUID(first_booking.json()["user_id"])
        customer = session.get(User, customer_id)
        assert customer is not None
        search = customer.email

    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    first_page = client.get(
        f"/api/admin/bookings?search={search}&limit=1&offset=0",
        headers=admin_headers,
    )
    second_page = client.get(
        f"/api/admin/bookings?search={search}&limit=1&offset=1",
        headers=admin_headers,
    )

    assert first_page.status_code == second_page.status_code == 200
    assert first_page.json()["total"] == second_page.json()["total"] == 2
    assert first_page.json()["limit"] == second_page.json()["limit"] == 1
    assert first_page.json()["offset"] == 0
    assert second_page.json()["offset"] == 1
    assert first_page.json()["items"][0]["id"] != second_page.json()["items"][0]["id"]


def test_seat_layout_configuration_requires_admin(
    client: TestClient,
    cleanup_data: dict[str, list],
) -> None:
    _, admin_token = create_account(cleanup_data, UserRole.ADMIN)
    _, customer_token = create_account(cleanup_data)
    event = create_event(client, admin_token, cleanup_data)
    url = f"/api/events/{event['id']}/seats"
    payload = seat_layout_payload(("A", 1))

    assert client.put(url, json=payload).status_code == 401
    assert client.put(
        url,
        json=payload,
        headers={"Authorization": f"Bearer {customer_token}"},
    ).status_code == 403

    configured = client.put(
        url,
        json=payload,
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert configured.status_code == 200
    assert configured.json()["booking_mode"] == "assigned_seats"


def test_duplicate_and_invalid_seat_layouts_are_rejected(
    client: TestClient,
    cleanup_data: dict[str, list],
) -> None:
    _, admin_token = create_account(cleanup_data, UserRole.ADMIN)
    event = create_event(client, admin_token, cleanup_data)
    headers = {"Authorization": f"Bearer {admin_token}"}
    url = f"/api/events/{event['id']}/seats"

    duplicate = client.put(
        url,
        json=seat_layout_payload(("a", 1), ("A", 1)),
        headers=headers,
    )
    assert duplicate.status_code == 422

    invalid = client.put(
        url,
        json=seat_layout_payload((" ", 0)),
        headers=headers,
    )
    assert invalid.status_code == 422
    assert client.get(url).json()["booking_mode"] == "legacy_aggregate"


def test_active_legacy_bookings_block_seat_mode(
    client: TestClient,
    cleanup_data: dict[str, list],
) -> None:
    _, admin_token = create_account(cleanup_data, UserRole.ADMIN)
    _, customer_token = create_account(cleanup_data)
    event = create_event(client, admin_token, cleanup_data, event_payload(seats=4))
    event_url = f"/api/events/{event['id']}"
    booking = client.post(
        f"{event_url}/book",
        json={"tickets": 2},
        headers={"Authorization": f"Bearer {customer_token}"},
    )
    assert booking.status_code == 201

    configured = client.put(
        f"{event_url}/seats",
        json=seat_layout_payload(("A", 1), ("A", 2)),
        headers={"Authorization": f"Bearer {admin_token}"},
    )

    assert configured.status_code == 409
    assert configured.json()["error"]["code"] == "ACTIVE_LEGACY_BOOKINGS"
    legacy_layout = client.get(f"{event_url}/seats").json()
    assert legacy_layout["booking_mode"] == "legacy_aggregate"
    assert legacy_layout["seats"] == []


def test_seat_status_derivation_and_safe_retirement(
    client: TestClient,
    cleanup_data: dict[str, list],
) -> None:
    customer_id, customer_token = create_account(cleanup_data)
    _, admin_token = create_account(cleanup_data, UserRole.ADMIN)
    event = create_event(client, admin_token, cleanup_data)
    event_id = UUID(event["id"])
    event_url = f"/api/events/{event_id}"
    headers = {"Authorization": f"Bearer {admin_token}"}
    configured = client.put(
        f"{event_url}/seats",
        json=seat_layout_payload(("A", 1), ("A", 2), ("A", 3)),
        headers=headers,
    )
    assert configured.status_code == 200
    seats = {
        (seat["row_label"], seat["seat_number"]): UUID(seat["id"])
        for seat in configured.json()["seats"]
    }

    aggregate_booking = client.post(
        f"{event_url}/book",
        json={"tickets": 1},
        headers={"Authorization": f"Bearer {customer_token}"},
    )
    assert aggregate_booking.status_code == 409
    assert aggregate_booking.json()["error"]["code"] == "SEAT_SELECTION_REQUIRED"
    aggregate_add = client.post(
        f"{event_url}/add-seats",
        json={"seats": 1},
        headers=headers,
    )
    assert aggregate_add.status_code == 409
    assert aggregate_add.json()["error"]["code"] == "INDIVIDUAL_SEATS_REQUIRED"
    aggregate_update = client.put(
        event_url,
        json=event_payload(code=str(event["event_code"]), seats=4),
        headers=headers,
    )
    assert aggregate_update.status_code == 409
    assert (
        aggregate_update.json()["error"]["code"]
        == "SEAT_AVAILABILITY_MANAGED_BY_LAYOUT"
    )

    with SessionLocal.begin() as session:
        persisted_event = session.get(Event, event_id)
        assert persisted_event is not None
        booking = Booking(
            user_id=customer_id,
            event_id=event_id,
            tickets=1,
            total_price=Decimal("25.50"),
            status=BookingStatus.CONFIRMED,
        )
        session.add(booking)
        session.flush()
        booking_id = booking.id
        session.add(BookingSeat(booking_id=booking_id, seat_id=seats[("A", 1)]))
        persisted_event.available_seats -= 1

    layout = client.get(f"{event_url}/seats").json()
    statuses = {
        (seat["row_label"], seat["seat_number"]): seat["status"]
        for seat in layout["seats"]
    }
    assert statuses == {
        ("A", 1): "booked",
        ("A", 2): "available",
        ("A", 3): "available",
    }

    booked_seat = client.delete(
        f"{event_url}/seats/{seats[('A', 1)]}",
        headers=headers,
    )
    assert booked_seat.status_code == 409
    assert booked_seat.json()["error"]["code"] == "SEAT_CURRENTLY_BOOKED"

    with SessionLocal.begin() as session:
        assignment = session.get(BookingSeat, (booking_id, seats[("A", 1)]))
        persisted_booking = session.get(Booking, booking_id)
        persisted_event = session.get(Event, event_id)
        assert assignment is not None
        assert persisted_booking is not None
        assert persisted_event is not None
        assignment.released_at = max(
            datetime.now(timezone.utc),
            assignment.assigned_at + timedelta(microseconds=1),
        )
        persisted_booking.status = BookingStatus.CANCELLED
        persisted_event.available_seats += 1

    retired = client.delete(
        f"{event_url}/seats/{seats[('A', 1)]}",
        headers=headers,
    )
    assert retired.status_code == 200
    assert retired.json() == {
        "seat_id": str(seats[("A", 1)]),
        "retired": True,
        "available_seats": 2,
    }
    reactivated = client.put(
        f"{event_url}/seats",
        json=seat_layout_payload(("A", 1), ("A", 2)),
        headers=headers,
    )
    assert reactivated.status_code == 409
    assert reactivated.json()["error"]["code"] == "SEAT_RETIRED"

    third_seat_id = seats[("A", 3)]
    removed = client.delete(f"{event_url}/seats/{third_seat_id}", headers=headers)
    assert removed.status_code == 200
    assert removed.json()["retired"] is False
    final_layout = client.get(f"{event_url}/seats").json()
    final_statuses = {
        (seat["row_label"], seat["seat_number"]): seat["status"]
        for seat in final_layout["seats"]
    }
    assert final_statuses == {("A", 1): "retired", ("A", 2): "available"}


def test_assigned_seat_booking_and_cancellation_are_atomic(
    client: TestClient,
    cleanup_data: dict[str, list],
) -> None:
    _, admin_token = create_account(cleanup_data, UserRole.ADMIN)
    _, customer_token = create_account(cleanup_data)
    event = create_event(client, admin_token, cleanup_data, event_payload(seats=0))
    event_url = f"/api/events/{event['id']}"
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    customer_headers = {"Authorization": f"Bearer {customer_token}"}
    layout = client.put(
        f"{event_url}/seats",
        json=seat_layout_payload(("A", 1), ("A", 2), ("B", 1)),
        headers=admin_headers,
    )
    assert layout.status_code == 200
    seat_ids = {
        (seat["row_label"], seat["seat_number"]): seat["id"]
        for seat in layout.json()["seats"]
    }

    booking = client.post(
        f"{event_url}/book",
        json={"seat_ids": [seat_ids[("A", 1)], seat_ids[("A", 2)]]},
        headers=customer_headers,
    )
    assert booking.status_code == 201
    booking_record = booking.json()
    assert booking_record["tickets"] == 2
    assert booking_record["total_price"] == "51.00"
    assert {
        f"{seat['row_label']}{seat['seat_number']}"
        for seat in booking_record["seats"]
    } == {"A1", "A2"}
    assert client.get(f"{event_url}/seats").json()["seats"][0]["status"] == "booked"

    unavailable = client.post(
        f"{event_url}/book",
        json={"seat_ids": [seat_ids[("A", 1)]]},
        headers=customer_headers,
    )
    assert unavailable.status_code == 409
    assert unavailable.json()["error"]["code"] == "SEAT_UNAVAILABLE"

    cancelled = client.post(
        f"/api/bookings/{booking_record['id']}/cancel",
        headers=customer_headers,
    )
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "cancelled"
    assert cancelled.json()["tickets_restored"] == 2
    assert cancelled.json()["available_seats"] == 3
    assert all(
        seat["status"] == "available"
        for seat in client.get(f"{event_url}/seats").json()["seats"]
    )

    my_bookings = client.get("/api/bookings/me", headers=customer_headers)
    assert my_bookings.status_code == 200
    persisted = next(item for item in my_bookings.json() if item["id"] == booking_record["id"])
    assert persisted["status"] == "cancelled"
    assert {f"{seat['row_label']}{seat['seat_number']}" for seat in persisted["seats"]} == {
        "A1",
        "A2",
    }


def test_unbooked_event_with_seat_layout_can_be_deleted(
    client: TestClient,
    cleanup_data: dict[str, list],
) -> None:
    _, admin_token = create_account(cleanup_data, UserRole.ADMIN)
    event = create_event(client, admin_token, cleanup_data)
    headers = {"Authorization": f"Bearer {admin_token}"}
    configured = client.put(
        f"/api/events/{event['id']}/seats",
        json=seat_layout_payload(("A", 1)),
        headers=headers,
    )
    assert configured.status_code == 200

    deleted = client.delete(f"/api/events/{event['id']}", headers=headers)

    assert deleted.status_code == 204

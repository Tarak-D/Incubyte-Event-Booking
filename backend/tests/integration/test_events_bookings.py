from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from threading import Barrier
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, func, select

from app.core.security import create_access_token, hash_password
from app.db.session import SessionLocal
from app.main import app
from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.models.user import User, UserRole


@pytest.fixture
def cleanup_data() -> Iterator[dict[str, list]]:
    data: dict[str, list] = {"emails": [], "event_ids": []}
    yield data
    with SessionLocal.begin() as session:
        event_ids = data["event_ids"]
        emails = data["emails"]
        if event_ids:
            session.execute(delete(Booking).where(Booking.event_id.in_(event_ids)))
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
    payload = event_payload(code="  city-2027-01  ")

    created = create_event(client, admin_token, cleanup_data, payload)

    assert created["event_code"] == "CITY-2027-01"
    assert created["available_seats"] == 12
    listed = client.get("/api/events")
    assert listed.status_code == 200
    assert created["id"] in {event["id"] for event in listed.json()}

    searched = client.get(
        "/api/events/search?name=music&venue=central&category=MUSIC"
    )
    assert searched.status_code == 200
    assert created["id"] in {event["id"] for event in searched.json()}

    updated_payload = {
        **payload,
        "event_code": "CITY-2027-02",
        "ticket_price": "31.00",
        "available_seats": 20,
    }
    updated = client.put(
        f"/api/events/{created['id']}",
        json=updated_payload,
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert updated.status_code == 200
    assert updated.json()["event_code"] == "CITY-2027-02"
    assert updated.json()["ticket_price"] == "31.00"
    assert updated.json()["available_seats"] == 20

    deleted = client.delete(
        f"/api/events/{created['id']}",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert deleted.status_code == 204
    assert client.get("/api/events").json() == []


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
    event = create_event(
        client,
        admin_token,
        cleanup_data,
        event_payload(code="UNIQUE-EVENT"),
    )
    second_event = create_event(
        client,
        admin_token,
        cleanup_data,
        event_payload(code="ANOTHER-EVENT"),
    )
    duplicate = client.post(
        "/api/events",
        json=event_payload(code="unique-event"),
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
    event = create_event(
        client,
        admin_token,
        cleanup_data,
        event_payload(
            code="SEARCH-EXACT",
            event_datetime=datetime(2027, 5, 12, 18, tzinfo=timezone.utc),
            price="42.50",
        ),
    )
    response = client.get(
        "/api/events/search?start_date=2027-05-12&end_date=2027-05-12"
        "&min_price=40&max_price=45&name=festival"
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
    assert client.get("/api/events").json()[0]["available_seats"] == 1

    past = create_event(
        client,
        admin_token,
        cleanup_data,
        event_payload(
            code="PAST-TEST",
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

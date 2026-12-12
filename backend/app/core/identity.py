def normalize_email(email: str) -> str:
    return email.strip().casefold()


def normalize_event_code(event_code: str) -> str:
    return event_code.strip().upper()

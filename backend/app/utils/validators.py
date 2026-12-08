import re

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")

def validate_email(email: str) -> bool:
    if not email or not isinstance(email, str):
        return False
    return bool(EMAIL_REGEX.match(email.strip()))

def validate_password(password: str) -> tuple[bool, str]:
    if not password or len(password) < 6:
        return False, "Password must be at least 6 characters long"
    return True, ""

def validate_rfid_uid(uid: str) -> tuple[bool, str]:
    if not uid or not isinstance(uid, str):
        return False, "Card UID cannot be empty"
    cleaned = uid.strip().upper()
    if len(cleaned) < 4 or len(cleaned) > 20:
        return False, "Card UID must be between 4 and 20 characters"
    return True, cleaned

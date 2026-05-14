import re
import bleach
from email_validator import validate_email, EmailNotValidError


PASSWORD_REGEX = re.compile(
    r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&_\-#])[A-Za-z\d@$!%*?&_\-#]{10,128}$"
)

VALID_ROLES = {"student", "admin", "staff"}
VALID_STATUSES = {"pending", "approved", "rejected", "active", "completed"}


def clean_text(value, max_length=255):
    if value is None:
        return ""

    cleaned = bleach.clean(str(value), tags=[], strip=True)
    return cleaned.strip()[:max_length]


def normalise_email(email):
    try:
        result = validate_email(email, check_deliverability=False)
        return result.normalized.lower()
    except EmailNotValidError:
        raise ValueError("Invalid email address")


def validate_password(password):
    if not password:
        return False

    return bool(PASSWORD_REGEX.match(password))


def password_requirements_message():
    return (
        "Password must be 10-128 characters and include at least one uppercase letter, "
        "one lowercase letter, one number, and one special character (@ $ ! % * ? & _ - #)."
    )


def validate_role(role):
    return role in VALID_ROLES


def validate_status(status):
    return status in VALID_STATUSES

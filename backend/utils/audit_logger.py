from flask import request
from models import db
from models.audit import AuditLog


def log_event(event_type: str,
              user_id: int = None,
              event_detail: str = None,
              resource_type: str = None,
              resource_id: int = None,
              success: bool = True):
    """
    Create an immutable audit log entry.
    Safe to call from any request context.
    """
    try:
        ip = request.headers.get("X-Forwarded-For", request.remote_addr)
        if ip and "," in ip:
            ip = ip.split(",")[0].strip()  # take first (client) IP from chain
        ua = request.headers.get("User-Agent", "")[:512]
    except RuntimeError:
        ip, ua = None, None

    entry = AuditLog(
        user_id=user_id,
        event_type=event_type,
        event_detail=event_detail,
        ip_address=ip,
        user_agent=ua,
        resource_type=resource_type,
        resource_id=resource_id,
        success=success,
    )
    db.session.add(entry)
    db.session.commit()

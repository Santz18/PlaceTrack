from datetime import datetime, timezone
from . import db


class AuditLog(db.Model):
    """
    Immutable audit trail — rows are never updated or deleted.
    Captures every security-relevant event in the system.
    """
    __tablename__ = "audit_logs"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True, index=True)
    event_type = db.Column(db.String(100), nullable=False, index=True)
    event_detail = db.Column(db.Text, nullable=True)
    ip_address = db.Column(db.String(45), nullable=True)   # supports IPv6
    user_agent = db.Column(db.String(512), nullable=True)
    resource_type = db.Column(db.String(100), nullable=True)
    resource_id = db.Column(db.Integer, nullable=True)
    success = db.Column(db.Boolean, default=True, nullable=False)
    timestamp = db.Column(db.DateTime,
                          default=lambda: datetime.now(timezone.utc),
                          nullable=False,
                          index=True)

    user = db.relationship("User", back_populates="audit_logs")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "user_email": self.user.email if self.user else "system",
            "event_type": self.event_type,
            "event_detail": self.event_detail,
            "ip_address": self.ip_address,
            "resource_type": self.resource_type,
            "resource_id": self.resource_id,
            "success": self.success,
            "timestamp": self.timestamp.isoformat(),
        }

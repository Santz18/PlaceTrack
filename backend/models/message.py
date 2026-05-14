from datetime import datetime, timezone
from . import db


class Message(db.Model):
    """Internal messages between students and admin/placement staff."""
    __tablename__ = "messages"

    id = db.Column(db.Integer, primary_key=True)
    sender_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    recipient_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True, index=True)
    recipient_role = db.Column(db.String(20), nullable=True, index=True)
    placement_id = db.Column(db.Integer, db.ForeignKey("placements.id"), nullable=True, index=True)

    subject = db.Column(db.String(255), nullable=False)
    body = db.Column(db.Text, nullable=False)
    is_read = db.Column(db.Boolean, default=False, nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    sender = db.relationship("User", foreign_keys=[sender_id])
    recipient = db.relationship("User", foreign_keys=[recipient_id])
    placement = db.relationship("Placement")

    def to_dict(self):
        return {
            "id": self.id,
            "sender_id": self.sender_id,
            "sender_name": self.sender.full_name() if self.sender else None,
            "sender_email": self.sender.email if self.sender else None,
            "sender_role": self.sender.role if self.sender else None,
            "recipient_id": self.recipient_id,
            "recipient_name": self.recipient.full_name() if self.recipient else None,
            "recipient_email": self.recipient.email if self.recipient else None,
            "recipient_role": self.recipient_role,
            "placement_id": self.placement_id,
            "placement_company": self.placement.company if self.placement else None,
            "placement_role": self.placement.role_title if self.placement else None,
            "subject": self.subject,
            "body": self.body,
            "is_read": self.is_read,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }

from . import db
from datetime import datetime


class Placement(db.Model):
    __tablename__ = "placements"

    id = db.Column(db.Integer, primary_key=True)

    student_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)

    company = db.Column(db.String(255), nullable=False)
    role_title = db.Column(db.String(255), nullable=False)
    location = db.Column(db.String(255), nullable=True)

    start_date = db.Column(db.String(50), nullable=False)
    end_date = db.Column(db.String(50), nullable=True)

    status = db.Column(db.String(50), default="pending", nullable=False)

    supervisor_name = db.Column(db.String(255), nullable=True)
    supervisor_email = db.Column(db.String(255), nullable=True)

    # Admin review metadata
    decision_note = db.Column(db.Text, nullable=True)
    decision_by = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    decision_at = db.Column(db.DateTime, nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    student = db.relationship("User", foreign_keys=[student_id], back_populates="placements")
    decision_maker = db.relationship("User", foreign_keys=[decision_by])

    def to_dict(self):
        return {
            "id": self.id,
            "student_id": self.student_id,
            "student_name": self.student.full_name() if self.student else None,
            "student_email": self.student.email if self.student else None,
            "student_number": self.student.student_number if self.student else None,
            "company": self.company,
            "role": self.role_title,
            "role_title": self.role_title,
            "location": self.location,
            "start_date": self.start_date,
            "end_date": self.end_date,
            "status": self.status,
            "supervisor_name": self.supervisor_name,
            "supervisor_email": self.supervisor_email,
            "decision_note": self.decision_note,
            "decision_by": self.decision_by,
            "decision_by_name": self.decision_maker.full_name() if self.decision_maker else None,
            "decision_at": self.decision_at.isoformat() if self.decision_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }

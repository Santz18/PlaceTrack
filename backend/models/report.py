from datetime import datetime, timezone
from . import db


class Report(db.Model):
    __tablename__ = "reports"

    id = db.Column(db.Integer, primary_key=True)
    generated_by = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    report_type = db.Column(db.String(100), nullable=False)
    parameters = db.Column(db.Text, nullable=True)   # JSON string of filters used
    file_path = db.Column(db.String(512), nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    generator = db.relationship("User", foreign_keys=[generated_by])

    def to_dict(self):
        return {
            "id": self.id,
            "generated_by": self.generated_by,
            "generator_name": f"{self.generator.first_name} {self.generator.last_name}" if self.generator else None,
            "report_type": self.report_type,
            "parameters": self.parameters,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }

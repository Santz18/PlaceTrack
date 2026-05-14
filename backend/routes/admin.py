from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt, get_jwt_identity
from datetime import datetime, timezone

from models import db
from models.user import User
from models.placement import Placement
from utils.validators import clean_text, validate_status

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


def require_admin():
    claims = get_jwt()
    return claims.get("role") == "admin"


@admin_bp.get("/placements")
@jwt_required()
def all_placements():
    if not require_admin():
        return jsonify({"error": "Admin access only."}), 403

    placements = Placement.query.order_by(Placement.created_at.desc()).all()
    return jsonify([p.to_dict() for p in placements]), 200


@admin_bp.post("/update-status")
@jwt_required()
def update_status():
    if not require_admin():
        return jsonify({"error": "Admin access only."}), 403

    data = request.get_json(silent=True) or {}

    placement_id = data.get("id")
    status = clean_text(data.get("status"), 50).lower()
    decision_note = clean_text(data.get("decision_note"), 1000)

    if not placement_id:
        return jsonify({"error": "Placement ID is required."}), 400

    if not validate_status(status):
        return jsonify({"error": "Invalid placement status."}), 400

    placement = Placement.query.get(placement_id)

    if not placement:
        return jsonify({"error": "Placement not found."}), 404

    placement.status = status
    placement.decision_note = decision_note or None
    placement.decision_by = int(get_jwt_identity())
    placement.decision_at = datetime.now(timezone.utc)
    db.session.commit()

    return jsonify({
        "message": f"Placement status updated to {status}.",
        "placement": placement.to_dict()
    }), 200


@admin_bp.get("/students")
@jwt_required()
def all_students():
    if not require_admin():
        return jsonify({"error": "Admin access only."}), 403

    students = User.query.filter_by(role="student").order_by(User.last_name.asc()).all()

    return jsonify([student.to_dict() for student in students]), 200


@admin_bp.get("/stats")
@jwt_required()
def stats():
    if not require_admin():
        return jsonify({"error": "Admin access only."}), 403

    placements = Placement.query.all()

    return jsonify({
        "total": len(placements),
        "pending": len([p for p in placements if p.status == "pending"]),
        "approved": len([p for p in placements if p.status == "approved"]),
        "rejected": len([p for p in placements if p.status == "rejected"]),
        "active": len([p for p in placements if p.status == "active"]),
        "completed": len([p for p in placements if p.status == "completed"]),
    }), 200

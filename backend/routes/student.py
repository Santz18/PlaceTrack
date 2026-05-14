from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt

from models import db
from models.placement import Placement
from utils.validators import clean_text

student_bp = Blueprint("student", __name__, url_prefix="/api/student")


def require_student():
    claims = get_jwt()
    return claims.get("role") == "student"


@student_bp.get("/placements")
@jwt_required()
def my_placements():
    if not require_student():
        return jsonify({"error": "Student access only."}), 403

    user_id = int(get_jwt_identity())

    placements = (
        Placement.query
        .filter_by(student_id=user_id)
        .order_by(Placement.created_at.desc())
        .all()
    )

    return jsonify([p.to_dict() for p in placements]), 200


@student_bp.post("/placements")
@jwt_required()
def create_placement():
    if not require_student():
        return jsonify({"error": "Student access only."}), 403

    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}

    company = clean_text(data.get("company"), 255)
    role_title = clean_text(data.get("role") or data.get("role_title"), 255)
    location = clean_text(data.get("location"), 255)
    start_date = clean_text(data.get("start_date"), 50)
    end_date = clean_text(data.get("end_date"), 50)
    supervisor_name = clean_text(data.get("supervisor_name"), 255)
    supervisor_email = clean_text(data.get("supervisor_email"), 255)

    if not company or not role_title or not start_date:
        return jsonify({"error": "Company, role and start date are required."}), 400

    placement = Placement(
        student_id=user_id,
        company=company,
        role_title=role_title,
        location=location,
        start_date=start_date,
        end_date=end_date,
        supervisor_name=supervisor_name,
        supervisor_email=supervisor_email,
        status="pending",
    )

    db.session.add(placement)
    db.session.commit()

    return jsonify({
        "message": "Placement submitted for admin review.",
        "placement": placement.to_dict()
    }), 201

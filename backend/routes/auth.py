from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from datetime import datetime

from models import db
from models.user import User
from utils.validators import (
    clean_text,
    normalise_email,
    validate_password,
    password_requirements_message,
)

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}

    first_name = clean_text(data.get("first_name"), 100)
    last_name = clean_text(data.get("last_name"), 100)
    student_number = clean_text(
        data.get("student_number") or data.get("student_id"),
        50
    )
    password = data.get("password", "")

    try:
        email = normalise_email(data.get("email", ""))
    except ValueError as error:
        return jsonify({"error": str(error)}), 400

    if not first_name or not last_name or not student_number or not email or not password:
        return jsonify({"error": "All registration fields are required."}), 400

    if not validate_password(password):
        return jsonify({"error": password_requirements_message()}), 400

    existing_email = User.query.filter_by(email=email).first()
    if existing_email:
        return jsonify({"error": "An account with this email already exists."}), 409

    existing_student = User.query.filter_by(student_number=student_number).first()
    if existing_student:
        return jsonify({"error": "An account with this student number already exists."}), 409

    user = User(
        email=email,
        role="student",
        first_name=first_name,
        last_name=last_name,
        student_number=student_number,
    )
    user.set_password(password)

    db.session.add(user)
    db.session.commit()

    return jsonify({
        "message": "Student account created successfully.",
        "user": user.to_dict()
    }), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}

    try:
        email = normalise_email(data.get("email", ""))
    except ValueError:
        return jsonify({"error": "Invalid email or password."}), 401

    password = data.get("password", "")
    user = User.query.filter_by(email=email).first()

    if not user:
        return jsonify({"error": "Invalid email or password."}), 401

    if not user.is_active:
        return jsonify({"error": "This account has been deactivated."}), 403

    if user.is_locked:
        return jsonify({"error": "This account is locked due to failed login attempts."}), 403

    if not user.check_password(password):
        user.failed_login_attempts += 1

        if user.failed_login_attempts >= 5:
            user.is_locked = True
            db.session.commit()
            return jsonify({"error": "Account locked after 5 failed login attempts."}), 403

        db.session.commit()
        remaining = 5 - user.failed_login_attempts
        return jsonify({
            "error": f"Invalid email or password. {remaining} attempts remaining."
        }), 401

    user.failed_login_attempts = 0
    user.last_login = datetime.utcnow()
    db.session.commit()

    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={
            "role": user.role,
            "email": user.email
        }
    )

    return jsonify({
        "message": "Login successful.",
        "token": access_token,
        "user": user.to_dict()
    }), 200


@auth_bp.get("/me")
@jwt_required()
def me():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)

    if not user:
        return jsonify({"error": "User not found."}), 404

    return jsonify({"user": user.to_dict()}), 200

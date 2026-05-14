from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from sqlalchemy import or_

from models import db
from models.user import User
from models.placement import Placement
from models.message import Message
from utils.validators import clean_text

messages_bp = Blueprint("messages", __name__, url_prefix="/api/messages")
STAFF_ROLES = {"admin", "staff"}


def current_user_and_role():
    user_id = int(get_jwt_identity())
    claims = get_jwt()
    role = claims.get("role", "")
    user = User.query.get(user_id)
    return user, role


@messages_bp.get("")
@jwt_required()
def list_messages():
    user, role = current_user_and_role()

    if not user:
        return jsonify({"error": "User not found."}), 404

    query = Message.query

    if role == "student":
        query = query.filter(
            or_(
                Message.sender_id == user.id,
                Message.recipient_id == user.id,
            )
        )
    elif role in STAFF_ROLES:
        # Admins/placement staff can see the full communication queue.
        query = query
    else:
        return jsonify({"error": "Insufficient permissions."}), 403

    messages = query.order_by(Message.created_at.desc()).all()
    return jsonify([message.to_dict() for message in messages]), 200


@messages_bp.post("")
@jwt_required()
def create_message():
    user, role = current_user_and_role()

    if not user:
        return jsonify({"error": "User not found."}), 404

    data = request.get_json(silent=True) or {}

    subject = clean_text(data.get("subject"), 255)
    body = clean_text(data.get("body"), 2000)
    placement_id = data.get("placement_id")
    recipient_id = data.get("recipient_id")
    recipient_role = clean_text(data.get("recipient_role") or "admin", 20).lower()

    if not subject or not body:
        return jsonify({"error": "Subject and message are required."}), 400

    placement = None
    if placement_id:
        placement = Placement.query.get(placement_id)
        if not placement:
            return jsonify({"error": "Placement not found."}), 404
        if role == "student" and placement.student_id != user.id:
            return jsonify({"error": "You can only message about your own placement."}), 403

    recipient = None
    if recipient_id:
        recipient = User.query.get(recipient_id)
        if not recipient:
            return jsonify({"error": "Recipient not found."}), 404

        if role == "student" and recipient.role not in STAFF_ROLES:
            return jsonify({"error": "Students can only message admin or placement staff."}), 403

        if role in STAFF_ROLES and recipient.role != "student":
            return jsonify({"error": "Admin messages from this dashboard must be sent to a student."}), 403

        recipient_role = recipient.role
    elif role in STAFF_ROLES:
        return jsonify({"error": "Choose a student recipient before sending."}), 400
    elif role == "student":
        # A student can send to the admin/placement staff queue without choosing one named admin.
        recipient_role = "admin" if recipient_role not in STAFF_ROLES else recipient_role
    else:
        return jsonify({"error": "Insufficient permissions."}), 403

    message = Message(
        sender_id=user.id,
        recipient_id=recipient.id if recipient else None,
        recipient_role=recipient_role,
        placement_id=placement.id if placement else None,
        subject=subject,
        body=body,
    )

    db.session.add(message)
    db.session.commit()

    return jsonify({
        "message": "Message sent successfully.",
        "item": message.to_dict(),
    }), 201


@messages_bp.patch("/<int:message_id>/read")
@jwt_required()
def mark_message_read(message_id):
    user, role = current_user_and_role()
    message = Message.query.get(message_id)

    if not message:
        return jsonify({"error": "Message not found."}), 404

    if role == "student" and message.recipient_id != user.id:
        return jsonify({"error": "You can only mark your own received messages as read."}), 403

    if role not in STAFF_ROLES and role != "student":
        return jsonify({"error": "Insufficient permissions."}), 403

    message.is_read = True
    db.session.commit()

    return jsonify({"message": "Message marked as read.", "item": message.to_dict()}), 200

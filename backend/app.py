from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from sqlalchemy import text

from config import Config
from models import db
from models.user import User
from models.placement import Placement
from models.audit import AuditLog
from models.report import Report
from models.message import Message

from routes.auth import auth_bp
from routes.student import student_bp
from routes.admin import admin_bp
from routes.messages import messages_bp

from middleware.security import apply_security_headers


def ensure_schema(app):
    """
    Create new tables and add the simple new placement columns to existing SQLite demo DBs.
    Flask-SQLAlchemy create_all() creates missing tables, but it does not add columns to
    existing tables, so this keeps your already-working database compatible.
    """
    with app.app_context():
        db.create_all()

        with db.engine.connect() as connection:
            placement_columns = {
                row[1] for row in connection.execute(text("PRAGMA table_info(placements)"))
            }

            migrations = []
            if "decision_note" not in placement_columns:
                migrations.append("ALTER TABLE placements ADD COLUMN decision_note TEXT")
            if "decision_by" not in placement_columns:
                migrations.append("ALTER TABLE placements ADD COLUMN decision_by INTEGER")
            if "decision_at" not in placement_columns:
                migrations.append("ALTER TABLE placements ADD COLUMN decision_at DATETIME")

            for migration in migrations:
                connection.execute(text(migration))

            connection.commit()


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    CORS(app, resources={r"/api/*": {"origins": "*"}})

    db.init_app(app)
    JWTManager(app)

    Limiter(
        get_remote_address,
        app=app,
        default_limits=["200 per day", "80 per hour"],
        storage_uri="memory://"
    )

    app.register_blueprint(auth_bp)
    app.register_blueprint(student_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(messages_bp)

    @app.get("/")
    def home():
        return jsonify({
            "message": "PlacementTrack API is running",
            "status": "ok"
        })

    @app.get("/api/security-centre")
    def security_centre():
        return jsonify({
            "features": [
                {
                    "title": "JWT authentication",
                    "description": "After login, the backend issues a signed access token. Protected API calls must include that token in the Authorization header."
                },
                {
                    "title": "Role-based access control",
                    "description": "Student and admin routes check the role stored in the JWT claims before returning protected placement data."
                },
                {
                    "title": "Password hashing",
                    "description": "Passwords are hashed with bcrypt before storage, so the database does not store plain-text passwords."
                },
                {
                    "title": "Input validation and sanitisation",
                    "description": "Form input is cleaned and key values such as email, password and placement status are validated on the backend."
                },
                {
                    "title": "Account lockout",
                    "description": "Repeated failed login attempts lock the account, reducing brute-force risk during authentication."
                },
                {
                    "title": "Security headers",
                    "description": "Responses include defensive headers such as X-Frame-Options, X-Content-Type-Options, Referrer-Policy and Permissions-Policy."
                }
            ]
        }), 200

    @app.errorhandler(400)
    def bad_request(error):
        return jsonify({"error": "Bad request."}), 400

    @app.errorhandler(404)
    def not_found(error):
        return jsonify({"error": "Route not found."}), 404

    @app.errorhandler(405)
    def method_not_allowed(error):
        return jsonify({"error": "Method not allowed."}), 405

    @app.errorhandler(500)
    def internal_error(error):
        db.session.rollback()
        return jsonify({
            "error": "Internal server error. Check Flask terminal traceback."
        }), 500

    @app.after_request
    def headers(response):
        return apply_security_headers(response)

    ensure_schema(app)

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(debug=True)

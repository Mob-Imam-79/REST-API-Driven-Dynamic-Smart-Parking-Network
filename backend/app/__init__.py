from flask import Flask, jsonify
from app.config import Config
from app.extensions import db, jwt, cors, migrate

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Initialize extensions
    db.init_app(app)
    jwt.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": "*"}})
    migrate.init_app(app, db)

    # Register blueprints with API prefix /api/v1
    from app.routes import (
        auth_bp,
        dashboard_bp,
        parking_bp,
        devices_bp,
        rfid_bp,
        sessions_bp,
        analytics_bp,
        health_bp,
        demo_bp,
    )

    app.register_blueprint(auth_bp, url_prefix="/api/v1/auth")
    app.register_blueprint(dashboard_bp, url_prefix="/api/v1/dashboard")
    app.register_blueprint(parking_bp, url_prefix="/api/v1/parking")
    app.register_blueprint(devices_bp, url_prefix="/api/v1/devices")
    app.register_blueprint(rfid_bp, url_prefix="/api/v1/rfid")
    app.register_blueprint(sessions_bp, url_prefix="/api/v1/sessions")
    app.register_blueprint(analytics_bp, url_prefix="/api/v1/analytics")
    app.register_blueprint(health_bp, url_prefix="/api/v1/health")
    app.register_blueprint(demo_bp, url_prefix="/api/v1/demo")

    # Error handlers
    @app.errorhandler(404)
    def handle_404(e):
        return jsonify({"success": False, "message": "Resource not found"}), 404

    @app.errorhandler(405)
    def handle_405(e):
        return jsonify({"success": False, "message": "Method not allowed"}), 405

    @app.errorhandler(500)
    def handle_500(e):
        return jsonify({"success": False, "message": "Internal server error"}), 500

    # JWT Error handlers
    @jwt.unauthorized_loader
    def unauthorized_callback(callback):
        return jsonify({"success": False, "message": "Missing or invalid authorization token"}), 401

    @jwt.invalid_token_loader
    def invalid_token_callback(callback):
        return jsonify({"success": False, "message": "Invalid token"}), 401

    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        return jsonify({"success": False, "message": "Token has expired"}), 401

    return app

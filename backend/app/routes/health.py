from flask import Blueprint
from datetime import datetime, timezone
from sqlalchemy import text
from app.extensions import db
from app.utils.responses import success_response, error_response

health_bp = Blueprint("health", __name__)

@health_bp.route("", methods=["GET"])
def health():
    return success_response(
        data={
            "status": "healthy",
            "service": "Smart Parking API",
            "version": "1.0.0",
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
        message="System operating normally"
    )

@health_bp.route("/database", methods=["GET"])
def health_database():
    try:
        db.session.execute(text("SELECT 1"))
        return success_response(
            data={"database": "connected", "engine": db.engine.name},
            message="Database connection verified"
        )
    except Exception as e:
        return error_response(
            message=f"Database connection failed: {str(e)}",
            status_code=500
        )

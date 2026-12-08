from flask import Blueprint, request
from flask_jwt_extended import jwt_required
from app.services.analytics_service import AnalyticsService
from app.utils.responses import success_response

dashboard_bp = Blueprint("dashboard", __name__)

@dashboard_bp.route("/overview", methods=["GET"])
def overview():
    data = AnalyticsService.get_dashboard_overview()
    return success_response(data=data)

@dashboard_bp.route("/recent-activity", methods=["GET"])
def recent_activity():
    limit = request.args.get("limit", default=15, type=int)
    event_type = request.args.get("event_type", default=None, type=str)
    activities = AnalyticsService.get_recent_activity(limit=limit, event_type=event_type)
    return success_response(data=activities)

@dashboard_bp.route("/analytics", methods=["GET"])
def dashboard_analytics():
    trends = AnalyticsService.get_occupancy_trends()
    overview = AnalyticsService.get_dashboard_overview()
    return success_response(data={
        "overview": overview,
        "trends": trends,
    })

import os
from functools import wraps
from flask import request
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from app.extensions import db
from app.models.user import User
from app.models.device import Device
from app.utils.responses import error_response

def role_required(*allowed_roles):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            user_id = get_jwt_identity()
            user = db.session.get(User, int(user_id)) if user_id else None
            if not user or not user.is_active:
                return error_response("User account is inactive or not found", status_code=403)
            if user.role not in allowed_roles and user.role != "Super Admin":
                return error_response(f"Access denied: Requires one of {allowed_roles}", status_code=403)
            return fn(*args, **kwargs)
        return wrapper
    return decorator

def device_auth_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        api_key = request.headers.get("X-API-Key")
        device_uid = request.headers.get("X-Device-UID")
        
        if not device_uid and request.is_json:
            data = request.get_json(silent=True) or {}
            device_uid = data.get("device_id") or data.get("device_uid")
            if not api_key:
                api_key = data.get("api_key")

        if not device_uid:
            device_uid = kwargs.get("device_id")

        if not device_uid:
            return error_response("Device UID is required for device authentication", status_code=401)

        device = Device.query.filter_by(device_uid=device_uid).first()
        if not device:
            return error_response(f"Device '{device_uid}' not recognized", status_code=401)

        if api_key:
            if not device.check_api_key(api_key):
                master_key = os.getenv("DEVICE_MASTER_API_KEY", "")
                if not master_key or api_key != master_key:
                    return error_response("Invalid device API key", status_code=401)

        request.device = device
        return fn(*args, **kwargs)
    return wrapper

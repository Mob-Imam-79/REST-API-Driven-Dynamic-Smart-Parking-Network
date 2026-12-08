from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.extensions import db
from app.models.user import User
from app.utils.responses import success_response, error_response
from app.utils.validators import validate_email, validate_password
from flask_jwt_extended import (
    create_access_token,
    create_refresh_token,
)

auth_bp = Blueprint("auth", __name__)

@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")
    role = data.get("role", "Operator")

    if not name:
        return error_response("Name is required", status_code=400)
    if not validate_email(email):
        return error_response("A valid email address is required", status_code=400)
    
    valid_pass, pass_err = validate_password(password)
    if not valid_pass:
        return error_response(pass_err, status_code=400)

    if User.query.filter_by(email=email).first():
        return error_response("An account with this email already exists", status_code=409)

    valid_roles = ["Super Admin", "Parking Administrator", "Operator"]
    if role not in valid_roles:
        role = "Operator"

    user = User(name=name, email=email, role=role, is_active=True)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()

    access_token = create_access_token(identity=str(user.id))
    refresh_token = create_refresh_token(identity=str(user.id))

    return success_response(
        data={
            "user": user.to_dict(),
            "access_token": access_token,
            "refresh_token": refresh_token,
        },
        message="User registered successfully",
        status_code=201,
    )

@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return error_response("Email and password are required", status_code=400)

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return error_response("Invalid email or password", status_code=401)

    if not user.is_active:
        return error_response("Account has been deactivated. Contact an administrator.", status_code=403)

    access_token = create_access_token(identity=str(user.id))
    refresh_token = create_refresh_token(identity=str(user.id))

    return success_response(
        data={
            "user": user.to_dict(),
            "access_token": access_token,
            "refresh_token": refresh_token,
        },
        message="Login successful",
    )

@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def me():
    user_id = get_jwt_identity()
    user = db.session.get(User, int(user_id)) if user_id else None
    if not user:
        return error_response("User not found", status_code=404)
    return success_response(data={"user": user.to_dict()})

@auth_bp.route("/refresh", methods=["POST"])
@jwt_required(refresh=True)
def refresh():
    identity = get_jwt_identity()
    access_token = create_access_token(identity=identity)
    return success_response(data={"access_token": access_token})

@auth_bp.route("/logout", methods=["POST"])
@jwt_required()
def logout():
    return success_response(message="Logged out successfully")

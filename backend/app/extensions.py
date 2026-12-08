from typing import Any
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from flask_cors import CORS
from flask_migrate import Migrate


class ModelInitMixin:
    """Provides explicit typed kwargs constructor for IDE/type-checker compatibility."""

    def __init__(self, **kwargs: Any) -> None:
        super().__init__(**kwargs)


db = SQLAlchemy()
jwt = JWTManager()
cors = CORS()
migrate = Migrate()

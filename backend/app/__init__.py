
from flask import Flask
from flask_smorest import Api
from flask_migrate import Migrate
from flask_jwt_extended import JWTManager
from flask_cors import CORS
from .models import db
from .auth import blp as auth_blueprint

def create_app():
    app = Flask(__name__)

    # 1. Configuration
    # We use SQLite for now. 'cgn.db' will appear in your backend folder.
    app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///cgn.db"
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    # JWT Configuration
    app.config["JWT_SECRET_KEY"] = "super-secret-key-change-this-in-production"
    
    # API Documentation Config (Swagger UI)
    app.config["API_TITLE"] = "CGN Asset Management API"
    app.config["API_VERSION"] = "v1"
    app.config["OPENAPI_VERSION"] = "3.0.3"
    app.config["OPENAPI_URL_PREFIX"] = "/"
    app.config["OPENAPI_SWAGGER_UI_PATH"] = "/swagger-ui"
    app.config["OPENAPI_SWAGGER_UI_URL"] = "https://cdn.jsdelivr.net/npm/swagger-ui-dist/"

    # 2. Initialize Extensions
    db.init_app(app)
    Migrate(app, db)
    CORS(app) # Allows Frontend (Port 5173) to talk to Backend (Port 5000)
    jwt= JWTManager(app)
    
    api = Api(app)
    api.register_blueprint(auth_blueprint)
    # 3. Create Tables (Temporary for dev)
    with app.app_context():
        db.create_all()

    return app
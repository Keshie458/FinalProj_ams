from flask import Flask
from flask_smorest import Api
from flask_migrate import Migrate
from flask_jwt_extended import JWTManager
from flask_cors import CORS
import os
from werkzeug.security import generate_password_hash

# Import your local modules
from .models import db, User, AssetCategory
from .auth import blp as auth_blueprint
from .assets import blp as assets_blueprint 
from .reports import reports_blp as reports_blueprint

def create_app():   
    app = Flask(__name__)

    # 1. Configuration
    app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///cgn.db"
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY", "FORCE_RESET_DECEMBER_10_2025")
    
    # API Documentation Config (Swagger UI)
    app.config["API_TITLE"] = "CGN Asset Management API"
    app.config["API_VERSION"] = "v1"
    app.config["OPENAPI_VERSION"] = "3.0.3"
    app.config["OPENAPI_URL_PREFIX"] = "/"
    app.config["OPENAPI_SWAGGER_UI_PATH"] = "/swagger-ui"
    app.config["OPENAPI_SWAGGER_UI_URL"] = "https://cdn.jsdelivr.net/npm/swagger-ui-dist/"

    # Initialize extensions
    db.init_app(app)
    Migrate(app, db)
    CORS(app)
    JWTManager(app)

    api = Api(app)
    api.register_blueprint(auth_blueprint)
    api.register_blueprint(assets_blueprint)
    api.register_blueprint(reports_blueprint)
    
    # --- DATABASE SETUP ---
    # Everything inside this 'with' block stays open while we talk to the DB
    with app.app_context():
        db.create_all()
    
        # --- Super Admin Creation ---
        # NOTICE: This is indented INSIDE the function and INSIDE the context!
        admin_exists = User.query.filter_by(role="admin").first()
        
        if not admin_exists:
            print("No super admin found. Creating one now...")

            # Get credentials from environment variables or fallback defaults
            superadmin_username = os.getenv("SUPERADMIN_USERNAME", "superadmin")
            superadmin_email = os.getenv("SUPERADMIN_EMAIL", "admin@cgn.com")
            superadmin_password = os.getenv("SUPERADMIN_PASSWORD", "admin123")

            admin_user = User(
                username=superadmin_username,
                email=superadmin_email,
                password_hash=generate_password_hash(superadmin_password),
                role="admin"
            )
            db.session.add(admin_user)
            db.session.commit()
            print(f"SUPER ADMIN CREATED: {superadmin_email} / {superadmin_username}")
        else:
            print(f"Super admin already exists: {admin_exists.email}")


        # --- Default Asset Category ---
        if not AssetCategory.query.first():
            print("CREATING DEFAULT CATEGORY...")
            default_cat = AssetCategory(
                name="Electronics",
                useful_life_years=5
            )
            db.session.add(default_cat)
            db.session.commit()
            print("DEFAULT CATEGORY CREATED: Electronics (ID: 1)")
            
    
    return app
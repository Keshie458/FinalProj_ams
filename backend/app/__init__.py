from flask import Flask
from flask_smorest import Api
from flask_migrate import Migrate
from flask_jwt_extended import JWTManager
from flask_cors import CORS
import os
from werkzeug.security import generate_password_hash
from flask_apscheduler import APScheduler

# Import your local modules
from .models import db, User, AssetCategory, MaintenanceRecord
from .auth import blp as auth_blueprint
from .assets import blp as assets_blueprint 
from .maintenance import maintenance_blp as maintenance_blueprint
from .tasks import run_auto_archiving

# 🟢 FIXED IMPORTS: Only import this ONCE
from .reports import reports_blp as reports_blueprint

def create_app():   
    app = Flask(__name__)

    # 1. Configuration
    app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///cgn.db"
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY", "FORCE_RESET_DECEMBER_10_2025")
    
    # API Documentation Config
    app.config["API_TITLE"] = "CGN Asset Management API"
    app.config["API_VERSION"] = "v1"
    app.config["OPENAPI_VERSION"] = "3.0.3"
    app.config["OPENAPI_URL_PREFIX"] = "/"
    app.config["OPENAPI_SWAGGER_UI_PATH"] = "/swagger-ui"
    app.config["OPENAPI_SWAGGER_UI_URL"] = "https://cdn.jsdelivr.net/npm/swagger-ui-dist/"

    # Initialize extensions
    db.init_app(app)
    Migrate(app, db)
    CORS(app, resources={r"/*": {"origins": "*"}})
    JWTManager(app)
    
    # Initialize Scheduler
    scheduler = APScheduler()
    scheduler.init_app(app)

    api = Api(app)
    
    # 🟢 REGISTER BLUEPRINTS
    api.register_blueprint(auth_blueprint, url_prefix="/auth")
    api.register_blueprint(assets_blueprint)
    api.register_blueprint(maintenance_blueprint, url_prefix="/api/maintenance")
    
    # 🟢 FIXED REGISTRATION: Only register this once, with the prefix
    api.register_blueprint(reports_blueprint, url_prefix="/reports")
    
    with app.app_context():
        db.create_all()
    
        # --- 1. Super Admin Creation ---
        admin_exists = User.query.filter_by(role="admin").first()
        if not admin_exists:
            print("No super admin found. Creating one now...")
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
            print(f"SUPER ADMIN CREATED: {superadmin_email}")
        else:
            print(f"Super admin already exists: {admin_exists.email}")

        # --- 2. THE CATEGORY FIX ---
        try:
            print("Syncing Category Definitions...")
            correct_cats = [
                (1, "Laptops / Computers", 4),
                (2, "Printers / Scanners", 5),
                (3, "Networking / Servers", 7),
                (4, "Accessories / Peripherals", 3),
                (5, "Tablets / Mobile", 3)
            ]

            for cat_id, name, life in correct_cats:
                cat = AssetCategory.query.get(cat_id)
                if cat:
                    cat.name = name
                    cat.useful_life_years = life
                else:
                    new_cat = AssetCategory(id=cat_id, name=name, useful_life_years=life)
                    db.session.add(new_cat)
            
            db.session.commit()
            print("Database Categories Successfully Synced!")
            
        except Exception as e:
            print(f"Category Sync Warning: {e}")
            db.session.rollback()

    # --- Scheduler Task : crons for testing,
    @scheduler.task('interval', id='archive_job', hours=24)
    def auto_archive_job():
        run_auto_archiving(app)

    scheduler.start()   
            
    return app
from flask_sqlalchemy import SQLAlchemy
from datetime import date, datetime
from werkzeug.security import generate_password_hash, check_password_hash
import math

db = SQLAlchemy()

class AssetCategory(db.Model):
    __tablename__ = 'asset_categories'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), nullable=False)
    useful_life_years = db.Column(db.Integer, nullable=False)
    depreciation_rate = db.Column(db.Float, nullable=False)

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        if self.useful_life_years and not self.depreciation_rate:
            self.depreciation_rate = round(100 / self.useful_life_years, 2)


class User(db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), nullable=False, default='staff')
    logs = db.relationship('AssetLog', backref='user', lazy='select', cascade="all, delete-orphan")

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)


class Asset(db.Model):
    __tablename__ = 'assets'
    id = db.Column(db.Integer, primary_key=True)
    serial_number = db.Column(db.String(100), unique=True, nullable=False)
    asset_tag = db.Column(db.String(20), unique=True, nullable=False)
    name = db.Column(db.String(100), nullable=False)
    brand = db.Column(db.String(50), nullable=True)
    model = db.Column(db.String(50), nullable=True)

    category_id = db.Column(db.Integer, db.ForeignKey('asset_categories.id'), nullable=False)
    category = db.relationship('AssetCategory', backref='assets')

    purchase_date = db.Column(db.Date, nullable=False)
    purchase_cost = db.Column(db.Float, nullable=False)

    warranty_expiry = db.Column(db.Date, nullable=True)
    next_maintenance_date = db.Column(db.Date, nullable=True)
    status = db.Column(db.String(20), default='Available')
    location = db.Column(db.String(100), nullable=False, default='Storage')
    custodian_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    custodian = db.relationship('User', backref='assets')
    projected_retirement_date = db.Column(db.Date, nullable=True)

    maintenance_history = db.relationship('MaintenanceRecord', backref='asset', lazy='select')
    logs = db.relationship('AssetLog', backref='asset', lazy='select', cascade="all, delete-orphan")
    insurance_policy = db.relationship('InsurancePolicy', backref='asset', uselist=False, lazy='select')

    def to_dict(self):
        return {
            "id": self.id,
            "asset_tag": self.asset_tag,
            "name": self.name,
            "brand": self.brand,
            "model": self.model,
            "serial_number": self.serial_number,
            "category_id": self.category_id,
            "category_name": self.category.name if self.category else "Uncategorized",
            "location": self.location,
            "custodian": self.custodian.username if self.custodian else "Unassigned",
            "custodian_id": self.custodian_id,
            "status": self.status,
            "purchase_date": str(self.purchase_date) if self.purchase_date else None,
            "purchase_cost": self.purchase_cost
        }

    def get_estimated_lifespan_days(self):
        c_name = self.category.name.lower() if self.category else ""
        search_str = ((self.model or "") + " " + (self.name or "") + " " + c_name).lower()
        
        if any(x in search_str for x in ["phone", "iphone", "samsung", "tablet", "ipad", "pixel"]):
            return 1095 
        if any(x in search_str for x in ["laptop", "macbook", "dell", "hp", "thinkpad"]):
            return 1460 
        if any(x in search_str for x in ["server", "switch", "router", "cisco", "rack"]):
            return 2555 
        # Default -> 5 Years
        return 1825

    # 🟢 1. DYNAMIC DEPRECIATION (Updated Logic)
    @property
    def current_value(self):
        if not self.purchase_date or not self.purchase_cost:
            return 0.0
        
        lifespan_days = self.get_estimated_lifespan_days()
        lifespan_years = lifespan_days / 365.25
        
        # Double Declining Balance Rate approximation
        rate = (1 / lifespan_years) * 2 if lifespan_years > 0 else 0.4
        
        years_active = (date.today() - self.purchase_date).days / 365.25
        if years_active < 0: return self.purchase_cost

        value = self.purchase_cost * ((1 - rate) ** years_active)
        return max(0, round(value, 2))

    # 2. PREDICTIVE RISK SCORE 
    @property
    def predictive_risk_score(self):
        if not self.purchase_date: return 0

        # AGE DECAY
        days_active = (date.today() - self.purchase_date).days
        lifespan_days = self.get_estimated_lifespan_days()
        
        if days_active < 0: days_active = 0
        age_ratio = min(days_active / lifespan_days, 1.2) 
        age_score = (age_ratio ** 2) * 100 

        # REPAIR HISTORY 
        repair_penalty = 0
        if self.maintenance_history:
            repair_count = len(self.maintenance_history)
            if repair_count > 0:
                repair_penalty = 15 + (repair_count * 10) 

        # USAGE INTENSITY
        usage_penalty = 0
        search_str = ((self.model or "") + " " + (self.location or "")).lower()
        if "server" in search_str or "field" in search_str or "mobile" in search_str:
            usage_penalty = 10 
        
        final_score = (age_score * 0.7) + (repair_penalty) + (usage_penalty)
        return min(round(final_score, 1), 100)

    @property
    def prediction_status(self):
        score = self.predictive_risk_score
        if score > 80: return "CRITICAL FAILURE IMMINENT"
        if score > 50: return "High Risk - Maintenance Due"
        if score > 25: return "Moderate Wear"
        return "Optimal Health"


# ---------------------------
# 3. DEPENDENT MODELS
# ---------------------------

class MaintenanceRecord(db.Model):
    __tablename__ = 'maintenance_records'
    id = db.Column(db.Integer, primary_key=True)
    asset_id = db.Column(db.Integer, db.ForeignKey('assets.id'), nullable=False)
    reported_by_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    maintenance_type = db.Column(db.String(50), nullable=False)
    report_date = db.Column(db.Date, default=datetime.utcnow, nullable=False)
    completion_date = db.Column(db.Date, nullable=True)
    issue_description = db.Column(db.Text, nullable=False)
    technician_notes = db.Column(db.Text, nullable=True)
    cost = db.Column(db.Float, default=0.0)
    status = db.Column(db.String(20), default='Scheduled')


class AssetLog(db.Model):
    __tablename__ = 'asset_logs'
    id = db.Column(db.Integer, primary_key=True)
    asset_id = db.Column(db.Integer, db.ForeignKey('assets.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    action = db.Column(db.String(50), nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    details = db.Column(db.String(255))


class InsurancePolicy(db.Model):
    __tablename__ = 'insurance_policies'
    id = db.Column(db.Integer, primary_key=True)
    asset_id = db.Column(db.Integer, db.ForeignKey('assets.id'), unique=True, nullable=False)
    policy_number = db.Column(db.String(50), nullable=False)
    provider = db.Column(db.String(100), nullable=False)
    start_date = db.Column(db.Date, nullable=False)
    end_date = db.Column(db.Date, nullable=False)
    premium_amount = db.Column(db.Float, nullable=False)
from flask_sqlalchemy import SQLAlchemy
from datetime import date, datetime

db = SQLAlchemy()

# 1. USER MODEL (Updated with 'username')
class User(db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False) # <--- NEW: Required for Login/Register
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), nullable=False, default='staff') # 'admin', 'manager', 'staff'
    
    # Relationships
    requested_procurements = db.relationship('ProcurementRequest', backref='requester', lazy=True)
    logs = db.relationship('AssetLog', backref='performer', lazy=True) # Tracks actions done by this user


class AssetCategory(db.Model):
    __tablename__ = 'asset_categories'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), nullable=False)
    useful_life_years = db.Column(db.Integer, nullable=False)
    depreciation_rate = db.Column(db.Float, nullable=False)

    def __init__(self, **kwargs):
        super(AssetCategory, self).__init__(**kwargs)
        if self.useful_life_years and not self.depreciation_rate:
            self.depreciation_rate = round(100 / self.useful_life_years, 2)


# 2. ASSET MODEL (Updated with Brand, Model, Custodian)
class Asset(db.Model):
    __tablename__ = 'assets'
    id = db.Column(db.Integer, primary_key=True)
    
    # Identification
    serial_number = db.Column(db.String(100), unique=True, nullable=False)
    name = db.Column(db.String(100), nullable=False)
    brand = db.Column(db.String(50), nullable=True)  # <--- NEW
    model = db.Column(db.String(50), nullable=True)  # <--- NEW
    
    category_id = db.Column(db.Integer, db.ForeignKey('asset_categories.id'), nullable=False)
    category = db.relationship('AssetCategory', backref='assets')
  
    # Financials
    purchase_date = db.Column(db.Date, nullable=False)
    purchase_cost = db.Column(db.Float, nullable=False)
    
    @property
    def current_value(self):
        try:
            years_used = (date.today() - self.purchase_date).days / 365.25
            rate = self.category.depreciation_rate / 100
            value = self.purchase_cost * (1 - rate * years_used)
            return round(max(value, 0), 2)
        except:
            return 0.0

    # Status & Location
    status = db.Column(db.String(20), default='Available') # Available, Assigned, Repair, Disposed
    location = db.Column(db.String(100), nullable=False, default='Storage')
    
    # Assignment Logic
    # We use a string for Custodian because the person holding the laptop 
    # might not be a system "User" (e.g., a teacher, a driver).
    custodian = db.Column(db.String(100), nullable=True) # <--- NEW: "John Smith (HR)"
    
    projected_retirement_date = db.Column(db.Date, nullable=True)
    insurance_policy = db.relationship('InsurancePolicy', backref='asset', uselist=False, lazy=True)
    
    # Link to logs
    history = db.relationship('AssetLog', backref='asset', lazy=True)


# 3. ASSET LOG (NEW: Tracks Check In/Out & Audits)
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


class ProcurementRequest(db.Model):
    __tablename__ = 'procurement_requests'
    id = db.Column(db.Integer, primary_key=True)
    requester_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    item_name = db.Column(db.String(100), nullable=False)
    reason = db.Column(db.String(255), nullable=False)
    estimated_cost = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), default='pending') 
    approved_by = db.Column(db.Integer, nullable=True) 
    approved_at = db.Column(db.DateTime, nullable=True)


class MaintenanceRecord(db.Model):
    __tablename__ = 'maintenance_records'
    id = db.Column(db.Integer, primary_key=True)
    
    asset_id = db.Column(db.Integer, db.ForeignKey('assets.id'), nullable=False)
    
    maintenance_type = db.Column(db.String(50), nullable=False) 
    report_date = db.Column(db.Date, default=datetime.utcnow, nullable=False)
    completion_date = db.Column(db.Date, nullable=True) 
    issue_description = db.Column(db.Text, nullable=False) 
    technician_notes = db.Column(db.Text, nullable=True)   
    cost = db.Column(db.Float, default=0.0)
    status = db.Column(db.String(20), default='Scheduled') 
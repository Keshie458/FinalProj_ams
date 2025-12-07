
from flask_sqlalchemy import SQLAlchemy

# Initialize the database extension
db = SQLAlchemy()

# 1. USERS & ROLES
# We need to distinguish between 'Admin' (IT Head), 'Manager' (Approves procurement), and 'Staff'
class User(db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), nullable=False, default='staff') # 'admin', 'manager', 'staff'
    
    # Relationships
    requested_procurements = db.relationship('ProcurementRequest', backref='requester', lazy=True)

# 2. CONFIGURATION (Scalability Solution)
# Instead of hardcoding depreciation rates, we store them here.
# If government policy changes, you just update this table via the API.
class AssetCategory(db.Model):
    __tablename__ = 'asset_categories'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), nullable=False)  # e.g., "Laptops", "Furniture"
    useful_life_years = db.Column(db.Integer, nullable=False) # e.g., 3 for Laptops
    depreciation_rate = db.Column(db.Float, nullable=False) # e.g., 33.33 (percent per year)

# 3. ASSETS (The Core)
class Asset(db.Model):
    __tablename__ = 'assets'
    id = db.Column(db.Integer, primary_key=True)
    serial_number = db.Column(db.String(100), unique=True, nullable=False)
    name = db.Column(db.String(100), nullable=False)
    
    # Foreign Key to Category
    category_id = db.Column(db.Integer, db.ForeignKey('asset_categories.id'), nullable=False)
    category = db.relationship('AssetCategory', backref='assets')

    # Financials
    purchase_date = db.Column(db.Date, nullable=False)
    purchase_cost = db.Column(db.Float, nullable=False)
    
    # Status
    status = db.Column(db.String(20), default='in_use') # 'in_use', 'repair', 'disposed', 'obsolete'
    
    # Lifecycle (Auto-Calculated logic will happen in the API, not here, but we store the result)
    projected_retirement_date = db.Column(db.Date, nullable=True)

    # Relationship to Insurance (One-to-One)
    insurance_policy = db.relationship('InsurancePolicy', backref='asset', uselist=False, lazy=True)

# 4. INSURANCE (Stakeholder Request Q3)
# Implementing insurance as a "Service Contract" linked to an asset.
class InsurancePolicy(db.Model):
    __tablename__ = 'insurance_policies'
    id = db.Column(db.Integer, primary_key=True)
    asset_id = db.Column(db.Integer, db.ForeignKey('assets.id'), unique=True, nullable=False)
    policy_number = db.Column(db.String(50), nullable=False)
    provider = db.Column(db.String(100), nullable=False)
    start_date = db.Column(db.Date, nullable=False)
    end_date = db.Column(db.Date, nullable=False)
    premium_amount = db.Column(db.Float, nullable=False)

# 5. PROCUREMENT (Stakeholder Request Q4)
# The "Waiting Room" for assets.
class ProcurementRequest(db.Model):
    __tablename__ = 'procurement_requests'
    id = db.Column(db.Integer, primary_key=True)
    requester_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    item_name = db.Column(db.String(100), nullable=False)
    reason = db.Column(db.String(255), nullable=False)
    estimated_cost = db.Column(db.Float, nullable=False)
    
    # Workflow Status
    status = db.Column(db.String(20), default='pending') # 'pending', 'approved', 'rejected', 'purchased'
    
    # Audit: Who approved it?
    approved_by = db.Column(db.Integer, nullable=True) 
    approved_at = db.Column(db.DateTime, nullable=True)
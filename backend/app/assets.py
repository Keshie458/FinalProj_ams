from flask.views import MethodView
from flask_smorest import Blueprint, abort
from flask import jsonify, request
from flask_jwt_extended import jwt_required, get_jwt, get_jwt_identity
from datetime import datetime, timedelta
from sqlalchemy.exc import IntegrityError 
from sqlalchemy import text

from .models import Asset, AssetCategory, AssetLog, User, db, MaintenanceRecord
from .schemas import AssetSchema, AssetCategorySchema

blp = Blueprint("assets", __name__, description="Asset Management Operations")

@blp.route("/categories")
class CategoryList(MethodView):
    @blp.response(200, AssetCategorySchema(many=True))
    def get(self):
        return AssetCategory.query.all()

    @blp.arguments(AssetCategorySchema)
    @blp.response(201, AssetCategorySchema)
    def post(self, category_data):
        category = AssetCategory(**category_data)
        db.session.add(category)
        db.session.commit()
        return category

@blp.route("/assets")
class AssetList(MethodView):
    @jwt_required()
    @blp.response(200, AssetSchema(many=True))
    def get(self):
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)  
        if not user:
            return []
        show_mine_only= request.args.get("my_assets", 'false').lower() == 'true'
        user_role = user.role.lower() if user.role else "staff"
        
        if user_role in ["admin", "manager"]:
            if show_mine_only:
                return Asset.query.filter_by(custodian_id=user.id).order_by(Asset.id.desc()).all()
            return Asset.query.order_by(Asset.id.desc()).all()
        else:
            return Asset.query.filter_by(custodian_id=user.id).order_by(Asset.id.desc()).all()

    @jwt_required()
    @blp.arguments(AssetSchema)
    @blp.response(201, AssetSchema)
    def post(self, asset_data):
        
        # 1. Auth Check
        claims = get_jwt()
        if claims.get("role") not in ["admin", "manager"]:
            abort(403, message="Access denied.")

        current_user_id = get_jwt_identity()
        
        # 2. Date Safety (Standardize Format)
        if isinstance(asset_data.get("purchase_date"), str) and asset_data["purchase_date"]:
            try:
                asset_data["purchase_date"] = datetime.strptime(
                    asset_data["purchase_date"], "%Y-%m-%d"
                ).date()
            except (ValueError, TypeError):
                asset_data["purchase_date"] = datetime.today().date()
        elif not asset_data.get("purchase_date"):
            asset_data["purchase_date"] = datetime.today().date()

        # 🟢 Cost Safety
        if isinstance(asset_data.get("purchase_cost"), (str, int, float)):
            try:
                asset_data["purchase_cost"] = float(asset_data["purchase_cost"])
            except (ValueError, TypeError):
                asset_data["purchase_cost"] = 0.0

        # 3. Date Logic (Fix Collision)
        manual_retirement_date = asset_data.get("projected_retirement_date")

        if manual_retirement_date and isinstance(manual_retirement_date, str):
            try:
                asset_data["projected_retirement_date"] = datetime.strptime(
                    manual_retirement_date, "%Y-%m-%d"
                ).date()
            except (ValueError, TypeError):
                asset_data["projected_retirement_date"] = None
        
        if not asset_data.get("projected_retirement_date"):
            category = AssetCategory.query.get(asset_data.get("category_id", 1))
            useful_life = category.useful_life_years if category and category.useful_life_years else 5
            life_span_days = useful_life * 365.25
            asset_data["projected_retirement_date"] = asset_data["purchase_date"] + timedelta(days=life_span_days)

        # 4. Status Logic (Collision Fix)
        if asset_data.get("custodian_id"):
            asset_data["status"] = "Assigned"
        elif not asset_data.get("status"):
            asset_data["status"] = "Available"

        # 🟢 5. TAG GENERATION
        last_asset = Asset.query.order_by(Asset.id.desc()).first()
        if last_asset and last_asset.asset_tag:
            try:
                # Extract number from "AMS-00005"
                last_id = int(last_asset.asset_tag.split('-')[1])
                new_id = last_id + 1
            except (IndexError, ValueError):
                new_id = 1
        else:
            new_id = 1
        
        # Add generated tag to data
        asset_data["asset_tag"] = f"AMS-{new_id:05d}"

        # 6. Create Asset
        new_asset = Asset(**asset_data)

        try:
            db.session.add(new_asset)
            db.session.commit()

            # 7. Log
            log = AssetLog(
                asset_id=new_asset.id,
                user_id=current_user_id,
                action="Created",
                details=f"Asset tagged as {new_asset.asset_tag}"
            )
            db.session.add(log)
            db.session.commit()

            return new_asset

        except Exception as e:
            db.session.rollback()
            print(f"❌ ERROR: {str(e)}")
            abort(500, message="Database Error: Could not save asset.")


# ---------------------------------------------------------
# UPDATE ASSET (Now with FULL Audit History)
# ---------------------------------------------------------
@blp.route('/assets/<int:id>', methods=['PUT']) 
@jwt_required()
def update_asset(id):
    current_user_id = get_jwt_identity()
    asset = Asset.query.get_or_404(id)
    data = request.get_json()

    # 🟢 0. CAPTURE OLD STATE
    old_status = asset.status
    old_location = asset.location
    old_custodian_id = asset.custodian_id

    # 1. NEW DATA (with defensive defaults)
    new_custodian_id = data.get('custodian_id', asset.custodian_id)
    new_location = data.get('location', asset.location)
    
    # 2. UPDATE CORE FIELDS
    asset.name = data.get('name', asset.name)
    asset.brand = data.get('brand', asset.brand)
    asset.model = data.get('model', asset.model)
    asset.serial_number = data.get('serial_number', asset.serial_number)
    asset.location = new_location 

    # Handle Custodian (Empty string or Unassigned means None)
    if new_custodian_id in ["", "Unassigned", None]:
        asset.custodian_id = None
    else:
        try:
            asset.custodian_id = int(new_custodian_id)
        except (ValueError, TypeError):
            pass # Keep old if invalid

    # Auto-adjust status if custodian changed
    if asset.custodian_id:
        asset.status = "Assigned"
    elif asset.status == "Assigned":
        asset.status = "Available"

    # Status (Don't overwrite Maintenance manually)
    if asset.status not in ["Maintenance"]:
        asset.status = data.get('status', asset.status)
    
    # Category
    if 'category_id' in data:
        try:
            asset.category_id = int(data['category_id'])
        except (ValueError, TypeError): pass
    
    # Dates
    if 'purchase_date' in data and data['purchase_date']:
        try:
            asset.purchase_date = datetime.strptime(data['purchase_date'], '%Y-%m-%d').date()
        except (ValueError, TypeError): pass

    if 'projected_retirement_date' in data:
        val = data['projected_retirement_date']
        if val:
            try:
                asset.projected_retirement_date = datetime.strptime(val, '%Y-%m-%d').date()
            except (ValueError, TypeError): pass
        else:
            asset.projected_retirement_date = None

    if 'purchase_cost' in data:
        try:
            asset.purchase_cost = float(data['purchase_cost'])
        except (ValueError, TypeError): pass

    # 🟢 AUDIT LOGGING
    if asset.custodian_id != old_custodian_id:
        new_u = User.query.get(asset.custodian_id) if asset.custodian_id else None
        old_u = User.query.get(old_custodian_id) if old_custodian_id else None
        log = AssetLog(
            asset_id=asset.id, user_id=current_user_id, action="Reallocated",
            details=f"Handover: From '{old_u.username if old_u else 'None'}' to '{new_u.username if new_u else 'None'}'"
        )
        db.session.add(log)
    elif asset.status != old_status:
        log = AssetLog(
            asset_id=asset.id, user_id=current_user_id, action="Status Update",
            details=f"Status changed from '{old_status}' to '{asset.status}'"
        )
        db.session.add(log)
    elif asset.location != old_location:
        log = AssetLog(
            asset_id=asset.id, user_id=current_user_id, action="Location Update",
            details=f"Moved from '{old_location}' to '{asset.location}'"
        )
        db.session.add(log)
    else:
        log = AssetLog(
            asset_id=asset.id, user_id=current_user_id, action="Updated",
            details="Asset details updated manually."
        )
        db.session.add(log)

    try:
        db.session.commit()
        return {"message": "Asset updated successfully"}, 200
    except Exception as e:
        db.session.rollback()
        return {"error": str(e)}, 500

# ---------------------------------------------------------
# DELETE ASSET
# ---------------------------------------------------------
@blp.route('/assets/<int:id>', methods=['DELETE'])
def delete_asset(id):
    asset = Asset.query.get_or_404(id)
    try:
        db.session.delete(asset)
        db.session.commit()
        return jsonify({"message": "Asset deleted successfully"}), 200
    except IntegrityError:
        db.session.rollback()
        return jsonify({
            "error": "Cannot delete: This asset has maintenance records. Please archive it instead."
        }), 409
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Cannot delete asset: " + str(e)}), 500

# ---------------------------------------------------------
# DISPOSE ASSET
# ---------------------------------------------------------
@blp.route("/assets/<int:asset_id>/dispose", methods=["PUT"])
@jwt_required()
def dispose_asset(asset_id):
    claims = get_jwt()
    if claims.get("role") != "admin":
        abort(403, message="Access denied. Only Admins can dispose assets.")

    data = request.get_json()
    disposal_method = data.get("method", "Scrapped")
    disposal_value = data.get("value", 0)
    notes = data.get("notes", "")

    asset = Asset.query.get_or_404(asset_id)
    asset.status = "Retired"
    asset.location = "Disposed"
    asset.custodian_id = None

    disposal_record = MaintenanceRecord(
        asset_id=asset.id,
        reported_by_id=get_jwt_identity(),
        maintenance_type="Disposal",
        issue_description=f"Disposed via {disposal_method}. Notes: {notes}",
        status="Completed",
        cost=float(disposal_value),
        report_date=datetime.utcnow(),
        completion_date=datetime.utcnow()
    )

    try:
        db.session.add(disposal_record)
        db.session.commit()
        return jsonify({
            "message": "Asset disposed successfully", 
            "asset": AssetSchema().dump(asset)
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500      

@blp.route("/assets/<int:asset_id>/restore", methods=["PUT"])
@jwt_required()
def restore_asset(asset_id):
    claims = get_jwt()
    if claims.get("role") != "admin":
        abort(403, message="Admin only.")
    
    asset = Asset.query.get_or_404(asset_id)
    asset.status = "Available"
    asset.location = "Restored from Archive"
    
    log = AssetLog(
        asset_id=asset.id,
        user_id=get_jwt_identity(),
        action="Restored",
        details="Asset moved from Retired back to Available status."
    )
    db.session.add(log)
    
    try:
        db.session.commit()
        return jsonify({"message": "Asset restored to active register"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@blp.route("/assets/<int:asset_id>/logs", methods=["GET"])
@jwt_required()
def get_asset_logs(asset_id):
    logs = AssetLog.query.filter_by(asset_id=asset_id).order_by(AssetLog.timestamp.desc()).all()
    return jsonify([{
        "id": l.id,
        "action": l.action,
        "details": l.details,
        "timestamp": l.timestamp.strftime('%Y-%m-%d %H:%M'),
        "user": User.query.get(l.user_id).username if User.query.get(l.user_id) else "System"
    } for l in logs]), 200

# ---------------------------------------------------------
# ASSIGN ASSET (Check-out)
# ---------------------------------------------------------
@blp.route('/assets/<int:id>/assign', methods=['PUT'])
@jwt_required()
def assign_asset(id):
    asset = Asset.query.get_or_404(id)
    data = request.get_json()
    
    new_custodian_id = data.get('custodian_id')
    new_location = data.get('location')

    if not new_custodian_id:
        abort(400, message="Custodian ID is required.")
    
    if not new_location:
         abort(400, message="New location is required for handover.")

    if asset.status == "Assigned":
        abort(400, message=f"Asset is already assigned. Please return it first.")

    # 1. Update Asset
    asset.custodian_id = new_custodian_id
    asset.location = new_location 
    asset.status = "Assigned"
    
    # 2. Create Audit Log
    target_user = User.query.get(new_custodian_id)
    log = AssetLog(
        asset_id=asset.id,
        user_id=get_jwt_identity(),
        action="Check-out",
        details=f"Assigned to {target_user.username if target_user else 'Unknown'} in {new_location}" 
    )
    db.session.add(log)

    try:
        db.session.commit()
        return jsonify({"message": "Asset assigned successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

# ---------------------------------------------------------
# RETURN ASSET (Check-in)
# ---------------------------------------------------------
@blp.route('/assets/<int:id>/return', methods=['PUT'])
@jwt_required()
def return_asset(id):
    asset = Asset.query.get_or_404(id)
    
    if asset.status != "Assigned":
        abort(400, message="Asset is not currently assigned.")

    previous_custodian_name = asset.custodian.username if asset.custodian else "Unknown"

    # 1. Update Asset
    asset.custodian_id = None 
    asset.status = "Available"
    
    # 2. Create Audit Log
    log = AssetLog(
        asset_id=asset.id,
        user_id=get_jwt_identity(),
        action="Check-in",
        details=f"Returned from {previous_custodian_name}"
    )
    db.session.add(log)

    try:
        db.session.commit()
        return jsonify({"message": "Asset returned successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

# 🟢 REPAIR SCRIPT
@blp.route("/system/repair-data")
class SystemRepair(MethodView):
    def get(self):
        try:
            with db.engine.connect() as conn:
                try:
                    conn.execute(text("SELECT category_id FROM assets LIMIT 1"))
                except Exception:
                    conn.execute(text("ALTER TABLE assets ADD COLUMN category_id INTEGER DEFAULT 1"))
                    conn.commit()

            defaults = [
                (1, "Laptops / Computers", 4),
                (2, "Printers / Scanners", 5),
                (3, "Networking / Servers", 7),
                (4, "Accessories / Peripherals", 3),
                (5, "Tablets / Mobile", 3)
            ]
            
            updated_count = 0
            for cat_id, name, life in defaults:
                cat = AssetCategory.query.get(cat_id)
                if cat:
                    cat.name = name
                    cat.useful_life_years = life
                else:
                    new_cat = AssetCategory(id=cat_id, name=name, useful_life_years=life)
                    db.session.add(new_cat)
                updated_count += 1
            
            db.session.commit()
            return {"status": "Success", "message": "Database Sync Complete."}
        except Exception as e:
            db.session.rollback()
            return {"error": str(e)}, 500

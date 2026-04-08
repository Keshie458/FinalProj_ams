from flask.views import MethodView
from flask_smorest import Blueprint, abort
from flask_jwt_extended import jwt_required, get_jwt, get_jwt_identity
from datetime import datetime, timedelta

# ADVICE: We need User and AssetLog to track "Who did what" (Objective 3)
from .models import Asset, AssetCategory, AssetLog, User, db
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
    @blp.response(200, AssetSchema(many=True))
    def get(self):
        return Asset.query.all()

    @jwt_required()
    @blp.arguments(AssetSchema)
    @blp.response(201, AssetSchema)
    def post(self, asset_data):
        
        # 1. Security & User Lookup
        claims = get_jwt()
        if claims.get("role") not in ["admin", "manager"]:
            abort(403, message="Access denied.")

        current_user_id = get_jwt_identity()
        admin_user = User.query.get(current_user_id) 

        # 2. Date Safety
        if isinstance(asset_data.get("purchase_date"), str):
            try:
                asset_data["purchase_date"] = datetime.strptime(
                    asset_data["purchase_date"], "%Y-%m-%d"
                ).date()
            except ValueError:
                asset_data["purchase_date"] = datetime.today().date()

        # 3. Lifecycle & Status Logic
        category = AssetCategory.query.get_or_404(asset_data["category_id"])
        life_span_days = category.useful_life_years * 365.25
        retirement_date = asset_data["purchase_date"] + timedelta(days=life_span_days)

        custodian_input = asset_data.get("custodian")
        if custodian_input and custodian_input.strip():
            derived_status = "Assigned"
        else:
            derived_status = "Available"

        # 4. Create Object
        new_asset = Asset(
            **asset_data,
            projected_retirement_date=retirement_date,
            status=derived_status
        )

        # --- STEP A: SAVE ASSET (Critical) ---
        try:
            db.session.add(new_asset)
            db.session.commit()
        except Exception as e:
            db.session.rollback()
            # If this fails, we must tell you why
            print(f"❌ CRITICAL DATABASE ERROR: {str(e)}")
            abort(500, message="Database Error: Could not save asset.")

        # --- STEP B: SAVE LOG (Non-Critical) ---
        # We wrap this in its OWN try/catch so it doesn't break the app
        try:
            log_user_id = admin_user.id if admin_user else 1 # Fallback to ID 1 if user lookup fails
            log = AssetLog(
                asset_id=new_asset.id,
                user_id=log_user_id,
                action="Created",
                details=f"Asset initialized as {derived_status}"
            )
            db.session.add(log)
            db.session.commit()
            print("✅ Audit Log Saved.")
        except Exception as e:
            # If logging fails, just print it. Don't crash the user's experience!
            print(f"⚠️ AUDIT LOG FAILED (Ignored): {str(e)}")

        return new_asset
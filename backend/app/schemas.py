from marshmallow import Schema, fields

class LoginSchema(Schema):
    email = fields.Email(required=True)
    password = fields.Str(required=True)

class UserSchema(Schema):
    id = fields.Int(dump_only=True)
    username = fields.Str(required=True)
    email = fields.Email(required=True)
    password = fields.Str(load_only=True)
    role = fields.Str(required=True)

class AssetSchema(Schema):
    id = fields.Int(dump_only=True)
    asset_tag = fields.Str(dump_only=True)
    name = fields.Str(required=True)
    serial_number = fields.Str(required=True)
    
    brand = fields.Str(load_default="Generic")
    model = fields.Str(load_default="Unknown")
    custodian_id = fields.Int(allow_none=True)
    custodian_name = fields.Function(lambda obj: obj.custodian.username if obj.custodian else "Unassigned")
    location = fields.Str(load_default="Storage") 
    category_id = fields.Int(load_default=1) 
    
    # THE KEY FIX: Accept Raw/Str so we don't get 422 Errors
    purchase_cost = fields.Raw(allow_none=True)
    purchase_date = fields.Str(allow_none=True)
    projected_retirement_date = fields.Str(allow_none=True)
    category_name = fields.Function(lambda obj: obj.category.name if obj.category else "Standard")
    
    current_value = fields.Float(dump_only=True)
    predictive_risk_score =fields.Float(dump_only=True)
    prediction_status = fields.Str(dump_only=True)
    status = fields.Str(load_default="Available")

class AssetCategorySchema(Schema):
    id = fields.Int(dump_only=True)
    name = fields.Str(required=True)
    description = fields.Str(load_default=None)

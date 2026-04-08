from marshmallow import Schema, fields

class LoginSchema(Schema):
    email = fields.Email(required=True)
    password = fields.Str(required=True)

class UserSchema(Schema):
    id = fields.Int(dump_only=True)
    email = fields.Email(required=True)
    password = fields.Str(load_only=True)
    role = fields.Str(required=True)

class AssetSchema(Schema):
    id = fields.Int(dump_only=True)
    name = fields.Str(required=True)
    serial_number = fields.Str(required=True)
    
    # RELAXED RULES: Accept everything as a String so it never crashes here
    brand = fields.Str(load_default="Generic")
    model = fields.Str(load_default="Unknown")
    custodian = fields.Str(load_default="Unassigned")
    location = fields.Str(load_default="Storage") 
    category_id = fields.Int(load_default=1) 
    
    # THE KEY FIX: Change Date/Float to Str so we don't get 422 Errors
    #purchase_date = fields.Float(load_default="") 
    #purchase_cost = fields.Float(load_default=0)
    purchase_cost = fields.Float(required=True)
    purchase_date = fields.Date(required=True)  
    
    current_value = fields.Float(dump_only=True)
    status = fields.Str(dump_only=True)

class AssetCategorySchema(Schema):
    id = fields.Int(dump_only=True)
    name = fields.Str(required=True)
    description = fields.Str(load_default=None)


# backend/app/schemas.py
from marshmallow import Schema, fields

class UserSchema(Schema):
    id = fields.Int(dump_only=True)  # We never accept ID from user, only return it
    email = fields.Email(required=True)
    password = fields.Str(required=True, load_only=True) # Never return password to frontend
    role = fields.Str(validate=lambda x: x in ['admin', 'manager', 'staff'])

class LoginSchema(Schema):
    email = fields.Email(required=True)
    password = fields.Str(required=True)
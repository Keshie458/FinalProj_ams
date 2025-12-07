# backend/app/auth.py
from flask import Blueprint, jsonify
from flask.views import MethodView
from flask_smorest import Blueprint as SmorestBlueprint, abort
from flask_jwt_extended import create_access_token
from werkzeug.security import generate_password_hash, check_password_hash
from .models import User, db
from .schemas import UserSchema, LoginSchema

# Define the "Auth" Blueprint
blp = SmorestBlueprint("auth", __name__, description="Authentication operations")

@blp.route("/register")
class UserRegister(MethodView):
    @blp.arguments(UserSchema)
    def post(self, user_data):
        """Register a new user"""
        if User.query.filter_by(email=user_data["email"]).first():
            abort(409, message="A user with that email already exists.")

        user = User(
            email=user_data["email"],
            password_hash=generate_password_hash(user_data["password"]),
            role=user_data.get("role", "staff")
        )
        
        db.session.add(user)
        db.session.commit()

        return {"message": "User created successfully"}, 201

@blp.route("/login")
class UserLogin(MethodView):
    @blp.arguments(LoginSchema)
    def post(self, user_data):
        """Login and get an access token"""
        user = User.query.filter_by(email=user_data["email"]).first()

        if user and check_password_hash(user.password_hash, user_data["password"]):
            # Create the "Badge" (Token)
            access_token = create_access_token(identity=user.id, additional_claims={"role": user.role})
            return {"access_token": access_token, "role": user.role}

        abort(401, message="Invalid credentials")
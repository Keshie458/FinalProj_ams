from flask.views import MethodView
from flask_smorest import Blueprint, abort
from flask_jwt_extended import create_access_token, jwt_required, get_jwt
from werkzeug.security import generate_password_hash, check_password_hash
from .models import User, db
from .schemas import UserSchema, LoginSchema

blp = Blueprint("auth", __name__, description="Authentication operations")

@blp.route("/register")
class UserRegister(MethodView):
    # 1. Protect this route: You must be logged in to register others
    @jwt_required()
    @blp.arguments(UserSchema)
    def post(self, user_data):
        """
        Register a new user (admin access only)
        """
        # 2. RBAC Check: Is the person requesting this an admin?
        claims = get_jwt()
        if claims.get("role") != "admin":
             abort(403, message="Access Denied. Only admins can create new users.")

        # 3. Standard Registration Logic
        if User.query.filter_by(email=user_data["email"]).first():
            abort(409, message="A user with that email already exists.")

        user = User(
            email=user_data["email"],
            password_hash=generate_password_hash(user_data["password"]),
            # admin can set the role, or it defaults to Staff
            role=user_data.get("role", "staff").lower()
        )
        
        db.session.add(user)
        db.session.commit()
        return {"message": f"User {user.email} created successfully"}, 201

@blp.route("/login")
class UserLogin(MethodView):
    @blp.arguments(LoginSchema)
    def post(self, user_data):
        user = User.query.filter_by(email=user_data["email"]).first()

        if user and check_password_hash(user.password_hash, user_data["password"]):
            # Create token with User ID and Role
            access_token = create_access_token(
                identity=str(user.id), 
                additional_claims={"role": user.role}
            )
            return {"access_token": access_token, "role": user.role}
            
        abort(401, message="Invalid credentials")
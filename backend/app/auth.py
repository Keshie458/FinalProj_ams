from flask.views import MethodView
from flask_smorest import Blueprint, abort
from flask import jsonify, request
from flask_jwt_extended import create_access_token, jwt_required, get_jwt, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
from .models import User, db, Asset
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

        # 3. Check if Email OR Username already exists
        if User.query.filter((User.email == user_data["email"]) | (User.username == user_data["username"])).first():
            abort(409, message="A user with that email or username already exists.")

        # 4. Create User (Saving the real name into 'username')
        user = User(
            username=user_data["username"], # This expects the schema to pass 'username'
            email=user_data["email"],
            password_hash=generate_password_hash(user_data["password"]),
            role=user_data.get("role", "staff").lower()
        )
        
        db.session.add(user)
        db.session.commit()
        return {"message": f"User {user.username} created successfully"}, 201

@blp.route("/login")
class UserLogin(MethodView):
    @blp.arguments(LoginSchema)
    def post(self, user_data):
        """
        Login a user and return JWT token with role claims.
        """
        # Lookup user
        user = User.query.filter_by(email=user_data.get("email")).first()
        
        if user is None:
            abort(401, message="Invalid credentials")
        
        # Check password
        password = user_data.get("password")
        if password is None or not check_password_hash(user.password_hash, password):
            abort(401, message="Invalid credentials")

        # Create access token
        access_token = create_access_token(
            identity=str(user.id),
            additional_claims={"role": user.role}
        )

        return {
            "access_token": access_token,
            "user": {
                "id": user.id,
                "name": user.username,
                "email": user.email,
                "role": user.role
            }
        }

# 1. GET ALL USERS (Populate Table)
@blp.route('/users', methods=['GET'])
@jwt_required()
def get_users():
    users = User.query.all()
    result = []
    for user in users:
        # We count assets where 'custodian_id' matches the 'user.id'
        asset_count = Asset.query.filter_by(custodian_id=user.id).count()
        
        result.append({
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "role": user.role,
            "asset_count": asset_count
        })
    return jsonify(result), 200

# 2. RESET PASSWORD (Admin Override)
@blp.route('/reset-password', methods=['POST'])
@jwt_required()
def reset_password():
    claims = get_jwt()
    if claims.get("role") != "admin":
        return jsonify({"error": "Unauthorized"}), 403

    data = request.get_json()
    user = User.query.get(data['user_id'])
    
    if not user:
        return jsonify({"error": "User not found"}), 404

    # Default temporary password
    temp_password = "ChangeMe123!" 
    user.password_hash = generate_password_hash(temp_password)
    db.session.commit()

    return jsonify({"message": f"Password reset to '{temp_password}'"}), 200

# 3. OFFBOARDING PROTOCOL (SAFE DELETE - BLOCKED)
@blp.route('/delete-user/<int:user_id>', methods=['DELETE'])
@jwt_required()
def delete_user(user_id):
    claims = get_jwt()
    if claims.get("role") != "admin":
        return jsonify({"error": "Unauthorized"}), 403

    user = User.query.get(user_id)
    if not user:
        return jsonify({"error": "User not found"}), 404

    # 🟢 NEW LOGIC: BLOCK if assets exist
    asset_count = Asset.query.filter_by(custodian_id=user.id).count()
    
    if asset_count > 0:
        # ❌ STOP! Ghost Asset Prevention
        return jsonify({
            "error": f"Cannot delete user '{user.username}'. They are still holding {asset_count} assets. Please 'Return' these assets to storage first."
        }), 409 # Conflict

    # If 0 assets, proceed to delete
    db.session.delete(user)
    db.session.commit()

    return jsonify({"message": f"User {user.username} deleted successfully."}), 200
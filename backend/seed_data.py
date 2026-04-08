from app import create_app, db
from app.models import User
from werkzeug.security import generate_password_hash

app = create_app()

with app.app_context():
    print("--- Checking Users ---")

    # 1. Create STAFF User (Check by EMAIL to avoid duplicates)
    staff_email = 'staff@cgn.com'
    if not User.query.filter_by(email=staff_email).first():
        staff = User(
            username='staff',
            email=staff_email,
            password_hash=generate_password_hash('staff123'),
            role='staff' 
        )
        db.session.add(staff)
        print(f"✅ Created User: staff ({staff_email})")
    else:
        print(f"ℹ️ User {staff_email} already exists. Skipping.")

    # 2. Create ADMIN User (Check by EMAIL to avoid duplicates)
    admin_email = 'admin@cgn.com'
    if not User.query.filter_by(email=admin_email).first():
        admin = User(
            username='admin',
            email=admin_email,
            password_hash=generate_password_hash('admin123'),
            role='admin'
        )
        db.session.add(admin)
        print(f"Created User: admin ({admin_email})")
    else:
        # If admin exists but role is wrong, fix it (Optional safety)
        existing_admin = User.query.filter_by(email=admin_email).first()
        if existing_admin.role != 'admin':
            existing_admin.role = 'admin'
            db.session.add(existing_admin)
            print(f"🔄 Updated existing user {admin_email} to role 'admin'")
        else:
            print(f"ℹ️ User {admin_email} already exists. Skipping.")

    # 3. Save changes
    try:
        db.session.commit()
        print("--- Database Seeding Completed Successfully ---")
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error saving to database: {e}")
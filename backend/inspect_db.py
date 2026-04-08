from app import create_app
from app.models import db, Asset
from sqlalchemy import inspect

app = create_app()

with app.app_context():
    inspector = inspect(db.engine)
    columns = inspector.get_columns('assets')
    print("Columns in 'assets' table:")
    for column in columns:
        print(f"- {column['name']} ({column['type']})")

import csv
import io
from flask import make_response
from flask.views import MethodView
from flask_smorest import Blueprint
from .models import Asset

reports_blp = Blueprint("reports", __name__, description="Reports & Exports")

@reports_blp.route("/reports/export")
class ExportAssets(MethodView):
    def get(self):
        # 1. Fetch all assets
        assets = Asset.query.all()

        # 2. Create a CSV in memory (RAM)
        si = io.StringIO()
        cw = csv.writer(si)
        
        # 3. Write Headers
        cw.writerow(['Asset ID', 'Name', 'Serial Number', 'Category', 'Brand', 'Model', 'Location', 'Custodian', 'Status', 'Cost', 'Purchase Date'])

        # 4. Write Rows
        for asset in assets:
            cw.writerow([
                asset.id,
                asset.name,
                asset.serial_number,
                asset.category.name if asset.category else "General",
                asset.brand,
                asset.model,
                asset.location,
                asset.custodian,
                asset.status,
                asset.purchase_cost,
                asset.purchase_date
            ])

        # 5. Prepare Response
        output = make_response(si.getvalue())
        output.headers["Content-Disposition"] = "attachment; filename=assets_export.csv"
        output.headers["Content-type"] = "text/csv"
        return output
import csv
import io
import os
from datetime import datetime
from flask import Response, request, make_response, current_app, send_file
from flask.views import MethodView
from flask_smorest import Blueprint
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import and_
from .models import Asset, User, AssetCategory

# REPORTLAB IMPORTS
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter, landscape
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas 

# 🟢 FINAL NAME: 'reports_blp' (This matches your __init__.py requirement)
reports_blp = Blueprint("reports", __name__, description="Reports & Exports")

# 🟢 BRAND COLOR
BRAND_COLOR = colors.HexColor("#58ba47") 

# --- HELPER: Professional Header & Footer ---
def add_header_footer(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(BRAND_COLOR)
    canvas.setLineWidth(3)
    canvas.line(30, 550, 750, 550) 
    now = datetime.now().strftime("%d-%m-%Y %H:%M:%S")
    footer_text = f"CONFIDENTIAL | Generated on: {now} | Page {doc.page}"
    canvas.setFont("Helvetica-Oblique", 8)
    canvas.setFillColor(colors.gray)
    canvas.drawCentredString(396, 20, footer_text) 
    canvas.restoreState()

# 🟢 ADVANCED FILTERING LOGIC
def apply_advanced_filters(query, args):
    status = args.get('status')
    if status and status != 'all':
        query = query.filter(Asset.status == status)
    
    search = args.get('search')
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            (Asset.name.ilike(search_term)) | 
            (Asset.asset_tag.ilike(search_term))
        )

    category_id = args.get('category')
    if category_id and category_id != 'all':
        query = query.filter(Asset.category_id == category_id)

    start_date = args.get('start_date')
    end_date = args.get('end_date')
    
    if start_date:
        query = query.filter(Asset.purchase_date >= start_date)
    if end_date:
        query = query.filter(Asset.purchase_date <= end_date)

    return query

# ---------------------------------------------------------
# 1. EXPORT CSV (Detailed List)
# ---------------------------------------------------------
@reports_blp.route("/export")
class ExportCSV(MethodView):
    @jwt_required()
    def get(self):
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        if not user: return Response("User not found", status=404)

        query = Asset.query.join(AssetCategory).order_by(Asset.id.desc())

        user_role = user.role.lower().strip() if user.role else "staff"
        if user_role not in ['admin', 'manager']:
             query = query.filter(Asset.custodian_id == user.id)

        query = apply_advanced_filters(query, request.args)
        assets = query.all()

        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(['Tag', 'Category', 'Name', 'Brand', 'Model', 'Status', 'Location', 'Cost', 'Purchase Date'])
        
        for asset in assets:
            writer.writerow([
                asset.asset_tag, 
                asset.category.name if asset.category else "N/A",
                asset.name, 
                asset.brand,
                asset.model,
                asset.status, 
                asset.location, 
                asset.purchase_cost, 
                asset.purchase_date
            ])
        
        return Response(
            output.getvalue(),
            mimetype="text/csv",
            headers={"Content-Disposition": f"attachment; filename=Asset_Report_{datetime.now().date()}.csv"}
        )

# ---------------------------------------------------------
# 2. EXPORT PDF (Detailed Table)
# ---------------------------------------------------------
@reports_blp.route("/export/pdf")
class ExportPDF(MethodView):
    @jwt_required()
    def get(self):
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        requester_name = user.username if user else "System Admin"

        query = Asset.query.join(AssetCategory).order_by(Asset.id.desc())

        user_role = user.role.lower().strip() if user.role else "staff"
        if user_role not in ['admin', 'manager']:
             query = query.filter(Asset.custodian_id == user.id)

        query = apply_advanced_filters(query, request.args)
        assets = query.all()
        
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=landscape(letter), rightMargin=20, leftMargin=20, topMargin=30, bottomMargin=30)
        elements = []
        styles = getSampleStyleSheet()

        title_text = "Detailed Asset Register"
        start = request.args.get('start_date')
        end = request.args.get('end_date')

        if start and end: title_text += f" ({start} to {end})"
        elif start: title_text += f" (From {start})"
        elif end: title_text += f" (Up to {end})"
            
        title_style = ParagraphStyle(name='OfficialTitle', parent=styles['Heading1'], fontSize=16, spaceAfter=12, textColor=BRAND_COLOR)
        
        logo_path = os.path.join(current_app.root_path, 'logo.jpg')
        if os.path.exists(logo_path):
            im = Image(logo_path, width=2.0*inch, height=0.8*inch, kind='proportional')
            im.hAlign = 'LEFT'
            elements.append(im)
            elements.append(Spacer(1, 10))

        elements.append(Paragraph(title_text, title_style))
        
        meta_style = ParagraphStyle(name='Meta', parent=styles['Normal'], fontSize=10, textColor=colors.darkgray)
        elements.append(Paragraph(f"<b>Generated By:</b> {requester_name} | <b>Total Items:</b> {len(assets)}", meta_style))
        
        filter_text = []
        if request.args.get('category') and request.args.get('category') != 'all': filter_text.append(f"Category: {request.args.get('category')}")
        if request.args.get('status') and request.args.get('status') != 'all': filter_text.append(f"Status: {request.args.get('status')}")
        if filter_text:
            elements.append(Paragraph(f"<b>Filters:</b> {', '.join(filter_text)}", meta_style))
            
        elements.append(Spacer(1, 15))

        data = [['Tag ID', 'Category', 'Description / Model', 'Location', 'Status', 'Cost', 'Purchased']]
        total_value = 0
        
        for asset in assets:
            c_name = asset.category.name if asset.category else "-"
            desc = f"{asset.brand or ''} {asset.name} {asset.model or ''}".strip()
            desc_short = (desc[:40] + '..') if len(desc) > 40 else desc
            
            cost_str = f"{asset.purchase_cost:,.0f}" if asset.purchase_cost else "0"
            date_str = str(asset.purchase_date) if asset.purchase_date else "-"
            
            data.append([
                asset.asset_tag,
                c_name,
                desc_short,
                asset.location,
                asset.status,
                cost_str,
                date_str
            ])
            total_value += (asset.purchase_cost or 0)

        col_widths = [70, 80, 220, 100, 80, 70, 80]
        table = Table(data, colWidths=col_widths)

        style = TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), BRAND_COLOR), 
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 9),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
            ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 1), (-1, -1), 8),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.lightgrey),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ])
        
        for i in range(1, len(data)):
            bg_color = colors.Color(0.95, 1, 0.95) if i % 2 == 0 else colors.white
            style.add('BACKGROUND', (0, i), (-1, i), bg_color)

        table.setStyle(style)
        elements.append(table)

        elements.append(Spacer(1, 20))
        summary_text = f"<b>Total Portfolio Value:</b> KES {total_value:,.2f}"
        elements.append(Paragraph(summary_text, styles['Normal']))

        doc.build(elements, onFirstPage=add_header_footer, onLaterPages=add_header_footer)
        buffer.seek(0)

        response = make_response(buffer.getvalue())
        response.headers['Content-Type'] = 'application/pdf'
        response.headers['Content-Disposition'] = f'attachment; filename=Detailed_Report_{datetime.now().date()}.pdf'
        return response

# ---------------------------------------------------------
# 3. ANALYTICS EXECUTIVE SUMMARY (The "Cool" Report)
# ---------------------------------------------------------
@reports_blp.route("/analytics/pdf")
class AnalyticsExport(MethodView):
    @jwt_required()
    def get(self):
        assets = Asset.query.all()
        
        # --- 1. Calculate Stats ---
        total_cost = 0
        current_value = 0
        risk_count = 0
        replacement_budget = 0
        
        for asset in assets:
            if asset.status not in ['Retired', 'Disposed']:
                cost = asset.purchase_cost or 0
                val = asset.current_value or 0
                
                total_cost += cost
                current_value += val
                
                risk_score = asset.predictive_risk_score or 0
                if risk_score > 70 or val < (cost * 0.2):
                    risk_count += 1
                    replacement_budget += cost

        depreciation_loss = total_cost - current_value

        # --- 2. Draw PDF ---
        buffer = io.BytesIO()
        c = canvas.Canvas(buffer, pagesize=letter)
        width, height = letter

        # 🟢 A. ADD LOGO
        logo_path = os.path.join(current_app.root_path, 'logo.jpg')
        if os.path.exists(logo_path):
            # Draw Image at Top Left
            c.drawImage(logo_path, 50, height - 90, width=120, height=50, preserveAspectRatio=True, mask='auto')
            text_start_y = height - 120
        else:
            text_start_y = height - 80

        # 🟢 B. HEADER WITH BRAND COLOR
        c.setFillColor(BRAND_COLOR) 
        c.setFont("Helvetica-Bold", 24)
        c.drawString(50, text_start_y, "Lifecycle Analytics & Financial Report")
        
        c.setFillColor(colors.black) 
        c.setFont("Helvetica", 12)
        c.drawString(50, text_start_y - 20, f"Generated on: {datetime.now().strftime('%Y-%m-%d %H:%M')}")
        c.drawString(50, text_start_y - 35, f"Generated by: Admin (System)")
        
        # 🟢 C. GREEN LINE
        c.setStrokeColor(BRAND_COLOR)
        c.setLineWidth(3)
        c.line(50, text_start_y - 50, width - 50, text_start_y - 50)

        # -- Section 1: Financials --
        y = text_start_y - 90
        c.setFont("Helvetica-Bold", 16)
        c.drawString(50, y, "1. Financial Portfolio Overview")
        
        c.setFont("Helvetica", 12)
        y -= 30
        c.drawString(70, y, f"Total Asset Investment:    KES {total_cost:,.2f}")
        c.drawString(70, y - 20, f"Current Book Value:      KES {current_value:,.2f}")
        c.setFillColor(colors.red)
        c.drawString(70, y - 40, f"Total Depreciation:       - KES {depreciation_loss:,.2f}")
        c.setFillColor(colors.black)

        # -- Section 2: Risk --
        y -= 90
        c.setFont("Helvetica-Bold", 16)
        c.drawString(50, y, "2. Operational Risk Forecast")
        
        y -= 30
        c.drawString(70, y, f"Active Assets Monitored:   {len([a for a in assets if a.status not in ['Retired', 'Disposed']])}")
        c.drawString(70, y - 20, f"Critical Replacements:     {risk_count} Assets")
        c.setFillColor(colors.orange)
        c.drawString(70, y - 40, f"Forecasted Budget Need:  KES {replacement_budget:,.2f}")
        c.setFillColor(colors.black)

        # -- Section 3: High Priority Items --
        y -= 90
        c.setFont("Helvetica-Bold", 16)
        c.drawString(50, y, "3. Critical Action Items (Top 5 Risks)")
        
        # Table Header
        y -= 30
        c.setFont("Helvetica-Bold", 10)
        c.drawString(50, y, "Asset Tag")
        c.drawString(150, y, "Name")
        c.drawString(350, y, "Risk Score")
        c.drawString(450, y, "Status")
        
        c.setStrokeColor(colors.black)
        c.setLineWidth(1)
        c.line(50, y-5, width-50, y-5)
        
        # Table Rows
        y -= 25
        c.setFont("Helvetica", 10)
        
        high_risk_assets = [a for a in assets if a.status not in ['Retired', 'Disposed']]
        high_risk_assets.sort(key=lambda x: x.predictive_risk_score or 0, reverse=True)
        
        for asset in high_risk_assets[:5]:
            c.drawString(50, y, str(asset.asset_tag))
            c.drawString(150, y, str(asset.name)[:30])
            
            score = asset.predictive_risk_score or 0
            if score > 80: c.setFillColor(colors.red)
            c.drawString(350, y, f"{score}% Critical")
            c.setFillColor(colors.black)
            
            c.drawString(450, y, str(asset.status))
            y -= 20

        # 🟢 FOOTER (Manually Added Here to Fix the Error)
        c.saveState()
        c.setStrokeColor(BRAND_COLOR)
        c.setLineWidth(3)
        c.line(50, 50, width - 50, 50) # Bottom Green Line
        
        footer_text = f"CONFIDENTIAL | Page {c.getPageNumber()}" # Use getPageNumber() for Canvas
        c.setFont("Helvetica-Oblique", 8)
        c.setFillColor(colors.gray)
        c.drawCentredString(width / 2, 35, footer_text) 
        c.restoreState()

        c.showPage()
        c.save()
        buffer.seek(0)
        
        return send_file(
            buffer,
            as_attachment=True,
            download_name=f"Executive_Analytics_{datetime.now().date()}.pdf",
            mimetype='application/pdf'
        )
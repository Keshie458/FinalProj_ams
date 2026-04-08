from flask_smorest import Blueprint, abort
from flask import request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from .models import db, Asset, MaintenanceRecord, User
from datetime import datetime

# 2. UPDATE DEFINITION: Add a description
maintenance_blp = Blueprint(
    'maintenance', 
    __name__, 
    url_prefix='/api/maintenance',
    description='Operations for maintenance and repairs'
)

@maintenance_blp.route('/report', methods=['POST'])
@jwt_required()
def report_issue():
    """
    Report an asset as broken/needing repair.
    """
    data = request.get_json()
    
    # Validate Input
    asset_id = data.get('asset_id')
    issue_desc = data.get('issue_description')
    
    if not asset_id or not issue_desc:
        return jsonify({"msg": "Asset ID and Description are required"}), 400
        
    # Find the Asset
    asset = Asset.query.get(asset_id)
    if not asset:
        return jsonify({"msg": "Asset not found"}), 404
        
    # Update Asset Status
    asset.status = 'Maintenance' 
    
    # Check Warranty
    is_under_warranty = False
    if asset.warranty_expiry and asset.warranty_expiry >= datetime.utcnow().date():
        is_under_warranty = True
    
    # Create Record
    new_record = MaintenanceRecord(
        asset_id=asset.id,
        reported_by_id=get_jwt_identity(),
        maintenance_type='Corrective/Repair',
        issue_description=f"{issue_desc} {'[UNDER WARRANTY]' if is_under_warranty else ''}",
        status='Pending', # 🟢 Ensure default is Pending for the badge count
        report_date=datetime.utcnow()
    )
    
    try:
        db.session.add(new_record)
        db.session.commit()
        return jsonify({
            "msg": "Issue reported successfully", 
            "ticket_id": new_record.id,
            "warranty_status": "Active" if is_under_warranty else "Expired",
            "asset_status": asset.status
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"msg": "Failed to report issue", "error": str(e)}), 500


@maintenance_blp.route('/', methods=['GET'])
@jwt_required()
def get_maintenance_records():
    """
    Get a list of all maintenance records.
    """
    current_user_id = get_jwt_identity()
    user = User.query.get(current_user_id)

    if user and user.role == 'admin':
        records = MaintenanceRecord.query.order_by(MaintenanceRecord.report_date.desc()).all()
    else:
        records = MaintenanceRecord.query.filter_by(reported_by_id=current_user_id).order_by(MaintenanceRecord.report_date.desc()).all()
    
    output = []
    for r in records:
        asset = Asset.query.get(r.asset_id)
        reporter = User.query.get(r.reported_by_id)
        output.append({
            "id": r.id,
            "asset_id":r.asset_id,
            "asset_name": asset.name if asset else "Unknown Asset",
            "asset_tag": asset.asset_tag if asset else "N/A",
            "serial_number": asset.serial_number if asset else "N/A",
            "reported_by": reporter.username if reporter else "System",
            "custodian": asset.custodian.username if (asset and asset.custodian) else "Unassigned",
            "issue": r.issue_description,
            "status": r.status,
            "cost": r.cost,
            "report_date": r.report_date.strftime('%Y-%m-%d'),
            "completion_date": r.completion_date.strftime('%Y-%m-%d') if r.completion_date else "Pending"
        })
    
    return jsonify(output), 200


@maintenance_blp.route('/<int:record_id>/complete', methods=['PUT'])
@jwt_required()
def complete_maintenance(record_id):
    """
    Mark a maintenance record as 'Completed'
    """
    data = request.get_json()
    cost = data.get('cost', 0)
    notes = data.get('notes', '')
    
    record = MaintenanceRecord.query.get_or_404(record_id)
    
    if record.status == 'Completed':
        return jsonify({"msg": "This maintenance is already completed"}), 400

    # Update Record
    record.status = 'Completed'
    record.completion_date = datetime.utcnow()
    record.cost = float(cost)
    record.technician_notes = notes
    
    # Update Asset
    asset = Asset.query.get(record.asset_id)
    new_status ='Available'
    if asset.custodian_id:
        asset.status = 'Assigned'
        new_status = 'Assigned'
    else:
        asset.status = 'Available'
        new_status = 'Available' 

    try:
        db.session.commit()
        return jsonify({"msg": "Maintenance marked as completed", "asset_status": new_status}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"msg": "Error updating record", "error": str(e)}), 500


@maintenance_blp.route('/history/<int:asset_id>', methods=['GET'])
@jwt_required()
def get_asset_history(asset_id):
    """
    Get complete history for a specific asset
    """
    records = MaintenanceRecord.query.filter_by(asset_id=asset_id)\
        .order_by(MaintenanceRecord.report_date.desc()).all()
    
    asset = Asset.query.get(asset_id)
    if not asset:
        return jsonify({"msg": "Asset not found"}), 404

    history_list = []
    for r in records:
        reporter = User.query.get(r.reported_by_id)
        history_list.append({
            "id": r.id,
            "issue": r.issue_description,
            "status": r.status,
            "cost": r.cost,
            "notes": r.technician_notes,
            "date": r.report_date.strftime('%Y-%m-%d'),
            "reported_by": reporter.username if reporter else "System"
        })

    return jsonify({
        "name": asset.name,
        "asset_tag": asset.asset_tag,
        "history": history_list
    }), 200

# ---------------------------------------------------------
# NEW: NOTIFICATION COUNTER (Fixed as a Function)
# ---------------------------------------------------------
@maintenance_blp.route("/count-pending", methods=['GET'])
@jwt_required()
def count_pending():
    current_user_id = get_jwt_identity()
    user = User.query.get(current_user_id)
    
    try:
        if user and user.role == 'admin':
            # Admins see total pending count
            count = MaintenanceRecord.query.filter_by(status="Pending").count()
        else:
            # Staff see only their own pending count
            count = MaintenanceRecord.query.filter_by(status="Pending", reported_by_id=current_user_id).count()
            
        return jsonify({"count": count}), 200
    except Exception as e:
        return jsonify({"count": 0}), 200
from datetime import date
from .models import db, Asset 

def run_auto_archiving(app):
    """
    Checks for assets past their projected retirement and moves them to 'Retired'.
    """
    print("🤖 SYSTEM: Running asset lifecycle audit...")
    
    with app.app_context():
        today = date.today()
        
        expired_assets = Asset.query.filter(
            Asset.projected_retirement_date <= today,
            Asset.status.notin_(['Retired', 'Disposed', 'Written Off', 'Sold'])
        ).all()
        
        if not expired_assets:
            
            return

        # 2. Update them
        count = 0
        for asset in expired_assets:
            asset.status = 'Retired' 
            
            print(f"   -> ♻️ Archiving: {asset.name} (Tag: {asset.asset_tag})")
            count += 1
        
        try:
            db.session.commit()
            print(f"✅ SYSTEM: Successfully retired {count} expired assets.")
        except Exception as e:
            db.session.rollback()
            print(f"❌ SYSTEM: Error during auto-archive: {e}")
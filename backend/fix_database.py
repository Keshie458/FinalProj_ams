from app import create_app
from app.models import db, Asset, User

app = create_app()

def sync_custodians():
    with app.app_context():
        print("Starting Database Sync: Linking Custodians to Users...")
        
        # 1. Get all assets
        assets = Asset.query.all()
        synced_count = 0
        already_synced = 0
        failed_sync = 0
        
        for asset in assets:
            # If already linked to an ID, skip
            if asset.custodian_id is not None:
                already_synced += 1
                continue
            
            # Check the old string custodian
            old_name = asset.old_custodian
            
            if old_name and old_name != "Unassigned":
                # Try to find a user with this name (exact match)
                user = User.query.filter(User.username.ilike(old_name)).first()
                
                if user:
                    asset.custodian_id = user.id
                    synced_count += 1
                    print(f"   [SYNC] {asset.name} ({asset.asset_tag}) -> {user.username}")
                else:
                    # Maybe it's an email?
                    user = User.query.filter(User.email.ilike(old_name)).first()
                    if user:
                        asset.custodian_id = user.id
                        synced_count += 1
                        print(f"   [SYNC] {asset.name} ({asset.asset_tag}) -> {user.username} (via Email)")
                    else:
                        failed_sync += 1
            else:
                # Truly unassigned
                pass
            
        db.session.commit()
            
        print(f"\n[SUCCESS] Sync Complete.")
        print(f"   - Total Assets: {len(assets)}")
        print(f"   - Already Correct: {already_synced}")
        print(f"   - Restored/Linked: {synced_count}")
        print(f"   - Still Orphaned: {failed_sync}")
        
        if failed_sync > 0:
            print("\nNOTE: Some assets had custodian names that don't match any registered user.")
            print("To fix these, please assign them manually in the Asset Register.")

if __name__ == "__main__":
    sync_custodians()

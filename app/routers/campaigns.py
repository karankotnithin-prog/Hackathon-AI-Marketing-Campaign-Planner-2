from fastapi import APIRouter, Depends, HTTPException
from app.core.supabase_client import supabase_admin
from app.routers.workspaces import get_current_user
from app.schemas import CampaignCreate, BrandUpdate

router = APIRouter(prefix="/api", tags=["campaigns", "brand"])

@router.get("/campaigns")
def list_campaigns(workspace_id: str, user = Depends(get_current_user)):
    try:
        member = supabase_admin.table("workspace_members")\
            .select("role")\
            .eq("workspace_id", workspace_id)\
            .eq("user_id", user.id)\
            .execute()
        if not member.data:
            raise HTTPException(status_code=403, detail="Not authorized to access this workspace")
        result = supabase_admin.table("campaigns")\
            .select("*")\
            .eq("workspace_id", workspace_id)\
            .execute()
        return {"ok": True, "data": result.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/campaigns/{campaign_id}")
def get_campaign(campaign_id: str, user = Depends(get_current_user)):
    try:
        result = supabase_admin.table("campaigns").select("*").eq("id", campaign_id).execute()
        if not result.data:
            raise HTTPException(status_code=404, detail="Campaign not found")
        campaign = result.data[0]
        member = supabase_admin.table("workspace_members")\
            .select("role")\
            .eq("workspace_id", campaign["workspace_id"])\
            .eq("user_id", user.id)\
            .execute()
        if not member.data:
            raise HTTPException(status_code=403, detail="Not authorized")
        return {"ok": True, "data": {"campaign": campaign}}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/campaigns")
def create_campaign(payload: CampaignCreate, user = Depends(get_current_user)):
    try:
        # Verify user has write permissions (owner or editor)
        member = supabase_admin.table("workspace_members")\
            .select("role")\
            .eq("workspace_id", payload.workspace_id)\
            .eq("user_id", user.id)\
            .execute()
        
        if not member.data or member.data[0]["role"] not in ["owner", "editor"]:
            raise HTTPException(status_code=403, detail="Only owners or editors can create campaigns")

        campaign_data = {
            "workspace_id": payload.workspace_id,
            "product_description": payload.product_description,
            "goal": payload.goal,
            "budget_total": payload.budget_total,
            "start_date": payload.start_date,
            "end_date": payload.end_date,
            "platforms_json": payload.platforms_json,
            "status": payload.status,
            "created_by": user.id
        }
        
        result = supabase_admin.table("campaigns").insert(campaign_data).execute()
        if not result.data:
            raise HTTPException(status_code=500, detail="Failed to create campaign")
        return {"ok": True, "data": result.data[0]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/workspaces/{workspace_id}/brand")
def update_brand(workspace_id: str, payload: BrandUpdate, user = Depends(get_current_user)):
    try:
        # Verify user is owner or editor of the workspace
        member = supabase_admin.table("workspace_members")\
            .select("role")\
            .eq("workspace_id", workspace_id)\
            .eq("user_id", user.id)\
            .execute()
        
        if not member.data or member.data[0]["role"] not in ["owner", "editor"]:
            raise HTTPException(status_code=403, detail="Only owners or editors can modify brand settings")

        update_data = {}
        if payload.industry is not None:
            update_data["industry"] = payload.industry
        if payload.brand_info_json is not None:
            update_data["brand_info_json"] = payload.brand_info_json
        if payload.benchmark_data_json is not None:
            update_data["benchmark_data_json"] = payload.benchmark_data_json
            
        result = supabase_admin.table("workspaces").update(update_data).eq("id", workspace_id).execute()
        if not result.data:
            raise HTTPException(status_code=500, detail="Failed to update brand settings")
        return {"ok": True, "data": result.data[0]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

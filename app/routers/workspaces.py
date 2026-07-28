from fastapi import APIRouter, Depends, HTTPException, Header
from gotrue.errors import AuthApiError
from app.core.supabase_client import supabase_anon, supabase_admin
from app.schemas import WorkspaceCreate

router = APIRouter(prefix="/api/workspaces", tags=["workspaces"])

def get_current_user(authorization: str = Header(...)):
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Invalid authorization header format")
    token = authorization.split(" ")[1]
    try:
        # Validate token and get user
        user_resp = supabase_anon.auth.get_user(token)
        if not user_resp or not user_resp.user:
            raise HTTPException(status_code=401, detail="Invalid token or user not found")
        return user_resp.user
    except AuthApiError as e:
        raise HTTPException(status_code=401, detail=f"Authentication failed: {e.message}")
    except Exception:
        raise HTTPException(status_code=401, detail="Authentication failed")

@router.get("")
def list_workspaces(user = Depends(get_current_user)):
    try:
        # Query workspace_members for user's memberships, joining workspaces
        # Since supabase-py has query builder:
        result = supabase_admin.table("workspace_members")\
            .select("role, invited_at, joined_at, workspaces(id, name, industry, brand_info_json, benchmark_data_json, owner_id)")\
            .eq("user_id", user.id)\
            .execute()
        
        # Flatten or return structured list
        workspaces = []
        for row in result.data:
            ws = row.get("workspaces")
            if ws:
                workspaces.append({
                    "id": ws["id"],
                    "name": ws["name"],
                    "industry": ws["industry"],
                    "brand_info_json": ws["brand_info_json"],
                    "benchmark_data_json": ws["benchmark_data_json"],
                    "owner_id": ws["owner_id"],
                    "role": row["role"],
                    "joined_at": row["joined_at"],
                })
        return {"ok": True, "data": workspaces}
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@router.post("")
def create_workspace(payload: WorkspaceCreate, user = Depends(get_current_user)):
    try:
        # Create workspace row
        ws_data = {
            "name": payload.name,
            "industry": payload.industry,
            "brand_info_json": payload.brand_info_json or {},
            "benchmark_data_json": payload.benchmark_data_json or {},
            "owner_id": user.id
        }
        ws_result = supabase_admin.table("workspaces").insert(ws_data).execute()
        if not ws_result.data:
            raise HTTPException(status_code=500, detail="Failed to create workspace")
        
        workspace = ws_result.data[0]
        
        # Add creator as owner member
        member_data = {
            "workspace_id": workspace["id"],
            "user_id": user.id,
            "role": "owner",
            "joined_at": "now()" # Postgres now()
        }
        supabase_admin.table("workspace_members").insert(member_data).execute()
        
        return {
            "ok": True,
            "data": {
                "id": workspace["id"],
                "name": workspace["name"],
                "industry": workspace["industry"],
                "role": "owner"
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

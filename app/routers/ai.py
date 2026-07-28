import json
from fastapi import APIRouter, Depends, HTTPException
from groq import Groq
from tavily import TavilyClient
from app.core.config import settings
from app.core.supabase_client import supabase_admin
from app.routers.workspaces import get_current_user

router = APIRouter(prefix="/api/ai", tags=["ai"])

# Initialize API clients
groq_client = Groq(api_key=settings.groq_api_key)
tavily_client = TavilyClient(api_key=settings.tavily_api_key)

GENERATION_PROMPT = """
You are an expert marketing strategist. We have done research on the product niche, which is appended below under "Research Context".
Based on the campaign brief and this research context, generate a detailed marketing plan.

Campaign Brief:
- Product/Service: {product_description}
- Campaign Goal: {goal}
- Total Budget: ${budget_total}
- Run Dates: {start_date} to {end_date}
- Target Platforms: {platforms}
- Industry: {industry}
- Brand Voice/Tone: {brand_tone}
- Target Audience: {target_audience}
- Target CAC: ${target_cac}

Research Context:
{research_context}

Return a JSON object (raw JSON only, do not put any introductory or concluding text, do not put markdown code blocks, just raw JSON) with this exact structure:
{{
  "personas": [
    {{
      "name": "Persona name",
      "age_range": "25-34",
      "job_title": "Job title",
      "pain_points": ["Pain point 1", "Pain point 2"],
      "motivations": ["Motivation 1", "Motivation 2"],
      "preferred_channels": ["Channel 1", "Channel 2"],
      "summary": "2-3 sentence persona overview"
    }}
  ],
  "ad_copy": [
    {{
      "platform": "Platform name",
      "headline": "Attention-grabbing headline",
      "body": "Compelling body copy 2-3 sentences",
      "cta": "Call to action text",
      "character_count": 120
    }}
  ],
  "budget_allocation": [
    {{
      "platform": "Platform name",
      "percentage": 40,
      "amount": 400.00,
      "rationale": "Why this platform gets this allocation"
    }}
  ],
  "schedule": [
    {{
      "week": 1,
      "title": "Campaign launch — awareness push",
      "platform": "Platform name",
      "scheduled_date": "YYYY-MM-DD",
      "type": "awareness",
      "description": "What to post/run this week"
    }}
  ],
  "keywords": ["keyword1", "keyword2", "keyword3"],
  "executive_summary": "2-3 paragraph strategic overview of the campaign plan"
}}

Generate 2-3 personas, ad copy for each platform, budget allocation for each platform, and a 4-week schedule.
"""

@router.post("/campaigns/{campaign_id}/generate")
def generate_campaign(campaign_id: str, user=Depends(get_current_user)):
    try:
        # Fetch campaign
        camp_result = supabase_admin.table("campaigns").select("*").eq("id", campaign_id).execute()
        if not camp_result.data:
            raise HTTPException(status_code=404, detail="Campaign not found")
        campaign = camp_result.data[0]

        # Verify workspace membership
        member = supabase_admin.table("workspace_members")\
            .select("role")\
            .eq("workspace_id", campaign["workspace_id"])\
            .eq("user_id", user.id)\
            .execute()
        if not member.data or member.data[0]["role"] not in ["owner", "editor"]:
            raise HTTPException(status_code=403, detail="Only owners or editors can generate AI content")

        # Fetch workspace brand settings
        ws_result = supabase_admin.table("workspaces").select("*").eq("id", campaign["workspace_id"]).execute()
        workspace = ws_result.data[0] if ws_result.data else {}
        brand_info = workspace.get("brand_info_json") or {}
        benchmark = workspace.get("benchmark_data_json") or {}

        # 1. Run Tavily search to get niche context
        search_query = f"{workspace.get('industry', 'General')} marketing campaigns target metrics customer acquisition cost competitor examples {campaign.get('goal', '')}"
        try:
            print(f"DEBUG: Running Tavily search query: {search_query}")
            search_response = tavily_client.search(query=search_query, max_results=3)
            research_context = "\n".join([f"- {result['title']}: {result['content']}" for result in search_response.get("results", [])])
        except Exception as e:
            print(f"WARNING: Tavily search failed: {e}")
            research_context = "No online search context available."

        # 2. Build Groq prompt
        prompt = GENERATION_PROMPT.format(
            product_description=campaign.get("product_description", ""),
            goal=campaign.get("goal", ""),
            budget_total=campaign.get("budget_total", 0),
            start_date=campaign.get("start_date", ""),
            end_date=campaign.get("end_date", ""),
            platforms=", ".join(campaign.get("platforms_json") or []),
            industry=workspace.get("industry", "General"),
            brand_tone=brand_info.get("tone", "professional"),
            target_audience=brand_info.get("target_audience", "General audience"),
            target_cac=benchmark.get("target_cac", 50),
            research_context=research_context
        )

        # 3. Call Groq
        print("DEBUG: Sending request to Groq using llama-3.3-70b-versatile")
        completion = groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": "You are a professional marketing JSON generator. You must only return raw, valid JSON."},
                {"role": "user", "content": prompt}
            ],
            response_format={"type": "json_object"}
        )
        
        raw = completion.choices[0].message.content.strip()
        ai_data = json.loads(raw)

        # Save personas
        if ai_data.get("personas"):
            supabase_admin.table("campaign_personas").insert({
                "campaign_id": campaign_id,
                "ai_original_json": ai_data["personas"],
                "edited_json": ai_data["personas"]
            }).execute()

        # Save ad copy per platform
        for ad in ai_data.get("ad_copy", []):
            supabase_admin.table("campaign_ad_copy").insert({
                "campaign_id": campaign_id,
                "platform": ad.get("platform", ""),
                "ai_original_json": ad,
                "edited_json": ad
            }).execute()

        # Save budget allocation
        if ai_data.get("budget_allocation"):
            supabase_admin.table("campaign_budget_allocation").insert({
                "campaign_id": campaign_id,
                "ai_original_json": ai_data["budget_allocation"],
                "edited_json": ai_data["budget_allocation"]
            }).execute()

        # Save keywords
        if ai_data.get("keywords"):
            supabase_admin.table("campaign_keywords").insert({
                "campaign_id": campaign_id,
                "ai_original_json": ai_data["keywords"],
                "edited_json": ai_data["keywords"]
            }).execute()

        # Save schedule items
        for item in ai_data.get("schedule", []):
            supabase_admin.table("campaign_schedule_items").insert({
                "campaign_id": campaign_id,
                "title": item.get("title", ""),
                "platform": item.get("platform", ""),
                "scheduled_date": item.get("scheduled_date", campaign.get("start_date")),
                "status": "planned",
                "ai_generated": True
            }).execute()

        # Mark campaign as active
        supabase_admin.table("campaigns").update({"status": "active"}).eq("id", campaign_id).execute()

        return {"ok": True, "data": ai_data}

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/campaigns/{campaign_id}/results")
def get_campaign_results(campaign_id: str, user=Depends(get_current_user)):
    try:
        camp_result = supabase_admin.table("campaigns").select("*").eq("id", campaign_id).execute()
        if not camp_result.data:
            raise HTTPException(status_code=404, detail="Campaign not found")
        campaign = camp_result.data[0]

        # Verify access
        member = supabase_admin.table("workspace_members")\
            .select("role")\
            .eq("workspace_id", campaign["workspace_id"])\
            .eq("user_id", user.id)\
            .execute()
        if not member.data:
            raise HTTPException(status_code=403, detail="Not authorized")

        personas = supabase_admin.table("campaign_personas").select("*").eq("campaign_id", campaign_id).execute()
        ad_copy = supabase_admin.table("campaign_ad_copy").select("*").eq("campaign_id", campaign_id).execute()
        budget = supabase_admin.table("campaign_budget_allocation").select("*").eq("campaign_id", campaign_id).execute()
        keywords = supabase_admin.table("campaign_keywords").select("*").eq("campaign_id", campaign_id).execute()
        schedule = supabase_admin.table("campaign_schedule_items").select("*").eq("campaign_id", campaign_id).execute()

        return {
            "ok": True,
            "data": {
                "campaign": campaign,
                "personas": personas.data,
                "ad_copy": ad_copy.data,
                "budget_allocation": budget.data,
                "keywords": keywords.data,
                "schedule": schedule.data,
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from app.core.config import settings
from app.routers import auth, workspaces, campaigns, ai

limiter = Limiter(key_func=get_remote_address)

app = FastAPI(title="AI Marketing Campaign Planner API", version="0.1.0")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.client_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """
    Turns pydantic's default validation error blob into the
    { ok, error, errors[] } shape the frontend expects, with
    human-readable messages instead of raw pydantic error dicts.
    """
    messages = []
    for err in exc.errors():
        msg = err.get("msg", "Invalid value")
        # pydantic prefixes custom ValueError messages with "Value error, "
        msg = msg.replace("Value error, ", "")
        messages.append(msg)
    return JSONResponse(
        status_code=422,
        content={"ok": False, "error": messages[0] if messages else "Invalid request", "errors": messages},
    )


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"ok": False, "error": exc.detail},
    )


@app.get("/api/health")
def health():
    return {"ok": True, "data": {"status": "healthy"}}


app.include_router(auth.router)
app.include_router(workspaces.router)
app.include_router(campaigns.router)
app.include_router(ai.router)



from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .core.config import settings
from .api import auth, upload, stats

app = FastAPI(title="Cricket Analytics Backend", version="0.1.0")

# CORS (allow frontend on localhost)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(upload.router, prefix="", tags=["upload"])
app.include_router(stats.router, prefix="", tags=["stats"])

# Root endpoint
@app.get("/")
async def read_root():
    return {"message": "Cricket Analytics API is running"}

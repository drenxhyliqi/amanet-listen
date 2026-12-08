from fastapi import FastAPI
from app.routers import auth, searches

from app.routers import auth

app = FastAPI(title="Amanet Listen API")

app.include_router(auth.router)
app.include_router(auth.router)
app.include_router(searches.router)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}

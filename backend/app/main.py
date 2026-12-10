from fastapi import FastAPI

from app.routers import auth, results, reviews, searches

app = FastAPI(title="Amanet Listen API")

app.include_router(auth.router)
app.include_router(searches.router)
app.include_router(results.router)
app.include_router(reviews.router)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}

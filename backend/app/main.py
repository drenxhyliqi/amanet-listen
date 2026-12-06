from fastapi import FastAPI

app = FastAPI(title="Amanet Listen API")


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
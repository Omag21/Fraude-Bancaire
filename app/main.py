import sys
from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

if __package__ in {None, ""}:
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.api.routes import router

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"

app = FastAPI(title="Fraud Detection API")

app.include_router(router)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/")
def home():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/health")
def health():
    return {"message": "API Fraud Detection operationnelle"}


@app.get("/ui", include_in_schema=False)
def transaction_interface():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/client/login", include_in_schema=False)
def client_login():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/client/register", include_in_schema=False)
def client_register():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/admin/login", include_in_schema=False)
def admin_login():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/client", include_in_schema=False)
def client_interface():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/admin", include_in_schema=False)
def admin_interface():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/admin/alerts", include_in_schema=False)
def admin_alerts():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/admin/add-admin", include_in_schema=False)
def admin_add_admin():
    return FileResponse(STATIC_DIR / "index.html")

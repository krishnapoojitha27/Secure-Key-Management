from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
import uvicorn
import secrets
import os

app = FastAPI(title="SecureKeyManager API")

# Ensure static directories exist before mounting
if os.path.exists("css"):
    app.mount("/css", StaticFiles(directory="css"), name="css")
if os.path.exists("js"):
    app.mount("/js", StaticFiles(directory="js"), name="js")

from datetime import date

# API Models
class KeyGenerationRequest(BaseModel):
    name: str
    algorithm: str
    intended_use: str

# In-memory database for keys
keys_db = [
    {"id": "key-aes-prod-01", "algorithm": "AES-256-GCM", "status": "Active", "created_date": "2026-03-15", "key_value": secrets.token_hex(32)},
    {"id": "key-rsa-exchange", "algorithm": "RSA-4096", "status": "Active", "created_date": "2026-02-10", "key_value": secrets.token_hex(64)},
    {"id": "key-legacy-04", "algorithm": "AES-128", "status": "Revoked", "created_date": "2025-11-20", "key_value": secrets.token_hex(16)}
]

@app.get("/")
async def root():
    return FileResponse("index.html")

@app.get("/api/dashboard/stats")
async def get_stats():
    active_keys = sum(1 for k in keys_db if k["status"] == "Active")
    revoked_keys = sum(1 for k in keys_db if k["status"] == "Revoked")
    return {
        "active_keys": active_keys + 1245,
        "rotations_30d": 342 + len(keys_db),
        "active_sessions": 89,
        "anomalies": revoked_keys
    }

@app.get("/api/keys")
async def get_keys():
    return {"status": "success", "data": keys_db}

@app.post("/api/keys/generate")
async def generate_key(req: KeyGenerationRequest):
    # Simulate secure key generation
    key_id = f"key-{req.name.lower().replace(' ', '-')}-{secrets.token_hex(4)}"
    # Generate actual key material based on algorithm
    key_bytes = 64 if "RSA" in req.algorithm else 32
    
    new_key = {
        "id": key_id,
        "algorithm": req.algorithm.split(" ")[0], # E.g., AES-256-GCM
        "status": "Active",
        "created_date": str(date.today()),
        "key_value": secrets.token_hex(key_bytes)
    }
    keys_db.insert(0, new_key) # Add to top
    
    return {
        "status": "success",
        "message": f"Key successfully generated and securely stored in HSM.",
        "data": new_key
    }

@app.post("/api/keys/rotate/{key_id}")
async def rotate_key(key_id: str):
    for key in keys_db:
        if key["id"] == key_id:
            if key["status"] == "Revoked":
                return {"status": "error", "message": "Cannot rotate a revoked key."}
            
            key_bytes = 64 if "RSA" in key["algorithm"] else 32
            key["created_date"] = str(date.today())
            key["key_value"] = secrets.token_hex(key_bytes)
            
            return {"status": "success", "message": f"Key {key_id} rotated successfully.", "data": key}
    return {"status": "error", "message": "Key not found."}

@app.post("/api/keys/revoke/{key_id}")
async def revoke_key(key_id: str):
    for key in keys_db:
        if key["id"] == key_id:
            key["status"] = "Revoked"
            return {"status": "success", "message": f"Key {key_id} revoked successfully.", "data": key}
    return {"status": "error", "message": "Key not found."}
@app.delete("/api/keys/{key_id}")
async def delete_key(key_id: str):
    for i, key in enumerate(keys_db):
        if key["id"] == key_id:
            if key["status"] != "Revoked":
                return {"status": "error", "message": "Only revoked keys can be deleted."}
            keys_db.pop(i)
            return {"status": "success", "message": f"Key {key_id} deleted successfully."}
    return {"status": "error", "message": "Key not found."}

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=2000, reload=True)


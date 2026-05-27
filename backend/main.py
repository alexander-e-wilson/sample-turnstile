from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
import httpx
import os

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

TURNSTILE_SECRET_KEY = os.getenv("TURNSTILE_SECRET_KEY")

class LoginRequest(BaseModel):
    username: str
    password: str
    captcha_token: str

async def verify_turnstile(token: str):
    async with httpx.AsyncClient() as client:
        response = await client.post(
            "https://challenges.cloudflare.com/turnstile/v0/siteverify",
            data={
                "secret": TURNSTILE_SECRET_KEY,
                "response": token,
            },
        )

        print("SECRET KEY", TURNSTILE_SECRET_KEY)
        result = response.json()

    return result.get("success", False)

@app.post("/login")
async def login(data: LoginRequest):

    captcha_valid = await verify_turnstile(data.captcha_token)
    print(captcha_valid)

    if not captcha_valid:
        return {
            "success": False,
            "message": "CAPTCHA failed"
        }

    if data.username == "admin" and data.password == "password":
        return {
            "success": True,
            "token": "fake-jwt-token"
        }

    return {
        "success": False,
        "message": "Invalid credentials"
    }
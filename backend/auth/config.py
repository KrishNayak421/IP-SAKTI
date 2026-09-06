import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL: str
    JWT_SECRET: str
    GOOGLE_CLIENT_ID: str
    GOOGLE_CLIENT_SECRET: str
    GOOGLE_REDIRECT_URI: str
    POST_LOGIN_REDIRECT_URL: str
    CORS_ORIGINS: str = "http://localhost:3000"
    COOKIE_SECURE: bool = False
    
    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()

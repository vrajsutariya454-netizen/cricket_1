from pydantic_settings import BaseSettings
from pydantic import Field
import os

class Settings(BaseSettings):
    # Application settings
    PROJECT_NAME: str = Field(default="Cricket Analytics Backend")
    DEBUG: bool = Field(default=False)
    # Database
    DATABASE_URL: str = Field(..., env="DATABASE_URL")
    # JWT
    JWT_SECRET_KEY: str = Field(..., env="JWT_SECRET_KEY")
    JWT_ALGORITHM: str = Field(default="HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=60 * 24)  # 1 day
    # Bcrypt
    BCRYPT_ROUNDS: int = Field(default=12)

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

settings = Settings()

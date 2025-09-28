from pydantic_settings import BaseSettings
from pydantic import Field
from typing import Optional


class Settings(BaseSettings):
    # Server settings
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # File storage settings
    UPLOAD_DIR: str = "./uploads"
    TEMP_DIR: str = "./temp"
    MAX_FILE_SIZE: int = 50 * 1024 * 1024  # 50MB

    # External services
    HUGGINGFACE_API_URL: str = "https://api-inference.huggingface.co"
    HUGGINGFACE_TOKEN: Optional[str] = None
    AI_MODEL_URL: str = "http://localhost:8001"

    # Session settings
    SESSION_EXPIRE_HOURS: int = 2

    class Config:
        env_file = ".env"


settings = Settings()
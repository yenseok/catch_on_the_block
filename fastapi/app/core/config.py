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
    HUGGINGFACE_API_URL: str = "https://kg2224-genesis-lab.hf.space"  # 팀원의 모델 주소로 변경
    HUGGINGFACE_TOKEN: Optional[str] = None  # Public 모델이므로 None으로 유지
    AI_MODEL_URL: str = "http://localhost:8001"

    # New pipeline services
    GMS_API_URL: str = "http://localhost:8002"
    GMS_API_KEY: Optional[str] = None
    PAINTING_MODEL_URL: str = "http://localhost:8003"
    BLENDER_API_URL: str = "http://localhost:8004"

    # Session settings
    SESSION_EXPIRE_HOURS: int = 2

    class Config:
        env_file = ".env"


settings = Settings()
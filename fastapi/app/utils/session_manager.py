import uuid
import os
import json
import shutil
from datetime import datetime, timedelta
from typing import Dict, Any, Optional
from pathlib import Path

from app.core.config import settings


class SessionManager:
    def __init__(self):
        self.sessions: Dict[str, Dict[str, Any]] = {}
        self.session_dir = Path(settings.TEMP_DIR)
        self.session_dir.mkdir(exist_ok=True)

    def create_session(self) -> str:
        session_id = str(uuid.uuid4())
        session_path = self.session_dir / session_id
        session_path.mkdir(exist_ok=True)

        self.sessions[session_id] = {
            "created_at": datetime.now(),
            "expires_at": datetime.now() + timedelta(hours=settings.SESSION_EXPIRE_HOURS),
            "files": {},
            "data": {},
            "path": str(session_path)
        }

        return session_id

    def get_session(self, session_id: str) -> Optional[Dict[str, Any]]:
        if session_id not in self.sessions:
            return None

        session = self.sessions[session_id]
        if datetime.now() > session["expires_at"]:
            self.cleanup_session(session_id)
            return None

        return session

    def save_file(self, session_id: str, file_key: str, file_data: bytes, filename: str) -> str:
        session = self.get_session(session_id)
        if not session:
            raise ValueError(f"Session {session_id} not found or expired")

        session_path = Path(session["path"])
        file_path = session_path / filename

        with open(file_path, "wb") as f:
            f.write(file_data)

        session["files"][file_key] = {
            "filename": filename,
            "path": str(file_path),
            "size": len(file_data),
            "created_at": datetime.now()
        }

        return str(file_path)

    def get_file_path(self, session_id: str, file_key: str) -> Optional[str]:
        session = self.get_session(session_id)
        if not session or file_key not in session["files"]:
            return None

        return session["files"][file_key]["path"]

    def save_data(self, session_id: str, data_key: str, data: Any) -> None:
        session = self.get_session(session_id)
        if not session:
            raise ValueError(f"Session {session_id} not found or expired")

        session["data"][data_key] = data

    def get_data(self, session_id: str, data_key: str) -> Optional[Any]:
        session = self.get_session(session_id)
        if not session:
            return None

        return session["data"].get(data_key)

    def cleanup_session(self, session_id: str) -> None:
        if session_id in self.sessions:
            session_path = Path(self.sessions[session_id]["path"])
            if session_path.exists():
                shutil.rmtree(session_path)
            del self.sessions[session_id]

    def cleanup_expired_sessions(self) -> None:
        now = datetime.now()
        expired_sessions = [
            session_id for session_id, session in self.sessions.items()
            if now > session["expires_at"]
        ]

        for session_id in expired_sessions:
            self.cleanup_session(session_id)


session_manager = SessionManager()
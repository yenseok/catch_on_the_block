import os
import shutil
import base64
import uuid
from pathlib import Path
from typing import Optional, Dict, Any
from datetime import datetime, timedelta
import asyncio
import logging

logger = logging.getLogger(__name__)


class TempStorageManager:
    """임시 저장소 관리 클래스"""

    def __init__(self, storage_root: str = "temp_storage", max_age_hours: int = 24):
        self.storage_root = Path(storage_root)
        self.max_age_hours = max_age_hours
        self.storage_root.mkdir(exist_ok=True)

    def _get_job_dir(self, job_id: str) -> Path:
        """작업 ID별 디렉토리 경로 반환"""
        return self.storage_root / job_id

    def create_job_storage(self, job_id: str) -> Path:
        """새 작업용 저장소 생성"""
        job_dir = self._get_job_dir(job_id)
        job_dir.mkdir(exist_ok=True)

        # 메타데이터 파일 생성
        meta_file = job_dir / "metadata.txt"
        with open(meta_file, 'w') as f:
            f.write(f"created_at: {datetime.now().isoformat()}\n")
            f.write(f"job_id: {job_id}\n")

        logger.info(f"Created job storage: {job_dir}")
        return job_dir

    def save_image(self, job_id: str, image_base64: str, filename: str) -> Path:
        """Base64 이미지를 파일로 저장"""
        job_dir = self._get_job_dir(job_id)
        if not job_dir.exists():
            self.create_job_storage(job_id)

        image_data = base64.b64decode(image_base64)
        image_path = job_dir / filename

        with open(image_path, 'wb') as f:
            f.write(image_data)

        logger.info(f"Saved image: {image_path}")
        return image_path

    def load_image_as_base64(self, job_id: str, filename: str) -> Optional[str]:
        """파일을 Base64로 로드"""
        image_path = self._get_job_dir(job_id) / filename

        if not image_path.exists():
            logger.warning(f"Image not found: {image_path}")
            return None

        with open(image_path, 'rb') as f:
            image_data = f.read()

        return base64.b64encode(image_data).decode('utf-8')

    def save_data(self, job_id: str, data: Dict[str, Any], filename: str) -> Path:
        """JSON 데이터를 파일로 저장"""
        import json

        job_dir = self._get_job_dir(job_id)
        if not job_dir.exists():
            self.create_job_storage(job_id)

        data_path = job_dir / filename

        with open(data_path, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)

        logger.info(f"Saved data: {data_path}")
        return data_path

    def load_data(self, job_id: str, filename: str) -> Optional[Dict[str, Any]]:
        """JSON 데이터를 로드"""
        import json

        data_path = self._get_job_dir(job_id) / filename

        if not data_path.exists():
            logger.warning(f"Data file not found: {data_path}")
            return None

        with open(data_path, 'r', encoding='utf-8') as f:
            return json.load(f)

    def cleanup_job(self, job_id: str) -> bool:
        """특정 작업의 저장소 정리"""
        job_dir = self._get_job_dir(job_id)

        if job_dir.exists():
            shutil.rmtree(job_dir)
            logger.info(f"Cleaned up job storage: {job_dir}")
            return True
        else:
            logger.warning(f"Job directory not found: {job_dir}")
            return False

    def cleanup_old_jobs(self) -> int:
        """오래된 작업들 정리"""
        cleaned_count = 0
        cutoff_time = datetime.now() - timedelta(hours=self.max_age_hours)

        for job_dir in self.storage_root.iterdir():
            if not job_dir.is_dir():
                continue

            meta_file = job_dir / "metadata.txt"
            if not meta_file.exists():
                # 메타데이터가 없는 경우 디렉토리 생성 시간 사용
                created_time = datetime.fromtimestamp(job_dir.stat().st_ctime)
            else:
                try:
                    with open(meta_file, 'r') as f:
                        content = f.read()
                        for line in content.split('\n'):
                            if line.startswith('created_at:'):
                                created_at_str = line.split(': ', 1)[1]
                                created_time = datetime.fromisoformat(created_at_str)
                                break
                        else:
                            created_time = datetime.fromtimestamp(job_dir.stat().st_ctime)
                except Exception as e:
                    logger.warning(f"Error reading metadata for {job_dir}: {e}")
                    created_time = datetime.fromtimestamp(job_dir.stat().st_ctime)

            if created_time < cutoff_time:
                try:
                    shutil.rmtree(job_dir)
                    cleaned_count += 1
                    logger.info(f"Cleaned up old job: {job_dir}")
                except Exception as e:
                    logger.error(f"Error cleaning up {job_dir}: {e}")

        return cleaned_count

    def get_storage_info(self) -> Dict[str, Any]:
        """저장소 정보 반환"""
        total_size = 0
        job_count = 0

        for job_dir in self.storage_root.iterdir():
            if job_dir.is_dir():
                job_count += 1
                for file_path in job_dir.rglob('*'):
                    if file_path.is_file():
                        total_size += file_path.stat().st_size

        return {
            "storage_root": str(self.storage_root),
            "job_count": job_count,
            "total_size_mb": round(total_size / (1024 * 1024), 2),
            "max_age_hours": self.max_age_hours
        }


# 전역 인스턴스
temp_manager = TempStorageManager()


async def cleanup_scheduler():
    """백그라운드에서 주기적으로 정리 작업 실행"""
    while True:
        try:
            cleaned_count = temp_manager.cleanup_old_jobs()
            if cleaned_count > 0:
                logger.info(f"Background cleanup: removed {cleaned_count} old jobs")
        except Exception as e:
            logger.error(f"Error in background cleanup: {e}")

        # 1시간마다 정리 작업 실행
        await asyncio.sleep(3600)
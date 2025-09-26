import httpx
import base64
import logging
from typing import Dict, Any, Optional
from app.core.config import settings

logger = logging.getLogger(__name__)


class PaintingModelClient:
    """Painting Model API 클라이언트"""

    def __init__(self, base_url: Optional[str] = None, timeout: int = 600):
        self.base_url = base_url or getattr(settings, 'PAINTING_MODEL_URL', 'http://localhost:8002')
        self.timeout = timeout

    async def paint_3d_model(
        self,
        glb_base64: str,
        reference_image_base64: str
    ) -> Dict[str, Any]:
        """
        GLB 파일과 참조 이미지를 받아서 최종 3D 메쉬 생성

        Args:
            glb_base64: GLB 파일의 base64 인코딩 데이터
            reference_image_base64: GMS에서 생성된 참조 이미지의 base64 인코딩 데이터

        Returns:
            Dict with painted 3D model data
            {
                "painted_glb_base64": "base64 encoded GLB",
                "status": "success",
                "processing_time": 234.56
            }
        """
        try:
            request_data = {
                "glb_data": glb_base64,
                "reference_image": reference_image_base64,
                "painting_params": {
                    "quality": "high",
                    "texture_resolution": 1024,
                    "lighting_model": "pbr"
                }
            }

            async with httpx.AsyncClient(timeout=self.timeout) as client:
                logger.info(f"Calling Painting Model API: {self.base_url}/api/paint-model")

                response = await client.post(
                    f"{self.base_url}/api/paint-model",
                    json=request_data,
                    headers={
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    }
                )

                response.raise_for_status()
                result = response.json()

                logger.info("Painting model processing completed successfully")
                return result

        except httpx.HTTPStatusError as e:
            logger.error(f"Painting Model API HTTP error: {e.response.status_code} - {e.response.text}")
            raise Exception(f"Painting Model API error: {e.response.status_code}")

        except httpx.TimeoutException:
            logger.error("Painting Model API timeout")
            raise Exception("Painting Model API timeout")

        except Exception as e:
            logger.error(f"Painting Model API call failed: {str(e)}")
            raise Exception(f"Painting Model API call failed: {str(e)}")

    async def get_model_info(self, glb_base64: str) -> Dict[str, Any]:
        """3D 모델 정보 분석"""
        try:
            request_data = {"glb_data": glb_base64}

            async with httpx.AsyncClient(timeout=30) as client:
                response = await client.post(
                    f"{self.base_url}/api/analyze-model",
                    json=request_data
                )

                response.raise_for_status()
                return response.json()

        except Exception as e:
            logger.error(f"Model analysis failed: {str(e)}")
            raise Exception(f"Model analysis failed: {str(e)}")

    async def health_check(self) -> bool:
        """Painting Model 서비스 상태 확인"""
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                response = await client.get(f"{self.base_url}/health")
                return response.status_code == 200
        except Exception as e:
            logger.warning(f"Painting Model health check failed: {e}")
            return False


# 전역 인스턴스
painting_client = PaintingModelClient()
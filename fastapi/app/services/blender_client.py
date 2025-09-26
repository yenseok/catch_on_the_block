import httpx
import base64
import logging
from typing import Dict, Any, Optional
from app.core.config import settings

logger = logging.getLogger(__name__)


class BlenderClient:
    """Blender API 클라이언트"""

    def __init__(self, base_url: Optional[str] = None, timeout: int = 300):
        self.base_url = base_url or getattr(settings, 'BLENDER_API_URL', 'http://localhost:8003')
        self.timeout = timeout

    async def convert_glb_to_fbx(
        self,
        glb_base64: str
    ) -> Dict[str, Any]:
        """
        GLB 파일을 FBX 파일로 변환

        Args:
            glb_base64: GLB 파일의 base64 인코딩 데이터

        Returns:
            Dict with converted FBX data
            {
                "fbx_base64": "base64 encoded FBX",
                "glb_base64": "base64 encoded GLB (same as input)",
                "status": "success",
                "processing_time": 45.67
            }
        """
        try:
            request_data = {
                "glb_data": glb_base64,
                "export_params": {
                    "format": "fbx",
                    "quality": "high",
                    "optimize_geometry": True,
                    "include_animations": True,
                    "texture_format": "png"
                }
            }

            async with httpx.AsyncClient(timeout=self.timeout) as client:
                logger.info(f"Calling Blender API: {self.base_url}/api/convert-to-fbx")

                response = await client.post(
                    f"{self.base_url}/api/convert-to-fbx",
                    json=request_data,
                    headers={
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    }
                )

                response.raise_for_status()
                result = response.json()

                logger.info("Blender GLB to FBX conversion completed successfully")
                return result

        except httpx.HTTPStatusError as e:
            logger.error(f"Blender API HTTP error: {e.response.status_code} - {e.response.text}")
            raise Exception(f"Blender API error: {e.response.status_code}")

        except httpx.TimeoutException:
            logger.error("Blender API timeout")
            raise Exception("Blender API timeout")

        except Exception as e:
            logger.error(f"Blender API call failed: {str(e)}")
            raise Exception(f"Blender API call failed: {str(e)}")

    async def validate_glb(self, glb_base64: str) -> Dict[str, Any]:
        """GLB 파일 유효성 검사"""
        try:
            request_data = {"glb_data": glb_base64}

            async with httpx.AsyncClient(timeout=60) as client:
                response = await client.post(
                    f"{self.base_url}/api/validate-glb",
                    json=request_data
                )

                response.raise_for_status()
                return response.json()

        except Exception as e:
            logger.error(f"GLB validation failed: {str(e)}")
            raise Exception(f"GLB validation failed: {str(e)}")

    async def get_model_stats(self, glb_base64: str) -> Dict[str, Any]:
        """3D 모델 통계 정보 조회"""
        try:
            request_data = {"glb_data": glb_base64}

            async with httpx.AsyncClient(timeout=30) as client:
                response = await client.post(
                    f"{self.base_url}/api/model-stats",
                    json=request_data
                )

                response.raise_for_status()
                result = response.json()

                logger.info("Model stats retrieved successfully")
                return result

        except Exception as e:
            logger.error(f"Model stats retrieval failed: {str(e)}")
            raise Exception(f"Model stats retrieval failed: {str(e)}")

    async def health_check(self) -> bool:
        """Blender 서비스 상태 확인"""
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                response = await client.get(f"{self.base_url}/health")
                return response.status_code == 200
        except Exception as e:
            logger.warning(f"Blender health check failed: {e}")
            return False


# 전역 인스턴스
blender_client = BlenderClient()